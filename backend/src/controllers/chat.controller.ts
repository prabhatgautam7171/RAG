
import type { Response } from "express";
import type { Prisma } from "@prisma/client";

import type { AuthRequest } from "../middleware/auth.middleware.js";
import prisma from "../config/database.js";
import { retrieveRelevantChunks } from "../services/retrieval.service.js";
import { generateAnswerStream } from "../services/chat.service.js";


export async function sendMessage(req: AuthRequest, res: Response) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const userId = req.userId;
    const { question, conversationId } = req.body ?? {};

    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please provide a question.",
      });
    }

    const normalizedQuestion = question.trim();

    if (normalizedQuestion.length > 8000) {
      return res.status(400).json({
        success: false,
        message: "Question cannot exceed 8000 characters.",
      });
    }

    if (
      conversationId !== undefined &&
      (typeof conversationId !== "string" || !conversationId.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    // Verify conversation ownership.
    if (conversationId) {
      const existingConversation = await prisma.conversation.findFirst({
        where: {
          id: conversationId,
          userId,
        },
        select: { id: true },
      });

      if (!existingConversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found.",
        });
      }
    }

    // Retrieve relevant document chunks before opening the stream.
    const chunks = await retrieveRelevantChunks(
      normalizedQuestion,
      userId,
      5
    );

    // Create or update the conversation and save the user's message.
    const saved = await prisma.$transaction(async (tx) => {
      const conversation = conversationId
        ? await tx.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
          select: { id: true, title: true },
        })
        : await tx.conversation.create({
          data: {
            userId,
            title: normalizedQuestion.slice(0, 60),
          },
          select: { id: true, title: true },
        });

      const userMessage = await tx.message.create({
        data: {
          conversationId: conversation.id,
          role: "USER",
          content: normalizedQuestion,
        },
      });

      return {
        conversation,
        userMessage,
      };
    });

    // Configure Server-Sent Events.
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");

    res.flushHeaders();

    // Send an event to the frontend.
    const sendEvent = (data: object) => {
      if (!res.writableEnded && !res.destroyed) {
        res.write(`data: ${JSON.stringify(data)}\n\n`);
      }
    };

    sendEvent({
      type: "start",
      conversationId: saved.conversation.id,
      conversationTitle: saved.conversation.title,
      userMessageId: saved.userMessage.id,
    });

    try {
      // Generate the answer progressively.
      const generated = await generateAnswerStream({
        question: normalizedQuestion,
        chunks,
        onToken: (token: string) => {
          sendEvent({
            type: "token",
            content: token,
          });
        },
      });

      // Save the completed assistant response and citations.
      const assistantMessage = await prisma.message.create({
        data: {
          conversationId: saved.conversation.id,
          role: "ASSISTANT",
          content: generated.answer,
          citations: generated.citations as Prisma.InputJsonValue,
        },
      });

      // Tell the frontend that generation is complete.
      sendEvent({
        type: "done",
        message: {
          id: assistantMessage.id,
          role: assistantMessage.role,
          content: assistantMessage.content,
          citations: generated.citations,
          createdAt: assistantMessage.createdAt,
        },
      });

      return res.end();
    } catch (error: any) {
      console.error("Streaming generation error:", error);

      sendEvent({
        type: "error",
        message: [429, 500, 502, 503].includes(error?.status)
          ? "The AI service is temporarily unavailable. Please try again shortly."
          : "Something went wrong while generating your answer.",
      });

      return res.end();
    }
  } catch (error) {
    console.error("Chat error:", error);

    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: "Something went wrong while processing your question.",
      });
    }

    return res.end();
  }
}


export async function getConversations(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        userId: req.userId,
      },
      orderBy: {
        updatedAt: "desc",
      },
      take: 30,
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            content: true,
            role: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      conversations: conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
        lastMessage: conversation.messages[0] ?? null,
        messageCount: conversation._count.messages,
      })),
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve conversations.",
    });
  }
}


export async function getConversationMessages(
  req: AuthRequest,
  res: Response
) {
  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const conversationId = Array.isArray(req.params.conversationId)
      ? req.params.conversationId[0]
      : req.params.conversationId;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        message: "Conversation ID is required.",
      });
    }

    const conversation = await prisma.conversation.findFirst({
      where: {
        id: conversationId,
        userId: req.userId,
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    // Fetch at most 51 messages to determine whether more exist.
    const messages = await prisma.message.findMany({
      where: {
        conversationId: conversation.id,
      },
      orderBy: [
        { createdAt: "desc" },
        { id: "desc" },
      ],
      take: 51,
      select: {
        id: true,
        role: true,
        content: true,
        citations: true,
        createdAt: true,
      },
    });

    const hasMore = messages.length > 50;

    // Return messages in chronological order.
    const visibleMessages = messages.slice(0, 50).reverse();

    return res.status(200).json({
      success: true,
      conversation,
      messages: visibleMessages,
      hasMore,
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve messages.",
    });
  }
}


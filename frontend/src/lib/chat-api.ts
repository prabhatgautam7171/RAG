
import { apiRequest, getAuthToken } from "@/lib/api";

export interface ChatCitation {
  chunkId: string;
  documentId: string;
  documentName: string;
  pageNumber: number | null;
  sourceNumber: number;
  similarity: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: "USER" | "ASSISTANT";
  content: string;
  citations?: ChatCitation[] | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  lastMessage?: {
    content: string;
    role: "USER" | "ASSISTANT";
    createdAt: string;
  } | null;
  messageCount?: number;
}

interface StreamStartEvent {
  type: "start";
  conversationId: string;
  conversationTitle: string;
  userMessageId: string;
}

interface StreamTokenEvent {
  type: "token";
  content: string;
}

interface StreamDoneEvent {
  type: "done";
  message: ChatMessage;
}

interface StreamErrorEvent {
  type: "error";
  message: string;
}

type StreamEvent =
  | StreamStartEvent
  | StreamTokenEvent
  | StreamDoneEvent
  | StreamErrorEvent;

interface SendMessageCallbacks {
  onStart?: (event: StreamStartEvent) => void;
  onToken: (token: string) => void;
  onDone?: (message: ChatMessage) => void;
}

interface SendMessageResponse {
  success: boolean;
  conversationId: string;
  conversationTitle: string;
  userMessageId: string;
  message: ChatMessage;
}

interface ConversationListResponse {
  success: boolean;
  conversations: Conversation[];
}

interface ConversationMessagesResponse {
  success: boolean;
  conversationId: string;
  messages: ChatMessage[];
  hasMore?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function sendChatMessage(
  question: string,
  conversationId: string | undefined,
  callbacks: SendMessageCallbacks,
  signal?: AbortSignal
): Promise<SendMessageResponse> {
  if (!API_URL) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }

  let startEvent: StreamStartEvent | null = null;

  const token = getAuthToken();

  if (!token) {
    throw new Error("Authentication required. Please log in again.");
  }

  const response = await fetch(`${API_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      question,
      ...(conversationId ? { conversationId } : {}),
    }),
    signal,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);

    throw new Error(
      errorData?.message || `Chat request failed (${response.status}).`
    );
  }

  if (!response.body) {
    throw new Error("Streaming is not supported by this response.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let streamStarted = false;
  let completed = false;

  let result: SendMessageResponse | null = null;

  const processEvent = (rawEvent: string) => {
    const data = rawEvent
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trimStart())
      .join("\n");

    if (!data) return;

    let event: StreamEvent;

    try {
      event = JSON.parse(data) as StreamEvent;
    } catch {
      throw new Error("Received an invalid streaming event.");
    }

    switch (event.type) {
      case "start": {
        streamStarted = true;
        startEvent = event;
        streamStarted = true;
        callbacks.onStart?.(event);
        callbacks.onStart?.(event);

        break;
      }

      case "token": {
        callbacks.onToken(event.content);

        break;
      }

      case "done": {
        if (!startEvent) {
          throw new Error("Received completion before stream initialization.");
        }

        completed = true;

        const finalMessage: ChatMessage = {
          ...event.message,
          conversationId: startEvent.conversationId,
        };

        result = {
          success: true,
          conversationId: startEvent.conversationId,
          conversationTitle: startEvent.conversationTitle,
          userMessageId: startEvent.userMessageId,
          message: finalMessage,
        };

        callbacks.onDone?.(finalMessage);

        break;
      }

      case "error": {
        throw new Error(event.message);
      }

      default: {
        throw new Error("Received an unknown streaming event.");
      }
    }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      // Process complete SSE events.
      let boundary = buffer.indexOf("\n\n");

      while (boundary !== -1) {
        const rawEvent = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);

        processEvent(rawEvent);

        boundary = buffer.indexOf("\n\n");
      }
    }

    buffer += decoder.decode();

    // Process any remaining event.
    if (buffer.trim()) {
      processEvent(buffer);
    }

    if (!completed || !result) {
      throw new Error("The AI stream ended before the answer was completed.");
    }

    return result;
  } finally {
    reader.releaseLock();
  }
}

export async function fetchConversations(): Promise<Conversation[]> {
  const response = await apiRequest<ConversationListResponse>("/chat");

  return response.conversations;
}

export async function fetchConversationMessages(
  conversationId: string
): Promise<ChatMessage[]> {
  const response = await apiRequest<ConversationMessagesResponse>(
    `/chat/${conversationId}/messages`
  );

  return response.messages;
}

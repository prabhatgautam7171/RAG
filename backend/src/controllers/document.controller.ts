
import { Request, Response } from "express";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { generateEmbeddings } from "../services/embedding.service.js";
import prisma from "../config/database.js";
import { AuthRequest } from "../middleware/auth.middleware.js";
import { extractPdfText } from "../services/pdf.service.js";
import { createChunks } from "../services/document.service.js";




const STORAGE_DIR = path.resolve("storage/uploads");

export async function uploadDocument(
  req: AuthRequest,
  res: Response
) {
  let filePath: string | undefined;

  try {
    if (!req.userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file.",
      });
    }

    // Check the actual PDF signature, not just its MIME type.
    if (file.buffer.subarray(0, 5).toString() !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "The uploaded file is not a valid PDF.",
      });
    }

    const {
      text,
      totalPages,
      pages,
    } = await extractPdfText(file.buffer);

    if (!text.trim()) {
      return res.status(400).json({
        success: false,
        message: "The uploaded PDF contains no extractable text.",
      });
    }

    const chunks = createChunks(pages);

    if (chunks.length === 0) {
      return res.status(422).json({
        success: false,
        message: "Unable to extract document content.",
      });
    }

    const embeddings = await generateEmbeddings(
      chunks.map((chunk) => chunk.content)
    );

    if (embeddings.length !== chunks.length) {
      throw new Error("Chunk and embedding count mismatch.");
    }

    await mkdir(STORAGE_DIR, { recursive: true });

    const storageKey = `${randomUUID()}.pdf`;
    filePath = path.join(STORAGE_DIR, storageKey);

    await writeFile(filePath, file.buffer, { flag: "wx" });

    const document = await prisma.$transaction(async (tx) => {
      const createdDocument = await tx.document.create({
        data: {
          ownerId: req.userId!,
          filename: path.basename(file.originalname),
          mimeType: "application/pdf",
          sizeBytes: file.size,
          status: "PROCESSING",
          currentVersion: 1,
        },
      });

      const version = await tx.documentVersion.create({
        data: {
          documentId: createdDocument.id,
          versionNumber: 1,
          storageKey,
          status: "PROCESSING",
        },
      });

      const createdChunks = await Promise.all(
        chunks.map((chunk) =>
          tx.documentChunk.create({
            data: {
              ownerId: req.userId!,
              documentVersionId: version.id,
              chunkIndex: chunk.chunkIndex,
              content: chunk.content,
              pageNumber: chunk.pageNumber,
            },
            select: {
              id: true,
              chunkIndex: true,
            },
          })
        )
      );

      for (const createdChunk of createdChunks) {
        const embedding = embeddings[createdChunk.chunkIndex];

        if (!embedding) {
          throw new Error(
            `Missing embedding for chunk ${createdChunk.chunkIndex}`
          );
        }

        const vector = `[${embedding.join(",")}]`;

        await tx.$executeRaw`
          UPDATE "DocumentChunk"
          SET "embedding" = ${vector}::vector
          WHERE "id" = ${createdChunk.id}
        `;
      }

      await tx.documentVersion.update({
        where: { id: version.id },
        data: { status: "READY" },
      });

      return tx.document.update({
        where: { id: createdDocument.id },
        data: { status: "READY" },
        select: {
          id: true,
          filename: true,
          status: true,
          currentVersion: true,
          createdAt: true,
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: "Document uploaded and processed successfully.",
      document,
      pagesExtracted: totalPages,
      chunksCreated: chunks.length,
    });
  } catch (error) {
    if (filePath) {
      await unlink(filePath).catch(() => { });
    }

    console.error("Document upload error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process document.",
    });
  }
}


export async function replaceDocument(req: AuthRequest, res: Response) {
  let filePath: string | undefined;

  try {
    if (!req.userId) {
      return res.status(401).json({ success: false, message: "Unauthorized." });
    }

    const documentId = Array.isArray(req.params.documentId)
      ? req.params.documentId[0]
      : req.params.documentId;

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required.",
      });
    }

    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: "PDF file is required." });
    }

    // Verify ownership before processing the replacement.
    const existingDocument = await prisma.document.findFirst({
      where: {
        id: documentId,
        ownerId: req.userId,
        status: "READY",
      },
    });

    if (!existingDocument) {
      return res.status(404).json({
        success: false,
        message: "Document not found.",
      });
    }

    // Basic PDF validation.
    if (file.buffer.subarray(0, 5).toString() !== "%PDF-") {
      return res.status(400).json({
        success: false,
        message: "Invalid PDF file.",
      });
    }

    // Extract, chunk and embed the replacement.
    const {
      text,
      totalPages,
      pages,
    } = await extractPdfText(file.buffer);

    if (!text.trim()) {
      return res.status(422).json({
        success: false,
        message: "No readable text found in this PDF.",
      });
    }

    const chunks = createChunks(pages);

    if (chunks.length === 0) {
      return res.status(422).json({
        success: false,
        message: "No usable content found in this PDF.",
      });
    }

    const embeddings = await generateEmbeddings(
      chunks.map((chunk) => chunk.content)
    );

    if (embeddings.length !== chunks.length) {
      throw new Error("Embedding count does not match chunk count.");
    }

    // Save the new PDF before the database transaction.
    await mkdir(STORAGE_DIR, { recursive: true });

    const storageKey = `${randomUUID()}.pdf`;
    filePath = path.join(STORAGE_DIR, storageKey);

    await writeFile(filePath, file.buffer, { flag: "wx" });

    const nextVersion = existingDocument.currentVersion + 1;

    // Activate the new version atomically.
    const updatedDocument = await prisma.$transaction(
      async (tx) => {
        const version = await tx.documentVersion.create({
          data: {
            documentId: existingDocument.id,
            versionNumber: nextVersion,
            storageKey,
            status: "PROCESSING",
          },
        });

        await tx.documentChunk.createMany({
          data: chunks.map((chunk) => ({
            ownerId: req.userId!,
            documentVersionId: version.id,
            chunkIndex: chunk.chunkIndex,
            content: chunk.content,
            pageNumber: chunk.pageNumber,
          })),
        });

        for (let i = 0; i < chunks.length; i++) {
          const embedding = embeddings[i];

          if (
            !embedding ||
            embedding.length !== 768 ||
            !embedding.every(Number.isFinite)
          ) {
            throw new Error(`Invalid embedding for chunk ${i}.`);
          }

          const vector = `[${embedding.join(",")}]`;

          await tx.$executeRaw`
            UPDATE "DocumentChunk"
            SET "embedding" = ${vector}::vector
            WHERE "documentVersionId" = ${version.id}
            AND "chunkIndex" = ${i}
          `;
        }

        // Mark the previous version as inactive.
        await tx.documentVersion.updateMany({
          where: {
            documentId: existingDocument.id,
            versionNumber: existingDocument.currentVersion,
          },
          data: { status: "SUPERSEDED" },
        });

        // The new version is now ready.
        await tx.documentVersion.update({
          where: { id: version.id },
          data: { status: "READY" },
        });

        // Compare-and-update prevents concurrent replacements
        // from silently overwriting each other.
        const result = await tx.document.updateMany({
          where: {
            id: existingDocument.id,
            ownerId: req.userId!,
            currentVersion: existingDocument.currentVersion,
            status: "READY",
          },
          data: {
            currentVersion: nextVersion,
            filename: path.basename(file.originalname),
            mimeType: "application/pdf",
            sizeBytes: file.size,
          },
        });

        if (result.count !== 1) {
          throw new Error("Document changed during replacement. Please retry.");
        }

        return tx.document.findUniqueOrThrow({
          where: { id: existingDocument.id },
          select: {
            id: true,
            filename: true,
            status: true,
            currentVersion: true,
            updatedAt: true,
          },
        });
      },
      { maxWait: 5000, timeout: 30000 }
    );

    return res.status(200).json({
      success: true,
      message: "Document replaced successfully.",
      document: updatedDocument,
      pagesExtracted: totalPages,
      chunksCreated: chunks.length,
    });
  } catch (error) {
    if (filePath) {
      await unlink(filePath).catch(() => { });
    }

    console.error("Document replacement error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to replace document.",
    });
  }
}



export async function getDocuments(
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

    const documents = await prisma.document.findMany({
      where: {
        ownerId: req.userId,
        status: {
          not: "DELETING",
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      select: {
        id: true,
        filename: true,
        mimeType: true,
        sizeBytes: true,
        status: true,
        currentVersion: true,
        createdAt: true,
        versions: {
          where: {
            versionNumber: {
              // Only return the current version.
              // The current version number is checked below.
              gt: 0,
            },
          },
          select: {
            versionNumber: true,
            status: true,
            _count: {
              select: {
                chunks: true,
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      documents: documents.map((document) => {
        const currentVersion = document.versions.find(
          (version) =>
            version.versionNumber === document.currentVersion
        );

        return {
          id: document.id,
          filename: document.filename,
          mimeType: document.mimeType,
          sizeBytes: document.sizeBytes,
          status: document.status,
          currentVersion: document.currentVersion,
          chunksCount: currentVersion?._count.chunks ?? 0,
          createdAt: document.createdAt,
        };
      }),
    });
  } catch (error) {
    console.error("Get documents error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to retrieve documents.",
    });
  }
}


export async function deleteDocument(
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

    const documentId = Array.isArray(req.params.documentId)
      ? req.params.documentId[0]
      : req.params.documentId;

    if (!documentId) {
      return res.status(400).json({
        success: false,
        message: "Document ID is required.",
      });
    }

    const document = await prisma.document.findFirst({
      where: {
        id: documentId,
        ownerId: req.userId,
      },
      select: {
        id: true,
        status: true,
        versions: {
          select: {
            storageKey: true,
          },
        },
      },
    });

    if (!document) {
      return res.status(404).json({
        success: false,
        message: "Document not found.",
      });
    }

    // Mark the document as unavailable before deleting its files.
    await prisma.document.update({
      where: {
        id: document.id,
      },
      data: {
        status: "DELETING",
      },
    });

    // Delete every stored PDF version.
    for (const version of document.versions) {
      const filePath = path.join(
        STORAGE_DIR,
        path.basename(version.storageKey)
      );

      try {
        await unlink(filePath);
      } catch (error) {
        // Missing files are already effectively deleted.
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          error.code === "ENOENT"
        ) {
          continue;
        }

        // Leave the document in DELETING state so deletion can
        // be retried rather than pretending it succeeded.
        throw error;
      }
    }

    // Database relations use onDelete: Cascade.
    // This removes versions, chunks and their embeddings too.
    await prisma.document.delete({
      where: {
        id: document.id,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Document and associated data deleted successfully.",
    });
  } catch (error) {
    console.error("Delete document error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to completely delete document. Please retry.",
    });
  }
}


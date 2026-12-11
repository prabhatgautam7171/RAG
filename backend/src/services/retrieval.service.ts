
import prisma from "../config/database.js";
import { generateEmbeddings } from "./embedding.service.js";

export interface RetrievedChunk {
  chunkId: string;
  content: string;
  pageNumber: number | null;
  documentId: string;
  documentName: string;
  similarity: number;
}

export async function retrieveRelevantChunks(
  question: string,
  userId: string,
  limit = 5
): Promise<RetrievedChunk[]> {
  if (!question.trim()) {
    throw new Error("Question cannot be empty.");
  }

  if (!userId) {
    throw new Error("User ID is required.");
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
    throw new Error("Limit must be between 1 and 20.");
  }

  // Generate the question embedding.
  const [queryEmbedding] = await generateEmbeddings(
    [question],
    "RETRIEVAL_QUERY"
  );

  if (!queryEmbedding || queryEmbedding.length !== 768) {
    throw new Error("Invalid query embedding.");
  }

  const vector = `[${queryEmbedding.join(",")}]`;

  // Search only the authenticated user's current, ready documents.
  const results = await prisma.$queryRaw<RetrievedChunk[]>`
    SELECT
      dc."id" AS "chunkId",
      dc."content",
      dc."pageNumber",
      d."id" AS "documentId",
      d."filename" AS "documentName",
      (
        1 - (dc."embedding" <=> ${vector}::vector)
      )::float8 AS "similarity"
    FROM "DocumentChunk" dc
    INNER JOIN "DocumentVersion" dv
      ON dv."id" = dc."documentVersionId"
    INNER JOIN "Document" d
      ON d."id" = dv."documentId"
    WHERE
      dc."ownerId" = ${userId}
      AND d."ownerId" = ${userId}
      AND d."status" = 'READY'
      AND dv."status" = 'READY'
      AND dv."versionNumber" = d."currentVersion"
      AND dc."embedding" IS NOT NULL
    ORDER BY dc."embedding" <=> ${vector}::vector ASC
    LIMIT ${limit}
  `;

  return results;
}

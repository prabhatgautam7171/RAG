
import prisma from "../config/database.js";

interface StoreEmbeddingInput {
  chunkId: string;
  embedding: number[];
}

export async function storeEmbedding({
  chunkId,
  embedding,
}: StoreEmbeddingInput): Promise<void> {
  if (embedding.length !== 768) {
    throw new Error("Embedding must contain exactly 768 dimensions.");
  }

  if (!embedding.every(Number.isFinite)) {
    throw new Error("Embedding contains invalid numeric values.");
  }

  const vector = `[${embedding.join(",")}]`;

  await prisma.$executeRaw`
    UPDATE "DocumentChunk"
    SET "embedding" = ${vector}::vector
    WHERE "id" = ${chunkId}
  `;
}


import dotenv from "dotenv";
import prisma from "./config/database.js";
import { generateEmbeddings } from "./services/embedding.service.js";
import { storeEmbedding } from "./services/vector.service.js";

dotenv.config();

async function main() {
  const chunk = await prisma.documentChunk.findFirst({
    select: { id: true, content: true },
  });

  if (!chunk) {
    throw new Error("No document chunks found. Upload a PDF first.");
  }

  const [embedding] = await generateEmbeddings([chunk.content]);

  await storeEmbedding({
    chunkId: chunk.id,
    embedding,
  });

  console.log("Embedding successfully stored!");
  console.log("Chunk ID:", chunk.id);

  const result = await prisma.$queryRaw<Array<{ embedding: string | null }>>`
    SELECT "embedding"::text AS embedding
    FROM "DocumentChunk"
    WHERE "id" = ${chunk.id}
  `;

  console.log("Stored vector:", result[0]?.embedding?.slice(0, 100));
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });

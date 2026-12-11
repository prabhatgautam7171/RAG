
import { getGeminiClient } from "../config/gemini.js";

const EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 768;
const BATCH_SIZE = 32;

type EmbeddingTask = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

export async function generateEmbeddings(
  texts: string[],
  taskType: EmbeddingTask = "RETRIEVAL_DOCUMENT"
): Promise<number[][]> {
  if (texts.length === 0) return [];

  if (texts.some((text) => !text.trim())) {
    throw new Error("Cannot embed empty text.");
  }

  const client = getGeminiClient();
  const allEmbeddings: number[][] = [];

  // Process chunks in smaller batches.
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);

    const response = await client.models.embedContent({
      model: EMBEDDING_MODEL,
      contents: batch,
      config: {
        taskType,
        outputDimensionality: EMBEDDING_DIMENSIONS,
      },
    });

    if (response.embeddings?.length !== batch.length) {
      throw new Error("Embedding response count mismatch.");
    }

    for (const item of response.embeddings) {
      if (
        !item.values ||
        item.values.length !== EMBEDDING_DIMENSIONS ||
        !item.values.every(Number.isFinite)
      ) {
        throw new Error("Invalid embedding returned by Gemini.");
      }

      allEmbeddings.push(item.values);
    }
  }

  return allEmbeddings;
}

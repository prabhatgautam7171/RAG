
import dotenv from "dotenv";
import { generateEmbeddings } from "./services/embedding.service.js";

dotenv.config();

async function main() {
  const texts = [
    "Artificial intelligence helps computers perform intelligent tasks.",
    "Machine learning allows computers to learn from data.",
    "The capital of France is Paris.",
  ];

  const embeddings = await generateEmbeddings(texts);

  console.log("Number of embeddings:", embeddings.length);
  console.log("Dimensions:", embeddings[0]?.length);
  console.log("First 5 values:", embeddings[0]?.slice(0, 5));
}

main().catch((error) => {
  console.error("Embedding test failed:", error);
  process.exitCode = 1;
});


export interface DocumentChunkInput {
  chunkIndex: number;
  pageNumber: number;
  content: string;
}

const CHUNK_SIZE = 1000;
const CHUNK_OVERLAP = 150;

export function createChunks(pages: string[]): DocumentChunkInput[] {
  const chunks: DocumentChunkInput[] = [];
  let chunkIndex = 0;

  pages.forEach((pageText, pageIndex) => {
    const text = pageText.trim();

    if (!text) return;

    let start = 0;

    while (start < text.length) {
      let end = Math.min(start + CHUNK_SIZE, text.length);

      // Prefer breaking at a word boundary.
      if (end < text.length) {
        const boundary = text.lastIndexOf(" ", end);

        if (boundary > start) {
          end = boundary;
        }
      }

      const content = text.slice(start, end).trim();

      if (content) {
        chunks.push({
          chunkIndex: chunkIndex++,
          pageNumber: pageIndex + 1,
          content,
        });
      }

      if (end >= text.length) break;

      start = Math.max(end - CHUNK_OVERLAP, start + 1);
    }
  });

  return chunks;
}

import { ChromaClient } from "chromadb";

const client = new ChromaClient({
  host: process.env.CHROMA_HOST || "localhost",
  port: Number(process.env.CHROMA_PORT || 8000),
});

let collection;

// We supply our own Gemini embeddings, so no embedding function is attached.
export async function getCollection() {
  if (!collection) {
    collection = await client.getOrCreateCollection({
      name: "support_knowledge",
      metadata: { "hnsw:space": "cosine" },
      embeddingFunction: null,
    });
  }
  return collection;
}

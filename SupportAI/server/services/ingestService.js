import { extractPages } from "./pdfService.js";
import { createChunks } from "./chunkService.js";
import { embedTexts } from "../config/gemini.js";
import { getCollection } from "../config/chroma.js";

/** Process A: PDF -> text -> chunks -> embeddings -> ChromaDB. */
export async function ingestPdf({ buffer, fileName, documentId, tenantId }) {
  const size = Number(process.env.CHUNK_SIZE || 1200);
  const overlap = Number(process.env.CHUNK_OVERLAP || 200);

  const pages = await extractPages(buffer);
  const records = [];

  for (const p of pages) {
    createChunks(p.text, size, overlap).forEach((text, idx) => {
      records.push({ id: `${documentId}_p${p.page}_c${idx}`, text, page: p.page });
    });
  }

  if (!records.length) {
    throw new Error("No readable text found. Scanned PDFs need OCR first.");
  }

  const embeddings = await embedTexts(records.map((r) => r.text), "RETRIEVAL_DOCUMENT");
  const collection = await getCollection();

  await collection.add({
    ids: records.map((r) => r.id),
    embeddings,
    documents: records.map((r) => r.text),
    metadatas: records.map((r) => ({
      documentId: String(documentId),
      fileName,
      page: r.page,
      tenantId: String(tenantId),
    })),
  });

  return { pageCount: pages.length, chunkCount: records.length };
}

export async function removeDocumentVectors(documentId, tenantId) {
  const collection = await getCollection();
  await collection.delete({
    where: { $and: [{ documentId: String(documentId) }, { tenantId: String(tenantId) }] },
  });
}

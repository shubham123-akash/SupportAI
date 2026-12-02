import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

/** Returns [{ page, text }]. Page numbers are kept for citations. */
export async function extractPages(buffer) {
  const pdf = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((it) => it.str ?? "").join(" ");
    pages.push({ page: i, text });
  }
  return pages;
}

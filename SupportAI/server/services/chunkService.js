/** Fixed-size chunks with overlap, preferring to cut at a sentence boundary. */
export function createChunks(text, size = 1200, overlap = 200) {
  const clean = text.replace(/\s+/g, " ").trim();
  const chunks = [];
  let start = 0;

  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);

    if (end < clean.length) {
      const lastStop = clean.lastIndexOf(". ", end);
      if (lastStop > start + size * 0.6) end = lastStop + 1;
    }

    const chunk = clean.slice(start, end).trim();
    if (chunk.length > 20) chunks.push(chunk);

    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return chunks;
}

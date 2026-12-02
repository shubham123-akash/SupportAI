import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
export default ai;

const BATCH = 50;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const isQuota = (err) => err?.status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(err?.message || "");
const isBusy = (err) => err?.status === 503 || /UNAVAILABLE|high demand/i.test(err?.message || "");
const isNetwork = (err) => err?.status === undefined && /fetch failed|ECONN|ETIMEDOUT|ENOTFOUND/i.test(err?.message || "");

/** Retry only for brief overloads or network blips. Never retry quota errors (retries burn quota). */
async function withRetry(fn, attempts = 2) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (isQuota(err) || !(isBusy(err) || isNetwork(err))) throw err;
      await sleep(1500 * 2 ** i);
    }
  }
  throw lastErr;
}

export async function embedTexts(texts, taskType = "RETRIEVAL_DOCUMENT") {
  const out = [];
  for (let i = 0; i < texts.length; i += BATCH) {
    const batch = texts.slice(i, i + BATCH);
    const res = await withRetry(() =>
      ai.models.embedContent({
        model: process.env.GEMINI_EMBEDDING_MODEL,
        contents: batch,
        config: { taskType },
      })
    );
    if (!res.embeddings || res.embeddings.length !== batch.length) {
      throw new Error("Embedding generation failed");
    }
    out.push(...res.embeddings.map((e) => e.values));
  }
  return out;
}

export async function embedQuery(text) {
  const [v] = await embedTexts([text], "RETRIEVAL_QUERY");
  return v;
}

/** Tries each model in GEMINI_CHAT_MODELS. A quota error skips straight to the next model. */
export async function generateText(prompt) {
  const models = (process.env.GEMINI_CHAT_MODELS || process.env.GEMINI_CHAT_MODEL || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  const failures = [];
  let allQuota = true;

  for (const model of models) {
    try {
      const res = await withRetry(() =>
        ai.models.generateContent({ model, contents: prompt, config: { temperature: 0.2 } })
      );
      return res.text;
    } catch (err) {
      if (!isQuota(err)) allQuota = false;
      console.warn(`Model ${model} failed (${err.status ?? "network"}): ${String(err.message).slice(0, 120)}`);
      failures.push(model);
    }
  }

  const e = new Error(
    allQuota
      ? "Today's free Gemini limit is used up for these models. Wait for the quota to reset, or add models or billing."
      : `The AI service couldn't answer right now (tried: ${failures.join(", ")}). Check your internet connection and try again in a minute.`
  );
  e.status = allQuota ? 429 : 503;
  throw e;
}
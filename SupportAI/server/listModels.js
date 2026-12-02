import "dotenv/config";
import ai from "./config/gemini.js";

const pager = await ai.models.list();
for await (const m of pager) {
  if (m.supportedActions?.includes("generateContent")) console.log(m.name);
}
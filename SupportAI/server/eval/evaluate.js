// Usage: EVAL_TENANT_ID=<your tenantId> npm run eval
// Find your tenantId in MongoDB (users collection) after registering and uploading documents.
// Add ~30 questions to questions.json. expectedFile: null means "should NOT be answerable".
import "dotenv/config";
import fs from "node:fs";
import { retrieveContext, generateAnswer } from "../services/ragService.js";

const tenantId = process.env.EVAL_TENANT_ID;
if (!tenantId) throw new Error("Set EVAL_TENANT_ID");

const questions = JSON.parse(fs.readFileSync(new URL("./questions.json", import.meta.url)));
let recall = 0, answerable = 0, correct = 0, citeOk = 0, refusedOk = 0, unanswerable = 0;

for (const q of questions) {
  const sources = await retrieveContext(q.question, tenantId);
  const result = await generateAnswer(q.question, sources);

  if (q.expectedFile) {
    answerable++;
    const hit = sources.some((s) => s.fileName === q.expectedFile);
    if (hit) recall++;
    const kw = q.expectedKeywords.every((k) => result.answer.toLowerCase().includes(k.toLowerCase()));
    if (result.grounded && kw) correct++;
    if (result.sources.some((s) => s.fileName === q.expectedFile)) citeOk++;
    console.log(`${hit ? "HIT " : "MISS"} | ${kw ? "OK " : "BAD"} | ${q.question}`);
  } else {
    unanswerable++;
    if (!result.grounded) refusedOk++;
    console.log(`${!result.grounded ? "REFUSED" : "HALLUCINATED?"} | ${q.question}`);
  }
}

const pct = (a, b) => (b ? ((a / b) * 100).toFixed(0) + "%" : "n/a");
console.log("\n--- Results ---");
console.log(`Retrieval Recall@K:   ${pct(recall, answerable)}`);
console.log(`Answer correctness:   ${pct(correct, answerable)}`);
console.log(`Citation accuracy:    ${pct(citeOk, answerable)}`);
console.log(`Correct refusals:     ${pct(refusedOk, unanswerable)}`);

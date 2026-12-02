import { askSupportAI } from "../services/ragService.js";

// "Try it" endpoint used on the Knowledge base page.
export async function ask(req, res) {
  const question = (req.body.question || "").trim();
  if (!question) return res.status(400).json({ message: "Type a question first." });
  res.json(await askSupportAI(question, req.user.tenantId));
}

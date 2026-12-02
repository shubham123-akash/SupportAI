import Ticket from "../models/Ticket.js";
import { askSupportAI } from "../services/ragService.js";

const scoped = (req) => ({ _id: req.params.id, tenantId: req.user.tenantId });

export async function createTicket(req, res) {
  const { customerName, customerEmail, subject, question } = req.body;
  if (!customerName || !customerEmail || !subject || !question)
    return res.status(400).json({ message: "Fill in every ticket field." });
  const ticket = await Ticket.create({
    tenantId: req.user.tenantId,
    customerName,
    customerEmail,
    subject,
    question,
  });
  res.status(201).json(ticket);
}

export async function listTickets(req, res) {
  const filter = { tenantId: req.user.tenantId };
  if (req.query.status) filter.status = req.query.status;
  res.json(await Ticket.find(filter).sort("-createdAt"));
}

export async function getTicket(req, res) {
  const ticket = await Ticket.findOne(scoped(req));
  if (!ticket) return res.status(404).json({ message: "Ticket not found." });
  res.json(ticket);
}

export async function draftReply(req, res) {
  const ticket = await Ticket.findOne(scoped(req));
  if (!ticket) return res.status(404).json({ message: "Ticket not found." });
  if (ticket.status === "CLOSED") return res.status(400).json({ message: "This ticket is closed." });

  const result = await askSupportAI(`${ticket.subject}\n${ticket.question}`, req.user.tenantId);
  ticket.set({
    aiDraft: result.answer,
    grounded: result.grounded,
    sources: result.sources,
    finalReply: result.answer,
    status: "AI_DRAFTED",
  });
  await ticket.save();
  res.json(ticket);
}

export async function approveReply(req, res) {
  const reply = (req.body.finalReply || "").trim();
  if (!reply) return res.status(400).json({ message: "The reply can't be empty." });
  const ticket = await Ticket.findOne(scoped(req));
  if (!ticket) return res.status(404).json({ message: "Ticket not found." });
  ticket.set({ finalReply: reply, status: "APPROVED", approvedBy: req.user.id });
  await ticket.save();
  res.json(ticket);
}

export async function closeTicket(req, res) {
  const ticket = await Ticket.findOneAndUpdate(scoped(req), { status: "CLOSED" }, { new: true });
  if (!ticket) return res.status(404).json({ message: "Ticket not found." });
  res.json(ticket);
}

export async function stats(req, res) {
  const rows = await Ticket.aggregate([
    { $match: { tenantId: req.user.tenantId } },
    { $group: { _id: "$status", n: { $sum: 1 } } },
  ]);
  const by = Object.fromEntries(rows.map((r) => [r._id, r.n]));
  res.json({
    total: rows.reduce((a, r) => a + r.n, 0),
    open: by.OPEN || 0,
    drafted: by.AI_DRAFTED || 0,
    approved: by.APPROVED || 0,
    closed: by.CLOSED || 0,
  });
}

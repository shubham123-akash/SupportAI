import Document from "../models/Document.js";
import { ingestPdf, removeDocumentVectors } from "../services/ingestService.js";

export async function uploadDocument(req, res) {
  const file = req.file;
  if (!file) return res.status(400).json({ message: "Choose a PDF to upload." });
  if (file.mimetype !== "application/pdf" || file.buffer.subarray(0, 4).toString() !== "%PDF")
    return res.status(400).json({ message: "Only PDF files are supported." });

  const doc = await Document.create({
    tenantId: req.user.tenantId,
    fileName: file.originalname,
    uploadedBy: req.user.id,
  });

  try {
    const { pageCount, chunkCount } = await ingestPdf({
      buffer: file.buffer,
      fileName: file.originalname,
      documentId: doc._id,
      tenantId: req.user.tenantId,
    });
    doc.set({ pageCount, chunkCount, status: "PROCESSED" });
    await doc.save();
    res.status(201).json(doc);
  } catch (err) {
    doc.set({ status: "FAILED", error: err.message });
    await doc.save();
    res.status(422).json({ message: `Could not process ${file.originalname}: ${err.message}` });
  }
}

export async function listDocuments(req, res) {
  res.json(await Document.find({ tenantId: req.user.tenantId }).sort("-createdAt"));
}

export async function deleteDocument(req, res) {
  const doc = await Document.findOne({ _id: req.params.id, tenantId: req.user.tenantId });
  if (!doc) return res.status(404).json({ message: "Document not found." });
  if (doc.status === "PROCESSED") await removeDocumentVectors(doc._id, req.user.tenantId);
  await doc.deleteOne();
  res.json({ message: "Document deleted." });
}

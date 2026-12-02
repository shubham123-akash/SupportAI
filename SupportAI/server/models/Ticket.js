import mongoose from "mongoose";

const sourceSchema = new mongoose.Schema(
  {
    citation: Number,
    fileName: String,
    page: Number,
    documentId: String,
    snippet: String,
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    customerName: { type: String, required: true },
    customerEmail: { type: String, required: true },
    subject: { type: String, required: true },
    question: { type: String, required: true },

    aiDraft: String,
    grounded: Boolean, // false when no relevant source was found
    sources: [sourceSchema],
    finalReply: String,

    status: {
      type: String,
      enum: ["OPEN", "AI_DRAFTED", "APPROVED", "CLOSED"],
      default: "OPEN",
    },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Ticket", ticketSchema);

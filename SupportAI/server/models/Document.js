import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    tenantId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    fileName: { type: String, required: true },
    pageCount: Number,
    chunkCount: Number,
    status: { type: String, enum: ["PROCESSING", "PROCESSED", "FAILED"], default: "PROCESSING" },
    error: String,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Document", documentSchema);

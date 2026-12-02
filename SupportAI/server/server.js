import "dotenv/config";
import express from "express";
import cors from "cors";
import { connectDB } from "./config/db.js";
import { getCollection } from "./config/chroma.js";
import routes from "./routes/index.js";
import { errorHandler } from "./middleware/auth.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api", routes);
app.use(errorHandler);

const port = process.env.PORT || 5000;

await connectDB();
await getCollection();
console.log("ChromaDB connected");
app.listen(port, () => console.log(`SupportAI API on http://localhost:${port}`));

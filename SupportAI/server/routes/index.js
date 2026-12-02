import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { requireAuth } from "../middleware/auth.js";
import * as auth from "../controllers/authController.js";
import * as docs from "../controllers/documentController.js";
import * as tickets from "../controllers/ticketController.js";
import * as ai from "../controllers/aiController.js";

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const aiLimiter = rateLimit({ windowMs: 60_000, max: 20, message: { message: "Too many AI requests. Wait a minute and try again." } });

// express 4 doesn't catch async errors, so wrap handlers
const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

router.post("/auth/register", h(auth.register));
router.post("/auth/login", h(auth.login));
router.get("/auth/me", requireAuth, h(auth.me));

router.post("/documents/upload", requireAuth, upload.single("file"), h(docs.uploadDocument));
router.get("/documents", requireAuth, h(docs.listDocuments));
router.delete("/documents/:id", requireAuth, h(docs.deleteDocument));

router.post("/knowledge/ask", requireAuth, aiLimiter, h(ai.ask));

router.get("/tickets/stats", requireAuth, h(tickets.stats));
router.post("/tickets", requireAuth, h(tickets.createTicket));
router.get("/tickets", requireAuth, h(tickets.listTickets));
router.get("/tickets/:id", requireAuth, h(tickets.getTicket));
router.post("/tickets/:id/draft", requireAuth, aiLimiter, h(tickets.draftReply));
router.patch("/tickets/:id/approve", requireAuth, h(tickets.approveReply));
router.patch("/tickets/:id/close", requireAuth, h(tickets.closeTicket));

export default router;

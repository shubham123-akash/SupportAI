import jwt from "jsonwebtoken";
import mongoose from "mongoose";

// tenantId always comes from the verified token, never from the request body.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Sign in to continue." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: payload.id,
      tenantId: new mongoose.Types.ObjectId(payload.tenantId),
    };
    next();
  } catch {
    res.status(401).json({ message: "Your session has expired. Sign in again." });
  }
}

export function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Something went wrong." });
}

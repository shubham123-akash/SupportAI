import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

const sign = (u) =>
  jwt.sign({ id: u._id, tenantId: u.tenantId }, process.env.JWT_SECRET, { expiresIn: "7d" });

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  organization: u.organization,
});

export async function register(req, res) {
  const { name, organization, email, password } = req.body;
  if (!name || !organization || !email || !password || password.length < 8)
    return res.status(400).json({ message: "Fill in every field. Password needs 8+ characters." });
  if (await User.findOne({ email: email.toLowerCase() }))
    return res.status(409).json({ message: "An account with this email already exists." });

  const user = await User.create({
    name,
    organization,
    email,
    password: await bcrypt.hash(password, 10),
    tenantId: new mongoose.Types.ObjectId(),
  });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
}

export async function login(req, res) {
  const user = await User.findOne({ email: (req.body.email || "").toLowerCase() });
  if (!user || !(await bcrypt.compare(req.body.password || "", user.password)))
    return res.status(401).json({ message: "Email or password is incorrect." });
  res.json({ token: sign(user), user: publicUser(user) });
}

export async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ message: "Sign in to continue." });
  res.json({ user: publicUser(user) });
}

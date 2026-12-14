import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { User } from "../models/index.js";
import * as v from "../validators/index.js";
import { AppError, ok } from "../utils/http.js";
import { saveImages } from "../services/storage.js";

const cookie = () => ({ httpOnly: true, secure: config.isProd, sameSite: "lax", path: "/" });

function startSession(res, user, remember) {
  const token = jwt.sign({ id: user.id, v: user.tokenVersion }, config.jwtSecret, { expiresIn: remember ? "7d" : "1d" });
  res.cookie("token", token, { ...cookie(), ...(remember && { maxAge: 7 * 86400000 }) });
}
export const publicUser = async (user) => {
  await user.populate("department", "name");
  const { password, tokenVersion, ...rest } = user.toObject();
  return rest;
};

export async function register(req, res) {
  const data = v.register.parse(req.body); // unknown keys such as "role" are dropped
  const user = await User.create({ ...data, role: "student", password: await bcrypt.hash(data.password, 12) });
  startSession(res, user);
  ok(res, await publicUser(user), "Account created", 201);
}

export async function login(req, res) {
  const data = v.login.parse(req.body);
  const user = await User.findOne({ email: data.email.toLowerCase() }).select("+password");
  if (!user || !(await bcrypt.compare(data.password, user.password))) throw new AppError(401, "Incorrect email or password");
  if (!user.isActive) throw new AppError(403, "This account has been deactivated");
  startSession(res, user, data.remember);
  ok(res, await publicUser(user), "Logged in");
}

export const me = async (req, res) => ok(res, await publicUser(req.user));
export const logout = async (req, res) => {
  const token = req.cookies?.token;
  if (token) {
    let payload;
    try { payload = jwt.verify(token, config.jwtSecret); }
    catch { payload = null; }
    if (payload?.id) {
      const user = await User.findById(payload.id);
      if (user && user.tokenVersion === payload.v) {
        user.tokenVersion += 1;
        await user.save();
      }
    }
  }
  res.clearCookie("token", cookie());
  ok(res, {}, "Logged out");
};

export async function updateProfile(req, res) {
  req.user.name = v.profile.parse(req.body).name;
  if (req.files?.length) [req.user.profileImage] = await saveImages(req.files.slice(0, 1));
  await req.user.save();
  ok(res, await publicUser(req.user), "Profile updated");
}

export async function changePassword(req, res) {
  const data = v.changePassword.parse(req.body);
  const user = await User.findById(req.user.id).select("+password");
  if (!(await bcrypt.compare(data.currentPassword, user.password))) throw new AppError(400, "Current password is incorrect");
  user.password = await bcrypt.hash(data.newPassword, 12);
  user.tokenVersion += 1; // signs out other sessions
  await user.save();
  startSession(res, user);
  ok(res, {}, "Password changed");
}

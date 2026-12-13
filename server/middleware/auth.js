import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { User } from "../models/index.js";
import { AppError } from "../utils/http.js";

export async function authenticate(req, res, next) {
  const token = req.cookies?.token;
  if (!token) throw new AppError(401, "Please log in to continue");
  let payload;
  try { payload = jwt.verify(token, config.jwtSecret); }
  catch { throw new AppError(401, "Your session has expired. Please log in again"); }
  const user = await User.findById(payload.id);
  if (!user || !user.isActive || user.tokenVersion !== payload.v)
    throw new AppError(401, "This session is no longer valid");
  req.user = user; // role always comes from the database
  next();
}

export const allow = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) throw new AppError(403, "You do not have permission to do this");
  next();
};

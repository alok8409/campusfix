import mongoose from "mongoose";

export class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const ok = (res, data = {}, message = "Operation completed successfully", status = 200) =>
  res.status(status).json({ success: true, message, data });
export const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new AppError(400, "Invalid ID");
  return id;
};
export const pageParams = (q) => {
  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

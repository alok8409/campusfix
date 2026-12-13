import { Notification, Issue, User } from "../models/index.js";
import { AppError, ok, assertId, pageParams } from "../utils/http.js";

export async function notifications(req, res) {
  const mine = { recipient: req.user._id };
  const { page, limit, skip } = pageParams(req.query);
  const [items, total, unread] = await Promise.all([
    Notification.find(mine).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(mine), Notification.countDocuments({ ...mine, isRead: false })]);
  ok(res, { items, unread, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
export async function readOne(req, res) {
  const n = await Notification.findOneAndUpdate({ _id: assertId(req.params.id), recipient: req.user._id }, { isRead: true });
  if (!n) throw new AppError(404, "Notification not found");
  ok(res);
}
export async function readAll(req, res) {
  await Notification.updateMany({ recipient: req.user._id }, { isRead: true });
  ok(res);
}

export async function publicStats(req, res) {
  const [reported, resolved, students] = await Promise.all([
    Issue.countDocuments(), Issue.countDocuments({ status: "Resolved" }), User.countDocuments({ role: "student" })]);
  ok(res, { reported, resolved, students });
}

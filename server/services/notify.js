import { Notification, User } from "../models/index.js";

export async function notify(recipients, issue, type, title, message) {
  const ids = [...new Set([recipients].flat().filter(Boolean).map((r) => String(r._id || r)))];
  if (ids.length) await Notification.insertMany(ids.map((recipient) => ({ recipient, issue: issue._id, type, title, message })));
}

export async function notifyAdmins(issue, type, title, message) {
  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  await notify(admins, issue, type, title, message);
}

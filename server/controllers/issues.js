import { Issue, Comment, Support } from "../models/index.js";
import * as v from "../validators/index.js";
import { AppError, ok } from "../utils/http.js";
import { CLOSED, SUPPORT_ALERT_AT } from "../utils/constants.js";
import { findDuplicates } from "../services/duplicates.js";
import { saveImages } from "../services/storage.js";
import { notify, notifyAdmins } from "../services/notify.js";
import { dueDate, getIssue, hasSupported, listIssues, nextTicketId, record, reopenDays } from "../services/issues.js";

const shape = ({ building, block, floor, room, additionalDetails, ...rest }) =>
  ({ ...rest, location: { building, block, floor, room, additionalDetails } });
const same = (a, b) => a && b && String(a._id || a) === String(b._id || b);

// What a student may see about someone else's complaint.
const summary = (i) => ({ _id: i._id, ticketId: i.ticketId, title: i.title, description: i.description, category: i.category,
  location: i.location, status: i.status, supportCount: i.supportCount, createdAt: i.createdAt });

export async function checkDuplicates(req, res) {
  const input = shape(v.issue.parse(req.body));
  const matches = await findDuplicates(input);
  ok(res, await Promise.all(matches.map(async (i) => ({
    ...summary(i), isOwn: same(i.reportedBy, req.user), supported: await hasSupported(i._id, req.user._id),
  }))));
}

export async function create(req, res) {
  const input = shape(v.issue.parse(req.body));
  const images = await saveImages(req.files);
  const issue = await Issue.create({
    ...input, images, ticketId: await nextTicketId(), reportedBy: req.user._id, dueAt: dueDate("medium"),
    statusHistory: [{ status: "Submitted", action: "Complaint submitted", by: req.user._id }],
  });
  await notify(req.user, issue, "received", "Complaint received", `${issue.ticketId} has been submitted.`);
  await notifyAdmins(issue, "new", "New complaint", `${issue.ticketId}: ${issue.title}`);
  ok(res, issue, "Complaint submitted", 201);
}

export const mine = async (req, res) => ok(res, await listIssues(req.query, { reportedBy: req.user._id }));

export async function stats(req, res) {
  const rows = await Issue.aggregate([{ $match: { reportedBy: req.user._id } }, { $group: { _id: "$status", n: { $sum: 1 } } }]);
  const count = (...s) => rows.filter((r) => s.includes(r._id)).reduce((t, r) => t + r.n, 0);
  ok(res, { total: rows.reduce((t, r) => t + r.n, 0), pending: count("Submitted", "Under Review", "Assigned", "Reopened"),
    inProgress: count("In Progress"), resolved: count("Resolved") });
}

export async function detail(req, res) {
  const issue = await getIssue(req.params.id);
  const { role, _id } = req.user;
  if (role === "staff" && !same(issue.assignedTo, _id)) throw new AppError(403, "This complaint is not assigned to you");
  if (role === "student" && !same(issue.reportedBy, _id))
    return ok(res, { ...summary(issue), limited: true, supported: await hasSupported(issue._id, _id) });

  await issue.populate([{ path: "department", select: "name" }, { path: "assignedTo", select: "name" },
    { path: "reportedBy", select: "name studentId email" }, { path: "statusHistory.by", select: "name role" }]);
  const comments = await Comment.find({ issue: issue._id, ...(role === "student" && { visibility: "public" }) })
    .sort({ createdAt: 1 }).populate("author", "name role");
  const data = issue.toObject();
  if (role === "student") data.statusHistory = data.statusHistory.map(({ status, action, at }) => ({ status, action, at }));
  const days = await reopenDays();
  data.canReopen = role === "student" && issue.status === "Resolved" && Date.now() - issue.resolvedAt <= days * 86400000;
  ok(res, { ...data, comments });
}

export async function addComment(req, res) {
  const issue = await getIssue(req.params.id);
  const { role, _id } = req.user;
  if (role === "student" && !same(issue.reportedBy, _id)) throw new AppError(403, "You can only comment on your own complaints");
  if (role === "staff") throw new AppError(403, "Staff add work notes instead");
  const { message } = v.message.parse(req.body);
  const comment = await Comment.create({ issue: issue._id, author: _id, message });
  if (role === "admin") await notify(issue.reportedBy, issue, "comment", "New reply", `An administrator replied on ${issue.ticketId}.`);
  else await notifyAdmins(issue, "comment", "New student comment", `New comment on ${issue.ticketId}.`);
  ok(res, comment, "Comment added", 201);
}

export async function reopen(req, res) {
  const issue = await getIssue(req.params.id);
  if (!same(issue.reportedBy, req.user)) throw new AppError(403, "You can only reopen your own complaints");
  if (issue.status !== "Resolved") throw new AppError(400, "Only resolved complaints can be reopened");
  if (Date.now() - issue.resolvedAt > (await reopenDays()) * 86400000) throw new AppError(400, "The reopening period has ended");
  const { reason } = v.reason.parse(req.body);
  issue.status = "Reopened";
  issue.resolvedAt = undefined;
  issue.dueAt = dueDate(issue.priority);
  record(issue, req.user, "Reopened by student", reason);
  await issue.save();
  await Comment.create({ issue: issue._id, author: req.user._id, message: `Reopened: ${reason}` });
  await notify(req.user, issue, "reopened", "Complaint reopened", `${issue.ticketId} has been reopened.`);
  await notifyAdmins(issue, "reopened", "Complaint reopened", `${issue.ticketId} was reopened.`);
  await notify(issue.assignedTo, issue, "reopened", "Task reopened", `${issue.ticketId} was reopened.`);
  ok(res, issue, "Complaint reopened");
}

export async function support(req, res) {
  const issue = await getIssue(req.params.id);
  if (same(issue.reportedBy, req.user)) throw new AppError(400, "You cannot support your own complaint");
  if (CLOSED.includes(issue.status)) throw new AppError(400, "This complaint is already closed");
  try { await Support.create({ issue: issue._id, student: req.user._id }); }
  catch (e) { if (e.code === 11000) throw new AppError(409, "You already support this complaint"); throw e; }
  const updated = await Issue.findByIdAndUpdate(issue._id, { $inc: { supportCount: 1 } }, { returnDocument: "after" });
  if (updated.supportCount === SUPPORT_ALERT_AT)
    await notifyAdmins(issue, "support", "Widely reported issue", `${issue.ticketId} now has ${SUPPORT_ALERT_AT} supporters.`);
  ok(res, { supportCount: updated.supportCount }, "Support added", 201);
}

export async function unsupport(req, res) {
  const issue = await getIssue(req.params.id);
  const { deletedCount } = await Support.deleteOne({ issue: issue._id, student: req.user._id });
  if (!deletedCount) throw new AppError(404, "You have not supported this complaint");
  const updated = await Issue.findByIdAndUpdate(issue._id, { $inc: { supportCount: -1 } }, { returnDocument: "after" });
  ok(res, { supportCount: updated.supportCount }, "Support removed");
}

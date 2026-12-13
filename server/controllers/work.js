// Admin and staff actions on complaints.
import { Issue, Comment, User, Department } from "../models/index.js";
import * as v from "../validators/index.js";
import { AppError, ok } from "../utils/http.js";
import { saveImages } from "../services/storage.js";
import { notify } from "../services/notify.js";
import { dueDate, getIssue, listIssues, record } from "../services/issues.js";

const TRANSITIONS = {
  Submitted: ["Under Review", "Rejected"],
  "Under Review": ["Rejected"],
  Assigned: ["In Progress", "Under Review", "Rejected"],
  "In Progress": ["Rejected"],
  Reopened: ["Under Review", "In Progress", "Rejected"],
  Resolved: [],
  Rejected: ["Under Review"],
};
const NOTICE = { "Under Review": ["reviewed", "Complaint under review"], "In Progress": ["started", "Work has started"], Rejected: ["rejected", "Complaint rejected"] };

async function staffIssue(req) {
  const issue = await getIssue(req.params.id);
  if (req.user.role === "staff" && String(issue.assignedTo) !== req.user.id) throw new AppError(403, "This complaint is not assigned to you");
  return issue;
}

async function move(req, res, issue, status, note) {
  if (!TRANSITIONS[issue.status].includes(status)) throw new AppError(400, `Cannot change ${issue.status} to ${status}`);
  if (status === "In Progress" && !issue.assignedTo) throw new AppError(400, "Assign a staff member first");
  if (status === "Rejected" && (!note || note.length < 5)) throw new AppError(400, "A reason is required to reject a complaint");
  issue.status = status;
  record(issue, req.user, `Status changed to ${status}`, note);
  await issue.save();
  if (status === "Rejected") await Comment.create({ issue: issue._id, author: req.user._id, message: `Rejected: ${note}` });
  if (NOTICE[status]) await notify(issue.reportedBy, issue, NOTICE[status][0], NOTICE[status][1], `${issue.ticketId} is now ${status}.`);
  ok(res, issue, "Status updated");
}

export async function adminStatus(req, res) {
  const { status, note } = v.status.parse(req.body);
  await move(req, res, await getIssue(req.params.id), status, note);
}
export async function staffStatus(req, res) {
  const { status, note } = v.status.parse(req.body);
  if (status !== "In Progress") throw new AppError(403, "Staff can only start work or resolve");
  await move(req, res, await staffIssue(req), status, note);
}

export async function priority(req, res) {
  const data = v.priority.parse(req.body);
  const issue = await getIssue(req.params.id);
  issue.priority = data.priority;
  issue.dueAt = dueDate(data.priority, issue.createdAt);
  record(issue, req.user, `Priority set to ${data.priority}`);
  await issue.save();
  await notify(issue.assignedTo, issue, "priority", "Priority changed", `${issue.ticketId} is now ${data.priority} priority.`);
  ok(res, issue, "Priority updated");
}

export async function assign(req, res) {
  const data = v.assign.parse(req.body);
  const issue = await getIssue(req.params.id);
  if (["Resolved", "Rejected"].includes(issue.status)) throw new AppError(400, "This complaint is closed");
  const department = await Department.findOne({ _id: data.department, isActive: true });
  if (!department) throw new AppError(400, "Choose an active department");
  let staff = null;
  if (data.staff) {
    staff = await User.findOne({ _id: data.staff, role: "staff", isActive: true, department: department._id });
    if (!staff) throw new AppError(400, "That staff member is not active in this department");
  }
  issue.department = department._id;
  issue.assignedTo = staff?._id;
  issue.assignedAt = staff ? new Date() : undefined;
  if (staff) issue.status = "Assigned";
  else if (["Assigned", "In Progress"].includes(issue.status)) issue.status = "Under Review";
  record(issue, req.user, `Assigned to ${department.name}${staff ? ` (${staff.name})` : ""}`);
  await issue.save();
  await notify(issue.reportedBy, issue, "assigned", "Complaint assigned", `${issue.ticketId} was assigned to ${department.name}.`);
  await notify(staff, issue, "assigned", "New task", `${issue.ticketId}: ${issue.title}`);
  ok(res, issue, "Complaint assigned");
}

export async function addNote(req, res) {
  const issue = await staffIssue(req);
  const { message } = v.message.parse(req.body);
  ok(res, await Comment.create({ issue: issue._id, author: req.user._id, message, visibility: "internal" }), "Note added", 201);
}

export async function resolve(req, res) {
  const { description } = v.resolve.parse(req.body);
  const issue = await staffIssue(req);
  if (issue.status !== "In Progress") throw new AppError(400, "Start work before resolving");
  issue.status = "Resolved";
  issue.resolvedAt = new Date();
  issue.resolutionDescription = description;
  issue.resolutionImages = await saveImages(req.files);
  record(issue, req.user, "Marked resolved", description);
  await issue.save();
  await notify(issue.reportedBy, issue, "resolved", "Complaint resolved", `${issue.ticketId} has been resolved.`);
  ok(res, issue, "Complaint resolved");
}

export async function staffList(req, res) {
  const scope = { assignedTo: req.user._id };
  const list = await listIssues(req.query, scope);
  const [assigned, pending, inProgress, completed] = await Promise.all([
    Issue.countDocuments(scope), Issue.countDocuments({ ...scope, status: { $in: ["Assigned", "Reopened"] } }),
    Issue.countDocuments({ ...scope, status: "In Progress" }), Issue.countDocuments({ ...scope, status: "Resolved" }),
  ]);
  ok(res, { ...list, stats: { assigned, pending, inProgress, completed } });
}

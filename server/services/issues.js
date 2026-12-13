import { Issue, Counter, Setting, Support } from "../models/index.js";
import { AppError, assertId, escapeRegex, pageParams } from "../utils/http.js";
import { CATEGORIES, STATUSES, PRIORITIES, CLOSED, SLA_DAYS } from "../utils/constants.js";

export const dueDate = (priority, from = new Date()) => new Date(from.getTime() + SLA_DAYS[priority] * 86400000);

export async function nextTicketId() {
  const year = new Date().getFullYear();
  const c = await Counter.findByIdAndUpdate(`ticket-${year}`, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  return `CF-${year}-${String(c.seq).padStart(5, "0")}`;
}

export const reopenDays = async () => (await Setting.findById("app"))?.reopenDays ?? 7;

export async function getIssue(id) {
  const issue = await Issue.findById(assertId(id));
  if (!issue) throw new AppError(404, "Complaint not found");
  return issue;
}

export function record(issue, user, action, note) {
  issue.statusHistory.push({ status: issue.status, action, note, by: user._id });
}

export async function listIssues(query, scope = {}) {
  const filter = { ...scope };
  if (STATUSES.includes(query.status)) filter.status = query.status;
  if (query.status === "open") filter.status = { $nin: CLOSED };
  if (CATEGORIES.includes(query.category)) filter.category = query.category;
  if (PRIORITIES.includes(query.priority)) filter.priority = query.priority;
  if (query.department) filter.department = assertId(query.department);
  if (query.building) filter["location.building"] = new RegExp(escapeRegex(query.building), "i");
  if (query.overdue === "true") { filter.dueAt = { $lt: new Date() }; filter.status = { $nin: CLOSED }; }
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ ticketId: re }, { title: re }];
  }
  const range = {};
  if (query.from && !isNaN(Date.parse(query.from))) range.$gte = new Date(query.from);
  if (query.to && !isNaN(Date.parse(query.to))) range.$lt = new Date(Date.parse(query.to) + 86400000);
  if (Object.keys(range).length) filter.createdAt = range;

  const { page, limit, skip } = pageParams(query);
  const [items, total] = await Promise.all([
    Issue.find(filter).sort({ createdAt: query.sort === "oldest" ? 1 : -1 }).skip(skip).limit(limit)
      .select("-statusHistory")
      .populate("department", "name").populate("assignedTo", "name").populate("reportedBy", "name studentId"),
    Issue.countDocuments(filter),
  ]);
  return { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}

export const hasSupported = async (issueId, userId) => !!(await Support.exists({ issue: issueId, student: userId }));

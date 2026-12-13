import bcrypt from "bcryptjs";
import { Issue, User, Department, Setting } from "../models/index.js";
import * as v from "../validators/index.js";
import { AppError, ok, assertId, pageParams, escapeRegex } from "../utils/http.js";
import { CLOSED } from "../utils/constants.js";
import { listIssues, reopenDays } from "../services/issues.js";
import { publicUser } from "./auth.js";

const group = (field) => Issue.aggregate([{ $group: { _id: `$${field}`, count: { $sum: 1 } } }, { $sort: { count: -1 } }])
  .then((r) => r.map((x) => ({ name: x._id, count: x.count })));
const overdue = () => ({ status: { $nin: CLOSED }, dueAt: { $lt: new Date() } });

async function departmentStats() {
  const [departments, rows] = await Promise.all([
    Department.find().sort({ name: 1 }).lean(),
    Issue.aggregate([{ $match: { department: { $ne: null } } }, { $group: { _id: "$department",
      resolved: { $sum: { $cond: [{ $eq: ["$status", "Resolved"] }, 1, 0] } },
      pending: { $sum: { $cond: [{ $in: ["$status", CLOSED] }, 0, 1] } } } }]),
  ]);
  return departments.map((d) => {
    const r = rows.find((x) => String(x._id) === String(d._id));
    return { ...d, resolved: r?.resolved || 0, pending: r?.pending || 0 };
  });
}

export const issues = async (req, res) => ok(res, await listIssues(req.query));

export async function dashboard(req, res) {
  const [total, fresh, pending, inProgress, resolved, late] = await Promise.all([
    Issue.countDocuments(), Issue.countDocuments({ status: "Submitted" }),
    Issue.countDocuments({ status: { $in: ["Submitted", "Under Review", "Assigned", "Reopened"] } }),
    Issue.countDocuments({ status: "In Progress" }), Issue.countDocuments({ status: "Resolved" }), Issue.countDocuments(overdue()),
  ]);
  const list = (q) => listIssues({ limit: 5, ...q }).then((r) => r.items);
  const [recent, urgent, overdueList, departments] = await Promise.all([
    list({}), Issue.find({ status: { $nin: CLOSED }, priority: { $in: ["high", "critical"] } }).sort({ dueAt: 1 }).limit(5).populate("department", "name").populate("assignedTo", "name").populate("reportedBy", "name"),
    list({ overdue: "true", sort: "oldest" }), departmentStats(),
  ]);
  ok(res, { stats: { total, new: fresh, pending, inProgress, resolved, overdue: late }, recent, urgent, overdue: overdueList, departments });
}

export async function analytics(req, res) {
  const [categories, statuses, monthly, departments, activity] = await Promise.all([
    group("category"), group("status"),
    Issue.aggregate([{ $group: { _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, count: { $sum: 1 } } }, { $sort: { _id: -1 } }, { $limit: 12 }]),
    departmentStats(),
    Issue.aggregate([{ $unwind: "$statusHistory" }, { $sort: { "statusHistory.at": -1 } }, { $limit: 20 },
      { $lookup: { from: "users", localField: "statusHistory.by", foreignField: "_id", as: "u" } },
      { $project: { ticketId: 1, action: "$statusHistory.action", at: "$statusHistory.at", by: { $first: "$u.name" } } }]),
  ]);
  ok(res, { categories, statuses, monthly: monthly.reverse().map((m) => ({ name: m._id, count: m.count })),
    departments: departments.map((d) => ({ name: d.name, resolved: d.resolved, pending: d.pending })), activity });
}

export async function listDepartments(req, res) {
  if (req.user.role !== "admin") return ok(res, await Department.find({ isActive: true }).select("name").sort({ name: 1 }));
  const [stats, staff] = await Promise.all([departmentStats(), User.find({ role: "staff" }).select("name department isActive").lean()]);
  ok(res, stats.map((d) => ({ ...d, members: staff.filter((s) => String(s.department) === String(d._id)) })));
}

async function setMembers(department, members) {
  if (members) await User.updateMany({ _id: { $in: members }, role: "staff" }, { department: department._id });
}
export async function createDepartment(req, res) {
  const { members, ...data } = v.department.parse(req.body);
  const d = await Department.create(data);
  await setMembers(d, members);
  ok(res, d, "Department created", 201);
}
export async function updateDepartment(req, res) {
  const { members, ...data } = v.department.partial().parse(req.body);
  const d = await Department.findByIdAndUpdate(assertId(req.params.id), data, { returnDocument: "after", runValidators: true });
  if (!d) throw new AppError(404, "Department not found");
  await setMembers(d, members);
  ok(res, d, "Department updated");
}
export async function deactivateDepartment(req, res) {
  // Kept in the database so past complaints still show their department.
  const d = await Department.findByIdAndUpdate(assertId(req.params.id), { isActive: false }, { returnDocument: "after" });
  if (!d) throw new AppError(404, "Department not found");
  ok(res, d, "Department deactivated");
}

export async function users(req, res) {
  const filter = {};
  if (["student", "staff", "admin"].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.search) { const re = new RegExp(escapeRegex(req.query.search), "i"); filter.$or = [{ name: re }, { email: re }]; }
  const { page, limit, skip } = pageParams(req.query);
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("department", "name"), User.countDocuments(filter)]);
  ok(res, { items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}
export async function createStaff(req, res) {
  const data = v.staff.parse(req.body);
  if (!(await Department.exists({ _id: data.department, isActive: true }))) throw new AppError(400, "Choose an active department");
  const user = await User.create({ ...data, role: "staff", password: await bcrypt.hash(data.password, 12) });
  ok(res, await publicUser(user), "Staff account created", 201);
}
export async function updateUser(req, res) {
  const data = v.userUpdate.parse(req.body);
  if (req.params.id === req.user.id) throw new AppError(400, "You cannot change your own account here");
  const user = await User.findByIdAndUpdate(assertId(req.params.id), data, { returnDocument: "after" });
  if (!user) throw new AppError(404, "User not found");
  ok(res, await publicUser(user), "User updated");
}

export const getSettings = async (req, res) => ok(res, { reopenDays: await reopenDays() });
export async function updateSettings(req, res) {
  const data = v.settings.parse(req.body);
  await Setting.findByIdAndUpdate("app", data, { upsert: true });
  ok(res, data, "Settings saved");
}

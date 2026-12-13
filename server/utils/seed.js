// Development demo data. Wipes the target database.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { User, Department, Issue, Comment, Notification, Support, Counter, Setting } from "../models/index.js";
import { dueDate, nextTicketId } from "../services/issues.js";

if (process.env.NODE_ENV === "production") { console.error("Refusing to seed in production"); process.exit(1); }
await mongoose.connect(process.env.MONGO_URI);
for (const M of [User, Department, Issue, Comment, Notification, Support, Counter, Setting]) { await M.deleteMany({}); await M.syncIndexes(); }

const password = await bcrypt.hash("Demo@1234", 12);
const depts = await Department.insertMany(["Electrical Maintenance", "Plumbing", "IT Support", "Housekeeping", "Civil Maintenance", "Security", "General Administration"].map((name) => ({ name })));
const dept = (n) => depts.find((d) => d.name === n)._id;

const admin = await User.create({ name: "Campus Admin", email: "admin@campusfix.test", role: "admin", employeeId: "ADM001", password });
const staff = await User.insertMany([["Ravi Kumar", "ravi", "Electrical Maintenance"], ["Sunita Devi", "sunita", "Plumbing"], ["Imran Ali", "imran", "IT Support"]]
  .map(([name, id, d], i) => ({ name, email: `${id}@campusfix.test`, role: "staff", employeeId: `EMP00${i + 1}`, department: dept(d), password })));
const students = await User.insertMany(["Asha Rao", "Vikram Singh", "Neha Sharma"]
  .map((name, i) => ({ name, email: `student${i + 1}@campusfix.test`, studentId: `STU00${i + 1}`, academicDepartment: "CSE", password })));

const samples = [
  ["Projector not turning on", "Classroom Equipment", "C Block", "204"], ["Wi-Fi keeps disconnecting", "Internet/Wi-Fi", "Library", "Reading Hall"],
  ["Water leaking from ceiling", "Plumbing", "Hostel A", "112"], ["Ceiling fan not working", "Electrical", "C Block", "301"],
  ["Broken desk in classroom", "Furniture", "A Block", "105"], ["Washroom needs cleaning", "Cleanliness", "B Block", "Ground floor"],
  ["Tube light flickering", "Electrical", "B Block", "210"], ["Gate lock is damaged", "Security", "Main Gate", ""],
  ["Hostel door handle broken", "Hostel Maintenance", "Hostel B", "17"], ["Bookshelf is unstable", "Library", "Library", "Stack Room"],
  ["Tap will not close", "Plumbing", "A Block", "Washroom"], ["LAN port not working", "Internet/Wi-Fi", "Lab Block", "Lab 3"],
  ["Switchboard sparking", "Electrical", "Lab Block", "Lab 1"], ["Window glass cracked", "Other", "A Block", "207"],
  ["Smartboard touch not responding", "Classroom Equipment", "B Block", "102"], ["Chairs with loose legs", "Furniture", "Library", "Reading Hall"],
  ["Garbage bin overflowing", "Cleanliness", "Canteen", ""], ["Drain blocked near hostel", "Plumbing", "Hostel A", ""],
  ["CCTV camera hanging loose", "Security", "Parking", ""], ["Water cooler not cooling", "Electrical", "C Block", "Corridor"],
  ["Power outlet dead", "Electrical", "Lab Block", "Lab 2"], ["Projector image is blurry", "Classroom Equipment", "A Block", "301"],
];
const statuses = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Rejected"];
const priorities = ["low", "medium", "high", "critical"];
const route = { Electrical: 0, Plumbing: 1, "Internet/Wi-Fi": 2 };

for (const [i, [title, category, building, room]] of samples.entries()) {
  const status = statuses[i % statuses.length];
  const assigned = ["Assigned", "In Progress", "Resolved"].includes(status);
  const worker = staff[route[category] ?? i % 3];
  const createdAt = new Date(Date.now() - (i * 6 + 1) * 86400000);
  const priority = priorities[i % 4];
  const reporter = students[(i + Math.floor(i / 3)) % 3];
  const issue = await Issue.create({
    ticketId: await nextTicketId(), title, category, description: `${title} at ${building} ${room}. Please look into it.`,
    location: { building, room }, reportedBy: reporter._id, priority, status, createdAt, dueAt: dueDate(priority, createdAt),
    ...(assigned && { department: worker.department, assignedTo: worker._id, assignedAt: createdAt }),
    ...(status === "Resolved" && { resolvedAt: new Date(), resolutionDescription: "Repaired and checked on site." }),
    statusHistory: [{ status: "Submitted", action: "Complaint submitted", by: reporter._id, at: createdAt },
      ...(status !== "Submitted" ? [{ status, action: `Status changed to ${status}`, by: admin._id }] : [])],
  });
  if (i % 3 === 0) await Comment.create({ issue: issue._id, author: admin._id, message: "We have noted this and will update you." });
  await Notification.create({ recipient: reporter._id, issue: issue._id, type: "received", title: "Complaint received", message: `${issue.ticketId} has been submitted.` });
}
console.log("Seeded: 3 students, 1 admin, 3 staff, 7 departments, 22 complaints. Demo password: Demo@1234");
await mongoose.disconnect();

import mongoose from "mongoose";
import { CATEGORIES, STATUSES, PRIORITIES } from "../utils/constants.js";

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ["student", "admin", "staff"], default: "student", index: true },
  studentId: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
  employeeId: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
  academicDepartment: String,
  department: ref("Department"),
  profileImage: String,
  isActive: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0 },
}, { timestamps: true });

const issueSchema = new Schema({
  ticketId: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  additionalInfo: String,
  category: { type: String, enum: CATEGORIES, required: true },
  location: {
    building: { type: String, required: true, trim: true },
    block: String, floor: String, room: String, additionalDetails: String,
  },
  images: [String],
  reportedBy: { ...ref("User"), required: true, index: true },
  department: ref("Department"),
  assignedTo: { ...ref("User"), index: true },
  assignedAt: Date,
  priority: { type: String, enum: PRIORITIES, default: "medium" },
  status: { type: String, enum: STATUSES, default: "Submitted", index: true },
  supportCount: { type: Number, default: 0 },
  statusHistory: [{ _id: false, status: String, action: String, note: String, by: ref("User"), at: { type: Date, default: Date.now } }],
  resolutionDescription: String,
  resolutionImages: [String],
  resolvedAt: Date,
  dueAt: Date,
}, { timestamps: true, optimisticConcurrency: true });
issueSchema.index({ category: 1, status: 1 });
issueSchema.index({ createdAt: -1 });

const departmentSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

const commentSchema = new Schema({
  issue: { ...ref("Issue"), required: true, index: true },
  author: { ...ref("User"), required: true },
  message: { type: String, required: true, trim: true },
  visibility: { type: String, enum: ["public", "internal"], default: "public" },
}, { timestamps: true });

const notificationSchema = new Schema({
  recipient: { ...ref("User"), required: true, index: true },
  title: String, message: String, type: String,
  issue: ref("Issue"),
  isRead: { type: Boolean, default: false },
}, { timestamps: true });

const supportSchema = new Schema({
  issue: { ...ref("Issue"), required: true },
  student: { ...ref("User"), required: true },
}, { timestamps: true });
supportSchema.index({ issue: 1, student: 1 }, { unique: true });

export const User = model("User", userSchema);
export const Issue = model("Issue", issueSchema);
export const Department = model("Department", departmentSchema);
export const Comment = model("Comment", commentSchema);
export const Notification = model("Notification", notificationSchema);
export const Support = model("Support", supportSchema);
export const Counter = model("Counter", new Schema({ _id: String, seq: Number }));
export const Setting = model("Setting", new Schema({ _id: String, reopenDays: { type: Number, default: 7 } }));

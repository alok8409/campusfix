import { z } from "zod";
import { CATEGORIES, STATUSES, PRIORITIES } from "../utils/constants.js";

const text = (label, min, max) => z.string({ error: `${label} is required` }).trim()
  .min(min, `${label} must be at least ${min} characters`).max(max, `${label} is too long`);
const optional = (max = 120) => z.string().trim().max(max).optional();
const password = z.string().min(8, "Password must be at least 8 characters").max(72)
  .regex(/[a-z]/i, "Password needs a letter").regex(/\d/, "Password needs a number");
const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const register = z.object({
  name: text("Name", 2, 80), email: z.email("Enter a valid email").max(120),
  studentId: text("Student ID", 3, 30), academicDepartment: text("Department", 2, 80), password,
});
export const login = z.object({ email: z.email("Enter a valid email"), password: z.string().min(1, "Password is required").max(72), remember: z.boolean().optional() });
export const issue = z.object({
  title: text("Title", 5, 120), description: text("Description", 10, 2000),
  category: z.enum(CATEGORIES, "Choose a category"), additionalInfo: optional(1000),
  building: text("Building", 1, 80), block: optional(), floor: optional(), room: optional(), additionalDetails: optional(300),
});
export const message = z.object({ message: text("Message", 1, 1000) });
export const reason = z.object({ reason: text("Reason", 5, 500) });
export const status = z.object({ status: z.enum(STATUSES), note: optional(500) });
export const priority = z.object({ priority: z.enum(PRIORITIES) });
export const assign = z.object({ department: objectId, staff: objectId.nullable().optional() });
export const resolve = z.object({ description: text("Resolution description", 10, 1000) });
export const department = z.object({ name: text("Name", 2, 80), description: optional(300), isActive: z.boolean().optional(), members: z.array(objectId).optional() });
export const staff = z.object({ name: text("Name", 2, 80), email: z.email("Enter a valid email"), employeeId: text("Employee ID", 3, 30), department: objectId, password });
export const userUpdate = z.object({ isActive: z.boolean().optional(), department: objectId.optional() });
export const profile = z.object({ name: text("Name", 2, 80) });
export const changePassword = z.object({ currentPassword: z.string().min(1).max(72), newPassword: password });
export const settings = z.object({ reopenDays: z.number().int().min(0).max(90) });

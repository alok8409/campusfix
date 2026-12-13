import { z } from "zod";

const need = (label, min = 1) => z.string().trim().min(min, min > 1 ? `${label} must be at least ${min} characters` : `${label} is required`);
const password = z.string().min(8, "At least 8 characters").max(72).regex(/[a-z]/i, "Add a letter").regex(/\d/, "Add a number");

export const loginSchema = z.object({ email: z.email("Enter a valid email"), password: need("Password"), remember: z.boolean() });
export const registerSchema = z.object({
  name: need("Name", 2), email: z.email("Enter a valid email"), studentId: need("Student ID", 3),
  academicDepartment: need("Department", 2), password, confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });
export const issueSchema = z.object({
  title: need("Title", 5), description: need("Description", 10), category: need("Category"), building: need("Building"),
  block: z.string(), floor: z.string(), room: z.string(), additionalDetails: z.string(), additionalInfo: z.string(),
});
export const passwordSchema = z.object({ currentPassword: need("Current password"), newPassword: password });

import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { authenticate, allow } from "../middleware/auth.js";
import { images } from "../middleware/upload.js";
import * as auth from "../controllers/auth.js";
import * as issues from "../controllers/issues.js";
import * as work from "../controllers/work.js";
import * as admin from "../controllers/admin.js";
import * as misc from "../controllers/misc.js";

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 30, skip: () => process.env.NODE_ENV === "test",
  message: { success: false, message: "Too many attempts. Please try again in a few minutes" },
});
const student = allow("student"), isAdmin = allow("admin"), isStaff = allow("staff", "admin");

const r = Router();
r.get("/health", (req, res) => res.json({ success: true, message: "ok", data: {} }));
r.get("/stats", misc.publicStats);
r.post("/auth/register", limiter, auth.register);
r.post("/auth/login", limiter, auth.login);
r.post("/auth/logout", auth.logout);

r.use(authenticate);
r.get("/auth/me", auth.me);
r.get("/users/profile", auth.me);
r.patch("/users/profile", images, auth.updateProfile);
r.patch("/users/change-password", limiter, auth.changePassword);

r.post("/issues/check-duplicates", student, issues.checkDuplicates);
r.post("/issues", student, images, issues.create);
r.get("/issues/my", student, issues.mine);
r.get("/issues/stats", student, issues.stats);
r.get("/issues/:id", issues.detail);
r.patch("/issues/:id/reopen", student, issues.reopen);
r.post("/issues/:id/comments", issues.addComment);
r.post("/issues/:id/support", student, issues.support);
r.delete("/issues/:id/support", student, issues.unsupport);

r.get("/admin/dashboard", isAdmin, admin.dashboard);
r.get("/admin/analytics", isAdmin, admin.analytics);
r.get("/admin/issues", isAdmin, admin.issues);
r.patch("/admin/issues/:id/status", isAdmin, work.adminStatus);
r.patch("/admin/issues/:id/priority", isAdmin, work.priority);
r.patch("/admin/issues/:id/assign", isAdmin, work.assign);
r.post("/admin/issues/:id/notes", isAdmin, work.addNote);
r.get("/admin/users", isAdmin, admin.users);
r.post("/admin/users", isAdmin, admin.createStaff);
r.patch("/admin/users/:id", isAdmin, admin.updateUser);
r.get("/admin/settings", isAdmin, admin.getSettings);
r.patch("/admin/settings", isAdmin, admin.updateSettings);

r.get("/staff/issues", allow("staff"), work.staffList);
r.patch("/staff/issues/:id/status", isStaff, work.staffStatus);
r.post("/staff/issues/:id/notes", isStaff, work.addNote);
r.post("/staff/issues/:id/resolve", isStaff, images, work.resolve);

r.get("/departments", admin.listDepartments);
r.post("/departments", isAdmin, admin.createDepartment);
r.patch("/departments/:id", isAdmin, admin.updateDepartment);
r.delete("/departments/:id", isAdmin, admin.deactivateDepartment);

r.get("/notifications", misc.notifications);
r.patch("/notifications/read-all", misc.readAll);
r.patch("/notifications/:id/read", misc.readOne);
export default r;

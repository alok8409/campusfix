import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useApi } from "../hooks/useApi";
import { http, toForm } from "../services/api";
import { passwordSchema } from "../validations/schemas";
import { formatDate } from "../utils/constants";
import { EmptyState, Field, Loaded, PageHeader, Pagination } from "../components/ui";
import { issuePath } from "../components/NotificationDropdown";

export function Profile() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [photo, setPhoto] = useState(null);
  const form = useForm({ resolver: zodResolver(passwordSchema), defaultValues: { currentPassword: "", newPassword: "" } });
  const { errors, isSubmitting } = form.formState;
  const save = async (e) => {
    e.preventDefault();
    try { setUser(await http.patch("/users/profile", toForm({ name }, photo ? [photo] : []))); toast.success("Profile updated"); }
    catch (err) { toast.error(err.message); }
  };
  const change = form.handleSubmit(async (values) => {
    try { await http.patch("/users/change-password", values); form.reset(); toast.success("Password changed"); }
    catch (e) { toast.error(e.message); }
  });
  const info = [["Email", user.email], [user.role === "student" ? "Student ID" : "Employee ID", user.studentId || user.employeeId],
    ["Department", user.department?.name || user.academicDepartment], ["Role", user.role], ["Joined", formatDate(user.createdAt)]];
  return (
    <>
      <PageHeader title="Profile" />
      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={save} className="card space-y-3">
          {user.profileImage && <img src={user.profileImage} alt="Profile" className="size-20 rounded-full object-cover" />}
          <Field label="Name"><input className="input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Profile photograph"><input type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" onChange={(e) => setPhoto(e.target.files[0])} /></Field>
          <dl className="space-y-1 text-sm">{info.map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className={k === "Role" ? "capitalize" : ""}>{v || "—"}</dd></div>)}</dl>
          <button className="btn">Save</button>
        </form>
        <form onSubmit={change} className="card space-y-3 self-start">
          <h2>Change password</h2>
          <Field label="Current password" error={errors.currentPassword}><input type="password" className="input" {...form.register("currentPassword")} /></Field>
          <Field label="New password" error={errors.newPassword}><input type="password" className="input" {...form.register("newPassword")} /></Field>
          <button className="btn" disabled={isSubmitting}>Change password</button>
        </form>
      </div>
    </>
  );
}

export function Notifications() {
  const [page, setPage] = useState(1);
  const query = useApi("/notifications", { page, limit: 15 }, { poll: 20000 });
  const { user } = useAuth();
  const navigate = useNavigate();
  const run = (p) => p.then(query.reload).catch((e) => toast.error(e.message));
  return (
    <>
      <PageHeader title="Notifications"><button className="btn-light" onClick={() => run(http.patch("/notifications/read-all"))}>Mark all as read</button></PageHeader>
      <Loaded query={query}>{(d) => (
        <div className="card divide-y">
          {!d.items.length && <EmptyState title="No notifications" />}
          {d.items.map((n) => (
            <button key={n._id} className={`block w-full p-3 text-left text-sm ${n.isRead ? "text-slate-500" : "font-medium"}`}
              onClick={() => { run(http.patch(`/notifications/${n._id}/read`)); if (n.issue) navigate(issuePath(user.role, n.issue)); }}>
              {n.title} — {n.message} <span className="text-xs">{formatDate(n.createdAt)}</span>
            </button>
          ))}
          <Pagination page={d.page} pages={d.pages} onChange={setPage} />
        </div>
      )}</Loaded>
    </>
  );
}

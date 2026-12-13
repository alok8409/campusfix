import { useState } from "react";
import { toast } from "sonner";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../context/AuthContext";
import { http } from "../../services/api";
import { ConfirmationDialog, Field, Loaded, Modal, PageHeader, Pagination, Select } from "../../components/ui";

const act = async (promise, message, after) => {
  try { await promise; toast.success(message); after?.(); }
  catch (e) { toast.error(e.message); }
};
const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.target)); };

export function Departments() {
  const query = useApi("/departments");
  const [editing, setEditing] = useState(null);
  const [removing, setRemoving] = useState(null);
  const save = (e) => {
    const data = values(e);
    act(editing._id ? http.patch(`/departments/${editing._id}`, data) : http.post("/departments", data), "Saved", () => { setEditing(null); query.reload(); });
  };
  return (
    <>
      <PageHeader title="Departments" subtitle="Assign staff to a department from the Users page."><button className="btn" onClick={() => setEditing({})}>New department</button></PageHeader>
      <Loaded query={query}>{(list) => (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((d) => (
            <div key={d._id} className="card">
              <h2>{d.name}{!d.isActive && <span className="ml-2 text-xs text-red-600">Inactive</span>}</h2>
              <p className="text-sm text-slate-500">{d.description}</p>
              <p className="mt-2 text-sm">{d.pending} pending · {d.resolved} resolved</p>
              <p className="text-sm">Staff: {d.members.map((m) => m.name).join(", ") || "none"}</p>
              <div className="mt-3 flex gap-2">
                <button className="btn-light" onClick={() => setEditing(d)}>Edit</button>
                {d.isActive ? <button className="btn-light" onClick={() => setRemoving(d)}>Deactivate</button>
                  : <button className="btn-light" onClick={() => act(http.patch(`/departments/${d._id}`, { isActive: true }), "Activated", query.reload)}>Activate</button>}
              </div>
            </div>
          ))}
        </div>
      )}</Loaded>
      {editing && <Modal title={editing._id ? "Edit department" : "New department"} onClose={() => setEditing(null)}>
        <form onSubmit={save} className="space-y-3">
          <Field label="Name"><input name="name" className="input" required minLength={2} defaultValue={editing.name} /></Field>
          <Field label="Description"><input name="description" className="input" defaultValue={editing.description} /></Field>
          <button className="btn">Save</button>
        </form>
      </Modal>}
      {removing && <ConfirmationDialog title="Deactivate department" message={`${removing.name} will no longer receive new complaints.`} onClose={() => setRemoving(null)}
        onConfirm={() => act(http.delete(`/departments/${removing._id}`), "Deactivated", () => { setRemoving(null); query.reload(); })} />}
    </>
  );
}

export function Users() {
  const { user: me } = useAuth();
  const [filters, setFilters] = useState({ page: 1 });
  const [adding, setAdding] = useState(false);
  const query = useApi("/admin/users", filters);
  const settings = useApi("/admin/settings");
  const { data: departments } = useApi("/departments");
  const options = (departments || []).filter((d) => d.isActive).map((d) => ({ value: d._id, label: d.name }));
  const create = (e) => act(http.post("/admin/users", values(e)), "Staff account created", () => { setAdding(false); query.reload(); });
  return (
    <>
      <PageHeader title="Users"><button className="btn" onClick={() => setAdding(true)}>Add staff member</button></PageHeader>
      {settings.data && <form className="card mb-4 flex flex-wrap items-end gap-3" onSubmit={(e) => act(http.patch("/admin/settings", { reopenDays: Number(values(e).reopenDays) }), "Saved")}>
        <Field label="Days a student may reopen a resolved complaint"><input name="reopenDays" type="number" min={0} max={90} className="input" defaultValue={settings.data.reopenDays} /></Field>
        <button className="btn-light">Save</button>
      </form>}
      <div className="card">
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          <input className="input" placeholder="Search name or email" onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })} />
          <Select placeholder="All roles" options={["student", "staff", "admin"]} onChange={(e) => setFilters({ ...filters, role: e.target.value, page: 1 })} />
        </div>
        <Loaded query={query}>{(d) => (
          <>
            <div className="overflow-x-auto"><table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-500 uppercase"><tr><th className="p-2">Name</th><th>Email</th><th>Role</th><th>Department</th><th>Account</th></tr></thead>
              <tbody className="divide-y">{d.items.map((u) => (
                <tr key={u._id}>
                  <td className="p-2">{u.name}</td><td>{u.email}</td><td className="capitalize">{u.role}</td>
                  <td>{u.role === "staff" ? <Select placeholder="None" options={options} value={u.department?._id || ""}
                    onChange={(e) => e.target.value && act(http.patch(`/admin/users/${u._id}`, { department: e.target.value }), "Department updated", query.reload)} />
                    : u.academicDepartment || "—"}</td>
                  <td className="p-2">{u._id !== me._id && <button className="btn-light" onClick={() => act(http.patch(`/admin/users/${u._id}`, { isActive: !u.isActive }), "Updated", query.reload)}>{u.isActive ? "Deactivate" : "Activate"}</button>}</td>
                </tr>
              ))}</tbody>
            </table></div>
            <Pagination {...d} onChange={(page) => setFilters({ ...filters, page })} />
          </>
        )}</Loaded>
      </div>
      {adding && <Modal title="Add staff member" onClose={() => setAdding(false)}>
        <form onSubmit={create} className="space-y-3">
          <Field label="Name"><input name="name" className="input" required /></Field>
          <Field label="Email"><input name="email" type="email" className="input" required /></Field>
          <Field label="Employee ID"><input name="employeeId" className="input" required /></Field>
          <Field label="Department"><Select name="department" required placeholder="Choose" options={options} /></Field>
          <Field label="Temporary password"><input name="password" type="password" className="input" required minLength={8} /></Field>
          <button className="btn">Create</button>
        </form>
      </Modal>}
    </>
  );
}

import { useState } from "react";
import { useApi } from "../hooks/useApi";
import { http, toForm } from "../services/api";
import { PRIORITIES } from "../utils/constants";
import { Field, ImageUploader, Select } from "./ui";

const NEXT = { Submitted: ["Under Review", "Rejected"], "Under Review": ["Rejected"], Assigned: ["In Progress", "Under Review", "Rejected"],
  "In Progress": ["Rejected"], Reopened: ["Under Review", "In Progress", "Rejected"], Resolved: [], Rejected: ["Under Review"] };

export function AdminActions({ issue, run }) {
  const { data: departments = [] } = useApi("/departments");
  const [department, setDepartment] = useState(issue.department?._id || "");
  const [staff, setStaff] = useState(issue.assignedTo?._id || "");
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const url = `/admin/issues/${issue._id}`;
  const list = departments || [];
  const members = list.find((d) => d._id === department)?.members?.filter((m) => m.isActive) || [];
  const closed = ["Resolved", "Rejected"].includes(issue.status);

  return (
    <div className="card space-y-4">
      <h2>Manage</h2>
      <Field label="Priority"><Select options={PRIORITIES} value={issue.priority} onChange={(e) => run(http.patch(`${url}/priority`, { priority: e.target.value }), "Priority updated")} /></Field>
      {!closed && <div className="space-y-2">
        <Field label="Department"><Select placeholder="Choose" options={list.filter((d) => d.isActive).map((d) => ({ value: d._id, label: d.name }))} value={department}
          onChange={(e) => { setDepartment(e.target.value); setStaff(""); }} /></Field>
        <Field label="Maintenance staff"><Select placeholder="No one yet" options={members.map((m) => ({ value: m._id, label: m.name }))} value={staff} onChange={(e) => setStaff(e.target.value)} /></Field>
        <button className="btn w-full" disabled={!department} onClick={() => run(http.patch(`${url}/assign`, { department, staff: staff || null }), "Assigned")}>Save assignment</button>
      </div>}
      {NEXT[issue.status].length > 0 && <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run(http.patch(`${url}/status`, { status, note }), "Status updated"); }}>
        <Field label="Change status"><Select required placeholder="Choose" options={NEXT[issue.status]} value={status} onChange={(e) => setStatus(e.target.value)} /></Field>
        <input className="input" placeholder={status === "Rejected" ? "Reason (required)" : "Note (optional)"} required={status === "Rejected"} minLength={status === "Rejected" ? 5 : 0} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Status note" />
        <button className="btn-light w-full">Update status</button>
      </form>}
    </div>
  );
}

export function StaffActions({ issue, run }) {
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const url = `/staff/issues/${issue._id}`;
  const resolve = async (e) => {
    e.preventDefault();
    setBusy(true);
    await run(http.post(`${url}/resolve`, toForm({ description }, files)), "Marked as resolved");
    setBusy(false);
  };
  if (["Assigned", "Reopened"].includes(issue.status))
    return <div className="card"><button className="btn w-full" onClick={() => run(http.patch(`${url}/status`, { status: "In Progress" }), "Work started")}>Start Work</button></div>;
  if (issue.status !== "In Progress") return null;
  return (
    <form onSubmit={resolve} className="card space-y-3">
      <h2>Resolve</h2>
      <textarea className="input" required minLength={10} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What did you fix?" aria-label="Resolution description" />
      <ImageUploader files={files} onChange={setFiles} />
      <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Mark as Resolved"}</button>
    </form>
  );
}

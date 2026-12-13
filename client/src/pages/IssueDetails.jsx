import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "sonner";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { http } from "../services/api";
import { formatDate, formatPlace } from "../utils/constants";
import { ConfirmationDialog, Gallery, Loaded, PageHeader, PriorityBadge, StatusBadge } from "../components/ui";
import { AdminActions, StaffActions } from "../components/actions";

// Built from the recorded status history, not a fixed list of steps.
const Timeline = ({ history, staffView }) => (
  <ol className="border-l-2 border-indigo-200 pl-4">
    {history.map((h, i) => (
      <li key={i} className="relative mb-4 text-sm last:mb-0">
        <span className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-indigo-600" />
        <StatusBadge status={h.status} /><p className="mt-1">{h.action}</p>
        {staffView && h.note && <p className="text-slate-500">{h.note}</p>}
        <p className="text-xs text-slate-500">{new Date(h.at).toLocaleString("en-IN")}{staffView && h.by && ` · ${h.by.name}`}</p>
      </li>
    ))}
  </ol>
);

function Comments({ issue, role, run }) {
  const [text, setText] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    const url = role === "staff" ? `/staff/issues/${issue._id}/notes` : `/issues/${issue._id}/comments`;
    if (await run(http.post(url, { message: text }), role === "staff" ? "Work note added" : "Comment added")) setText("");
  };
  const note = async () => { if (await run(http.post(`/admin/issues/${issue._id}/notes`, { message: text }), "Internal note added")) setText(""); };
  return (
    <div className="card">
      <h2 className="mb-3">{role === "staff" ? "Comments and work notes" : "Comments"}</h2>
      {!issue.comments.length && <p className="mb-3 text-sm text-slate-500">No comments yet.</p>}
      {issue.comments.map((c) => (
        <div key={c._id} className={`mb-2 rounded-lg p-3 text-sm ${c.visibility === "internal" ? "bg-amber-50" : "bg-slate-100"}`}>
          <b>{c.author?.name}</b> <span className="text-xs text-slate-500 capitalize">{c.author?.role} · {formatDate(c.createdAt)}{c.visibility === "internal" && " · internal"}</span>
          <p className="whitespace-pre-wrap">{c.message}</p>
        </div>
      ))}
      <form onSubmit={submit} className="mt-3 space-y-2">
        <textarea className="input" required maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" aria-label="Message" />
        <div className="flex gap-2">
          <button className="btn">{role === "staff" ? "Add work note" : role === "admin" ? "Send public reply" : "Add comment"}</button>
          {role === "admin" && <button type="button" className="btn-light" disabled={!text.trim()} onClick={note}>Add internal note</button>}
        </div>
      </form>
    </div>
  );
}

export default function IssueDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const query = useApi(`/issues/${id}`);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState(false);

  async function run(promise, success) {
    try { await promise; toast.success(success); await query.reload(); return true; }
    catch (e) { toast.error(e.message); if (e.status === 409) query.reload(); return false; }
  }
  return (
    <Loaded query={query}>{(issue) => (
      <>
        <PageHeader title={issue.title} subtitle={`${issue.ticketId} · ${issue.category} · ${formatDate(issue.createdAt)}`}><StatusBadge status={issue.status} /></PageHeader>
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <div className="card space-y-4">
              <p className="text-sm whitespace-pre-wrap">{issue.description}</p>
              {issue.additionalInfo && <p className="text-sm text-slate-500">{issue.additionalInfo}</p>}
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-slate-500">Location</dt><dd>{formatPlace(issue.location)} {issue.location.additionalDetails}</dd></div>
                <div><dt className="text-slate-500">Supporters</dt><dd>{issue.supportCount}</dd></div>
                {!issue.limited && <>
                  <div><dt className="text-slate-500">Priority</dt><dd><PriorityBadge priority={issue.priority} /></dd></div>
                  <div><dt className="text-slate-500">Department</dt><dd>{issue.department?.name || "Not assigned"}</dd></div>
                  <div><dt className="text-slate-500">Staff member</dt><dd>{issue.assignedTo?.name || "Not assigned"}</dd></div>
                  {user.role !== "student" && <div><dt className="text-slate-500">Reported by</dt><dd>{issue.reportedBy?.name} ({issue.reportedBy?.studentId})</dd></div>}
                </>}
              </dl>
              <Gallery title="Photographs" images={issue.images} />
              {issue.resolutionDescription && <div className="rounded-lg bg-emerald-50 p-3 text-sm"><b>Resolution:</b> {issue.resolutionDescription}</div>}
              <Gallery title="Resolution photographs" images={issue.resolutionImages} />
            </div>
            {issue.limited ? (
              <div className="card">
                <p className="mb-3 text-sm text-slate-600">This complaint was reported by another student.</p>
                {issue.supported ? <button className="btn-light" onClick={() => run(http.delete(`/issues/${id}/support`), "Support removed")}>Remove my support</button>
                  : !["Resolved", "Rejected"].includes(issue.status) && <button className="btn" onClick={() => run(http.post(`/issues/${id}/support`), "Support added")}>Support this issue</button>}
              </div>
            ) : <Comments issue={issue} role={user.role} run={run} />}
          </div>
          {!issue.limited && (
            <div className="space-y-4">
              {user.role === "admin" && <AdminActions key={issue.updatedAt} issue={issue} run={run} />}
              {user.role === "staff" && <StaffActions issue={issue} run={run} />}
              {issue.canReopen && (
                <form className="card space-y-2" onSubmit={(e) => { e.preventDefault(); setConfirm(true); }}>
                  <h2>Not fixed?</h2>
                  <textarea className="input" required minLength={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for reopening" aria-label="Reason" />
                  <button className="btn-light">Reopen complaint</button>
                </form>
              )}
              <div className="card"><h2 className="mb-3">Progress</h2><Timeline history={issue.statusHistory} staffView={user.role !== "student"} /></div>
            </div>
          )}
        </div>
        {confirm && <ConfirmationDialog title="Reopen complaint" message="Send this complaint back to the maintenance team?" onClose={() => setConfirm(false)}
          onConfirm={() => { setConfirm(false); run(http.patch(`/issues/${id}/reopen`, { reason }), "Complaint reopened"); }} />}
      </>
    )}</Loaded>
  );
}

import { Link } from "react-router-dom";
import { Search, Users } from "lucide-react";
import { CATEGORIES, STATUSES, PRIORITIES, formatDate, formatPlace } from "../utils/constants";
import { EmptyState, PriorityBadge, Select, StatusBadge } from "./ui";

export function FilterPanel({ filters, onChange, admin, departments = [] }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value, page: 1 });
  return (
    <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <div className="relative"><Search className="absolute top-2.5 left-3 size-4 text-slate-400" />
        <input className="input pl-9" placeholder="Search ticket ID or title" value={filters.search || ""} onChange={set("search")} /></div>
      <Select placeholder="All statuses" options={STATUSES} value={filters.status || ""} onChange={set("status")} />
      <Select placeholder="All categories" options={CATEGORIES} value={filters.category || ""} onChange={set("category")} />
      <Select options={[{ value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" }]} value={filters.sort || "newest"} onChange={set("sort")} />
      {admin && <>
        <Select placeholder="All priorities" options={PRIORITIES} value={filters.priority || ""} onChange={set("priority")} />
        <Select placeholder="All departments" options={departments.map((d) => ({ value: d._id, label: d.name }))} value={filters.department || ""} onChange={set("department")} />
        <input className="input" placeholder="Building" value={filters.building || ""} onChange={set("building")} />
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 lg:col-span-1 [&>input]:min-w-0 [&>input]:px-1">
          <input type="date" aria-label="From date" className="input" value={filters.from || ""} onChange={set("from")} />
          <input type="date" aria-label="To date" className="input" value={filters.to || ""} onChange={set("to")} />
        </div>
      </>}
    </div>
  );
}

export function IssueTable({ items, base, admin }) {
  if (!items.length) return <EmptyState title="No complaints found" />;
  const heads = ["Ticket ID", ...(admin ? ["Student"] : []), "Issue", "Category", "Location", ...(admin ? ["Department", "Staff"] : []), "Priority", "Status", "Date", ""];
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b text-xs text-slate-500 uppercase"><tr>{heads.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((i) => (
            <tr key={i._id} className="hover:bg-slate-50">
              <td className="px-3 py-3 font-mono text-xs whitespace-nowrap">{i.ticketId}</td>
              {admin && <td className="px-3">{i.reportedBy?.name}</td>}
              <td className="min-w-48 px-3">{i.title}{i.supportCount > 0 && <span className="ml-2 inline-flex items-center gap-1 text-xs text-slate-500"><Users className="size-3" />{i.supportCount}</span>}</td>
              <td className="px-3">{i.category}</td><td className="px-3">{formatPlace(i.location)}</td>
              {admin && <><td className="px-3">{i.department?.name || "—"}</td><td className="px-3">{i.assignedTo?.name || "—"}</td></>}
              <td className="px-3"><PriorityBadge priority={i.priority} /></td><td className="px-3"><StatusBadge status={i.status} /></td>
              <td className="px-3 whitespace-nowrap">{formatDate(i.createdAt)}</td>
              <td className="px-3"><Link className="link whitespace-nowrap" to={`${base}/${i._id}`}>View details</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const IssueCard = ({ issue, children }) => (
  <div className="rounded-lg border border-slate-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-mono text-xs">{issue.ticketId}</span><StatusBadge status={issue.status} /></div>
    <p className="mt-1 font-medium">{issue.title}</p>
    <p className="text-sm text-slate-500">{formatPlace(issue.location)} · {issue.supportCount} supporter(s)</p>
    <div className="mt-3 flex flex-wrap gap-2">{children}</div>
  </div>
);

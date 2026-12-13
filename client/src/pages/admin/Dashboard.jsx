import { useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Inbox, Wrench } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useApi } from "../../hooks/useApi";
import { EmptyState, Loaded, PageHeader, Pagination, StatCard } from "../../components/ui";
import { FilterPanel, IssueTable } from "../../components/issues";

const COLORS = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#64748b", "#14b8a6", "#f97316", "#84cc16"];
const Section = ({ title, children }) => <div className="card mb-4"><h2 className="mb-3">{title}</h2>{children}</div>;
const Chart = ({ title, data, children }) => (
  <Section title={title}>{data.length ? <ResponsiveContainer width="100%" height={280}>{children}</ResponsiveContainer> : <EmptyState title="No data yet" />}</Section>
);

export default function AdminDashboard() {
  const query = useApi("/admin/dashboard", undefined, { poll: 30000 });
  return (
    <>
      <PageHeader title="Campus overview" />
      <Loaded query={query}>{({ stats, recent, urgent, overdue, departments }) => (
        <>
          <div className="mb-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[["Total complaints", stats.total, ClipboardList], ["New", stats.new, Inbox], ["Pending", stats.pending, Clock], ["In progress", stats.inProgress, Wrench],
              ["Resolved", stats.resolved, CheckCircle2], ["Overdue", stats.overdue, AlertTriangle]].map(([l, v, I]) => <StatCard key={l} label={l} value={v} icon={I} />)}
          </div>
          <Section title="Recent complaints"><IssueTable items={recent} base="/admin/issues" admin /></Section>
          <Section title="Priority complaints"><IssueTable items={urgent} base="/admin/issues" admin /></Section>
          <Section title="Overdue complaints"><IssueTable items={overdue} base="/admin/issues" admin /></Section>
          <Section title="Department workload">
            <ul className="divide-y text-sm">{departments.map((d) => <li key={d._id} className="flex justify-between py-2"><span>{d.name}</span><span>{d.pending} pending · {d.resolved} resolved</span></li>)}</ul>
          </Section>
        </>
      )}</Loaded>
    </>
  );
}

export function AdminIssues() {
  const [filters, setFilters] = useState({ page: 1 });
  const query = useApi("/admin/issues", filters);
  const { data: departments } = useApi("/departments");
  return (
    <>
      <PageHeader title="All complaints" subtitle={query.data && `${query.data.total} matching`} />
      <div className="card">
        <FilterPanel admin departments={departments || []} filters={filters} onChange={setFilters} />
        <Loaded query={query}>{(d) => <><IssueTable items={d.items} base="/admin/issues" admin /><Pagination {...d} onChange={(page) => setFilters({ ...filters, page })} /></>}</Loaded>
      </div>
    </>
  );
}

export function Analytics() {
  const query = useApi("/admin/analytics");
  return (
    <>
      <PageHeader title="Analytics" subtitle="Calculated from the complaints in the database." />
      <Loaded query={query}>{(d) => (
        <>
          <div className="grid gap-x-4 lg:grid-cols-2">
            <Chart title="Complaints by category" data={d.categories}>
              <BarChart data={d.categories} layout="vertical" margin={{ left: 40 }}><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} fontSize={12} /><Tooltip /><Bar dataKey="count" fill="#4f46e5" isAnimationActive={false} /></BarChart>
            </Chart>
            <Chart title="Complaints by status" data={d.statuses}>
              <PieChart><Pie isAnimationActive={false} data={d.statuses} dataKey="count" nameKey="name" outerRadius={90}>{d.statuses.map((s, i) => <Cell key={s.name} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip /><Legend /></PieChart>
            </Chart>
            <Chart title="Monthly trend" data={d.monthly}>
              <LineChart data={d.monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} /><Tooltip /><Line isAnimationActive={false} dataKey="count" stroke="#4f46e5" strokeWidth={2} /></LineChart>
            </Chart>
            <Chart title="Department performance" data={d.departments}>
              <BarChart data={d.departments}><XAxis dataKey="name" fontSize={10} interval={0} angle={-25} textAnchor="end" height={80} /><YAxis allowDecimals={false} /><Tooltip /><Legend verticalAlign="top" /><Bar dataKey="resolved" fill="#10b981" /><Bar dataKey="pending" fill="#f59e0b" /></BarChart>
            </Chart>
          </div>
          <Section title="Recent activity">
            <ul className="divide-y text-sm">{d.activity.map((a, i) => <li key={i} className="flex flex-wrap justify-between gap-2 py-2"><span><b className="font-mono text-xs">{a.ticketId}</b> {a.action} — {a.by}</span><span className="text-slate-500">{new Date(a.at).toLocaleString("en-IN")}</span></li>)}</ul>
          </Section>
        </>
      )}</Loaded>
    </>
  );
}

import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Clock, ClipboardList, PlusCircle, Wrench } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { useAuth } from "../../context/AuthContext";
import { Loaded, PageHeader, Pagination, StatCard } from "../../components/ui";
import { FilterPanel, IssueTable } from "../../components/issues";

export function MyIssueList() {
  const [filters, setFilters] = useState({ page: 1 });
  const query = useApi("/issues/my", filters);
  return (
    <div className="card">
      <FilterPanel filters={filters} onChange={setFilters} />
      <Loaded query={query}>{(d) => <><IssueTable items={d.items} base="/student/issues" /><Pagination {...d} onChange={(page) => setFilters({ ...filters, page })} /></>}</Loaded>
    </div>
  );
}
const ReportButton = () => <Link className="btn" to="/student/report"><PlusCircle className="size-4" />Report New Issue</Link>;

export default function StudentDashboard() {
  const { user } = useAuth();
  const stats = useApi("/issues/stats");
  return (
    <>
      <PageHeader title={`Welcome, ${user.name}`} subtitle="Here is the status of your complaints."><ReportButton /></PageHeader>
      <Loaded query={stats}>{(s) => (
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total reported" value={s.total} icon={ClipboardList} /><StatCard label="Pending" value={s.pending} icon={Clock} />
          <StatCard label="In progress" value={s.inProgress} icon={Wrench} /><StatCard label="Resolved" value={s.resolved} icon={CheckCircle2} />
        </div>
      )}</Loaded>
      <h2 className="mb-3">Recent complaints</h2><MyIssueList />
    </>
  );
}
export const MyIssues = () => <><PageHeader title="My complaints"><ReportButton /></PageHeader><MyIssueList /></>;

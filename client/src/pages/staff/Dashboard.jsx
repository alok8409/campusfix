import { useState } from "react";
import { CheckCircle2, ClipboardList, Clock, Wrench } from "lucide-react";
import { useApi } from "../../hooks/useApi";
import { Loaded, PageHeader, Pagination, StatCard } from "../../components/ui";
import { FilterPanel, IssueTable } from "../../components/issues";

export default function StaffDashboard() {
  const [filters, setFilters] = useState({ page: 1 });
  const query = useApi("/staff/issues", filters, { poll: 30000 });
  return (
    <>
      <PageHeader title="My tasks" subtitle="Complaints assigned to you, including completed work." />
      {query.data && <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Assigned" value={query.data.stats.assigned} icon={ClipboardList} /><StatCard label="Pending" value={query.data.stats.pending} icon={Clock} />
        <StatCard label="In progress" value={query.data.stats.inProgress} icon={Wrench} /><StatCard label="Completed" value={query.data.stats.completed} icon={CheckCircle2} />
      </div>}
      <div className="card">
        <FilterPanel filters={filters} onChange={setFilters} />
        <Loaded query={query}>{(d) => <><IssueTable items={d.items} base="/staff/issues" /><Pagination {...d} onChange={(page) => setFilters({ ...filters, page })} /></>}</Loaded>
      </div>
    </>
  );
}

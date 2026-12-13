import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { BarChart3, Building2, ClipboardList, LayoutDashboard, LogOut, Menu, PlusCircle, UserRound, Users, Wrench } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import NotificationDropdown from "../components/NotificationDropdown";
import { Skeleton } from "../components/ui";

const NAV = {
  student: [["/student/dashboard", "Dashboard", LayoutDashboard], ["/student/report", "Report issue", PlusCircle], ["/student/issues", "My complaints", ClipboardList]],
  admin: [["/admin/dashboard", "Dashboard", LayoutDashboard], ["/admin/issues", "Complaints", ClipboardList], ["/admin/analytics", "Analytics", BarChart3],
    ["/admin/departments", "Departments", Building2], ["/admin/users", "Users", Users]],
  staff: [["/staff/dashboard", "My tasks", Wrench]],
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  if (user === undefined) return <div className="p-8"><Skeleton /></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  return (
    <div className="min-h-screen lg:flex">
      <aside className={`${open ? "block" : "hidden"} border-r border-slate-200 bg-white p-4 lg:block lg:w-60 lg:shrink-0`}>
        <Link to="/" className="mb-6 flex items-center gap-2 text-lg font-bold text-slate-900"><Wrench className="size-5 text-indigo-600" />CampusFix</Link>
        <nav className="space-y-1">
          {[...NAV[user.role], ["/profile", "Profile", UserRound]].map(([to, label, Icon]) => (
            <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${isActive ? "bg-indigo-50 font-medium text-indigo-700" : "hover:bg-slate-100"}`}>
              <Icon className="size-4" />{label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2">
          <button className="p-2 lg:invisible" onClick={() => setOpen(!open)} aria-label="Menu"><Menu className="size-5" /></button>
          <div className="flex items-center gap-3">
            <NotificationDropdown />
            <Link to="/profile" className="text-right text-sm leading-tight"><b>{user.name}</b><br /><span className="text-slate-500 capitalize">{user.role}</span></Link>
            <button onClick={logout} aria-label="Log out" className="p-2"><LogOut className="size-5" /></button>
          </div>
        </header>
        <main className="mx-auto max-w-7xl p-4 lg:p-8"><Outlet /></main>
      </div>
    </div>
  );
}

import { lazy, Suspense } from "react";
import { Link, Navigate, Outlet, Route, Routes } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import { useAuth } from "./context/AuthContext";
import Landing from "./pages/public/Landing";
import { Login, Register } from "./pages/public/Auth";
import StudentDashboard, { MyIssues } from "./pages/student/Dashboard";
import Report from "./pages/student/Report";
import StaffDashboard from "./pages/staff/Dashboard";
import IssueDetails from "./pages/IssueDetails";
import { Departments, Users } from "./pages/admin/Manage";
import { Notifications, Profile } from "./pages/Account";
import { HOME } from "./utils/constants";
import { Skeleton } from "./components/ui";

// Charts are heavy, so the admin dashboard pages load on demand.
const admin = (name) => lazy(() => import("./pages/admin/Dashboard").then((m) => ({ default: m[name] })));
const AdminDashboard = admin("default"), AdminIssues = admin("AdminIssues"), Analytics = admin("Analytics");

// UI routing only. The server enforces every permission.
function Only({ role }) {
  const { user } = useAuth();
  return user.role === role ? <Suspense fallback={<Skeleton />}><Outlet /></Suspense> : <Navigate to={HOME[user.role]} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<DashboardLayout />}>
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/student" element={<Only role="student" />}>
          <Route path="dashboard" element={<StudentDashboard />} />
          <Route path="report" element={<Report />} />
          <Route path="issues" element={<MyIssues />} />
          <Route path="issues/:id" element={<IssueDetails />} />
        </Route>
        <Route path="/admin" element={<Only role="admin" />}>
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="issues" element={<AdminIssues />} />
          <Route path="issues/:id" element={<IssueDetails />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="departments" element={<Departments />} />
          <Route path="users" element={<Users />} />
        </Route>
        <Route path="/staff" element={<Only role="staff" />}>
          <Route path="dashboard" element={<StaffDashboard />} />
          <Route path="issues/:id" element={<IssueDetails />} />
        </Route>
      </Route>
      <Route path="*" element={<div className="p-10 text-center"><h1>Page not found</h1><Link className="link" to="/">Go home</Link></div>} />
    </Routes>
  );
}

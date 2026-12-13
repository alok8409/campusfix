export const CATEGORIES = ["Electrical", "Plumbing", "Internet/Wi-Fi", "Classroom Equipment", "Furniture", "Cleanliness", "Security", "Hostel Maintenance", "Library", "Other"];
export const STATUSES = ["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Reopened", "Rejected"];
export const PRIORITIES = ["low", "medium", "high", "critical"];
export const HOME = { student: "/student/dashboard", admin: "/admin/dashboard", staff: "/staff/dashboard" };
export const formatDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");
export const formatPlace = (l = {}) => [l.building, l.block, l.floor, l.room].filter(Boolean).join(", ");

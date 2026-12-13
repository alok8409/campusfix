import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { toast } from "sonner";
import { useApi } from "../hooks/useApi";
import { useAuth } from "../context/AuthContext";
import { http } from "../services/api";
import { EmptyState } from "./ui";

export const issuePath = (role, id) => `/${role}/issues/${id}`;

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const { data, reload } = useApi("/notifications", { limit: 6 }, { poll: 20000 });
  const { user } = useAuth();
  const navigate = useNavigate();
  const act = (p) => p.then(reload).catch((e) => toast.error(e.message));

  const openItem = (n) => {
    act(http.patch(`/notifications/${n._id}/read`));
    setOpen(false);
    if (n.issue) navigate(issuePath(user.role, n.issue));
  };
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} aria-label={`Notifications, ${data?.unread || 0} unread`} className="relative p-2">
        <Bell className="size-5" />
        {data?.unread > 0 && <span className="absolute top-0 right-0 rounded-full bg-red-600 px-1.5 text-[10px] text-white">{data.unread}</span>}
      </button>
      {open && (
        <div className="card absolute right-0 z-30 w-80 !p-2">
          {data?.items.length ? data.items.map((n) => (
            <button key={n._id} onClick={() => openItem(n)} className={`block w-full rounded-lg p-2 text-left text-sm hover:bg-slate-100 ${n.isRead ? "text-slate-500" : "bg-indigo-50"}`}>
              <b>{n.title}</b><br />{n.message}
            </button>
          )) : <EmptyState title="No notifications" />}
          <div className="mt-2 flex justify-between px-2 text-sm">
            <button className="link" onClick={() => act(http.patch("/notifications/read-all"))}>Mark all read</button>
            <Link className="link" to="/notifications" onClick={() => setOpen(false)}>View all</Link>
          </div>
        </div>
      )}
    </div>
  );
}

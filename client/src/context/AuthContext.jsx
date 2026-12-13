import { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { http } from "../services/api";

const Auth = createContext(null);
export const useAuth = () => useContext(Auth);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined while checking the session

  useEffect(() => {
    http.get("/auth/me").then(setUser).catch(() => setUser(null));
    const expired = () => { setUser(null); toast.error("Please log in again"); };
    window.addEventListener("session-expired", expired);
    return () => window.removeEventListener("session-expired", expired);
  }, []);

  const logout = async () => {
    try { await http.post("/auth/logout"); setUser(null); }
    catch (e) { toast.error(e.message); }
  };
  return <Auth.Provider value={{ user, setUser, logout }}>{children}</Auth.Provider>;
}

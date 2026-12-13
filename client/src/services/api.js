import axios from "axios";

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", withCredentials: true, timeout: 20000 });

http.interceptors.response.use(
  (res) => res.data.data,
  (err) => {
    const status = err.response?.status;
    if (status === 401 && !err.config.url.startsWith("/auth/")) window.dispatchEvent(new Event("session-expired"));
    const message = err.response?.data?.message || "Cannot reach the server. Check your connection";
    return Promise.reject(Object.assign(new Error(message), { status }));
  },
);

export function toForm(values, files = []) {
  const form = new FormData();
  Object.entries(values).forEach(([k, v]) => v !== undefined && form.append(k, v));
  files.forEach((f) => form.append("images", f));
  return form;
}

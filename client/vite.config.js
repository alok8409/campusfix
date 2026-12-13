import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";

// The dev server forwards /api to Express, so the session cookie stays same-origin.
export default defineConfig({
  plugins: [react(), tailwind()],
  server: { port: 5173, strictPort: true, proxy: { "/api": process.env.API_PROXY || "http://localhost:5000" } },
});

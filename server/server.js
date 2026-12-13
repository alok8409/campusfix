import mongoose from "mongoose";
import app from "./app.js";
import { config } from "./config/index.js";

try {
  config.jwtSecret; // fail early if missing
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`API running on http://localhost:${port}`));
} catch (err) {
  console.error("Startup failed:", err.message);
  process.exit(1);
}

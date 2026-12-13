import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { config } from "./config/index.js";
import routes from "./routes/index.js";
import { UPLOAD_DIR } from "./services/storage.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Cookie auth: reject state-changing requests coming from other sites.
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) && origin && origin !== config.clientUrl)
    return res.status(403).json({ success: false, message: "Request origin not allowed" });
  req.body ??= {};
  next();
});

app.use("/api/uploads", express.static(UPLOAD_DIR));
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);
export default app;

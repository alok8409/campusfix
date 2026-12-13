import multer from "multer";
import { AppError } from "../utils/http.js";

const TYPES = ["image/jpeg", "image/png", "image/webp"];
export const images = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 3, fields: 20 },
  fileFilter: (req, file, cb) =>
    TYPES.includes(file.mimetype) ? cb(null, true) : cb(new AppError(400, "Only JPG, PNG and WEBP images are allowed")),
}).array("images", 3);

export function notFound(req, res) {
  res.status(404).json({ success: false, message: "Route not found" });
}

export function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message;
  if (err.name === "ZodError") { status = 400; message = err.issues.map((i) => i.message).join(". "); }
  else if (err.name === "MulterError") {
    status = 400;
    message = err.code === "LIMIT_FILE_SIZE" ? "Each image must be 5 MB or smaller" : "You can upload at most 3 images";
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0];
    message = { email: "That email is already registered", studentId: "That student ID is already registered", employeeId: "That employee ID is already in use", name: "That name already exists" }[field] || "That record already exists";
  } else if (err.name === "VersionError") { status = 409; message = "Someone else updated this complaint. Refresh and try again"; }
  else if (err.name === "ValidationError" || err.name === "CastError") { status = 400; message = "Invalid input"; }
  if (status >= 500) { console.error(err); message = "Something went wrong. Please try again"; }
  res.status(status).json({ success: false, message });
}

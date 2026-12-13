export const config = {
  get jwtSecret() {
    const s = process.env.JWT_SECRET;
    if (!s || (process.env.NODE_ENV === "production" && s.length < 32))
      throw new Error("JWT_SECRET is missing or too short (32+ characters in production)");
    return s;
  },
  get clientUrl() { return process.env.CLIENT_URL || "http://localhost:5173"; },
  get isProd() { return process.env.NODE_ENV === "production"; },
};

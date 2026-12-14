import { beforeAll, afterAll, describe, it, expect } from "vitest";
import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { rm } from "node:fs/promises";
import app from "../app.js";
import { matchScore } from "../services/duplicates.js";
import { User, Department, Issue } from "../models/index.js";
import { UPLOAD_DIR } from "../services/storage.js";

// Uses a throwaway database that is dropped afterwards.
const URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/campusfix_test";
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
delete process.env.CLOUDINARY_URL;

const admin = request.agent(app), staff = request.agent(app), one = request.agent(app), two = request.agent(app);
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const body = { title: "Projector not working", description: "The projector does not turn on at all", category: "Classroom Equipment", building: "C Block", room: "204" };
const reg = (n) => ({ name: `Student ${n}`, email: `s${n}@uni.test`, studentId: `ID00${n}`, academicDepartment: "CSE", password: "Passw0rd1" });
let dept, worker, issueId;

beforeAll(async () => {
  if (!new URL(URI).pathname.includes("test")) throw new Error("Refusing to run: the test database name must contain \"test\"");
  await mongoose.connect(URI);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const password = await bcrypt.hash("Passw0rd1", 4);
  dept = await Department.create({ name: "IT Support" });
  await User.create({ name: "Admin", email: "a@uni.test", role: "admin", password });
  worker = await User.create({ name: "Worker", email: "w@uni.test", role: "staff", department: dept._id, password });
  await admin.post("/api/auth/login").send({ email: "a@uni.test", password: "Passw0rd1" }).expect(200);
  await staff.post("/api/auth/login").send({ email: "w@uni.test", password: "Passw0rd1" }).expect(200);
});
afterAll(async () => {
  const issue = await Issue.findById(issueId);
  for (const url of issue?.images || []) await rm(`${UPLOAD_DIR}/${url.split("/").pop()}`, { force: true });
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe("CampusFix workflows", () => {
  it("treats block and building abbreviations as equivalent", () => {
    const issue = {
      title: "Projector not working",
      description: "The projector does not turn on",
      location: { building: "C Block", room: "204" },
    };

    expect(matchScore({
      ...issue,
      location: { building: "C Blk", room: "204" },
    }, issue)).toBeGreaterThanOrEqual(0.32);

    expect(matchScore({
      ...issue,
      location: { building: "Bldg C", room: "204" },
    }, {
      ...issue,
      location: { building: "Building C", room: "204" },
    })).toBeGreaterThanOrEqual(0.32);
  });

  it("registers students, ignores a requested admin role, rejects duplicates", async () => {
    const res = await one.post("/api/auth/register").send({ ...reg(1), role: "admin" }).expect(201);
    expect(res.body.data.role).toBe("student");
    expect(res.body.data.password).toBeUndefined();
    await two.post("/api/auth/register").send(reg(2)).expect(201);
    await request(app).post("/api/auth/register").send({ ...reg(3), email: "s1@uni.test" }).expect(409);
    await request(app).post("/api/auth/register").send({ ...reg(3), studentId: "ID001" }).expect(409);
  });
  it("handles invalid login and missing session", async () => {
    await request(app).post("/api/auth/login").send({ email: "s1@uni.test", password: "wrong" }).expect(401);
    await request(app).get("/api/issues/my").expect(401);
  });
  it("revokes the old cookie after logout", async () => {
    const logoutAgent = request.agent(app);
    const registered = await logoutAgent.post("/api/auth/register").send(reg(4)).expect(201);
    const setCookie = registered.headers["set-cookie"];
    const oldCookie = setCookie[0].split(";")[0];
    await logoutAgent.post("/api/auth/logout").expect(200);
    await request(app).get("/api/auth/me").set("Cookie", oldCookie).expect(401);
  });
  it("submits an issue with a photo and rejects a fake image", async () => {
    await one.post("/api/issues").field(body).attach("images", Buffer.from("not an image"), { filename: "x.png", contentType: "image/png" }).expect(400);
    await one.post("/api/issues").field(body).attach("images", Buffer.alloc(5 * 1024 * 1024 + 1), { filename: "big.png", contentType: "image/png" }).expect(400);
    const res = await one.post("/api/issues").field(body).attach("images", PNG, "p.png").expect(201);
    issueId = res.body.data._id;
    expect(res.body.data.ticketId).toMatch(/^CF-\d{4}-00001$/);
    expect(res.body.data.images).toHaveLength(1);
    await one.get(`/api/issues/${issueId}`).expect(200);
  });
  it("detects duplicates and allows one support per student", async () => {
    const res = await two.post("/api/issues/check-duplicates").send({ ...body, title: "Projector is not working" }).expect(200);
    expect(res.body.data[0]._id).toBe(issueId);
    const other = await two.post("/api/issues/check-duplicates").send({ ...body, room: "305" }).expect(200);
    expect(other.body.data).toHaveLength(0);
    await one.post(`/api/issues/${issueId}/support`).expect(400);
    await two.post(`/api/issues/${issueId}/support`).expect(201);
    await two.post(`/api/issues/${issueId}/support`).expect(409);
  });
  it("protects other students' data and admin routes", async () => {
    const res = await two.get(`/api/issues/${issueId}`).expect(200);
    expect(res.body.data.limited).toBe(true);
    expect(res.body.data.reportedBy).toBeUndefined();
    expect(res.body.data.comments).toBeUndefined();
    await two.post(`/api/issues/${issueId}/comments`).send({ message: "hi" }).expect(403);
    await one.get("/api/admin/issues").expect(403);
    await staff.get(`/api/issues/${issueId}`).expect(403);
    await one.get("/api/issues/bad-id").expect(400);
  });
  it("lets admin view, filter and assign", async () => {
    const list = await admin.get("/api/admin/issues?search=projector&status=Submitted&limit=1").expect(200);
    expect(list.body.data.total).toBe(1);
    await admin.patch(`/api/admin/issues/${issueId}/status`).send({ status: "Under Review" }).expect(200);
    await admin.patch(`/api/admin/issues/${issueId}/assign`).send({ department: dept.id, staff: worker.id }).expect(200);
    await admin.patch(`/api/admin/issues/${issueId}/status`).send({ status: "Resolved" }).expect(400);
    await admin.post(`/api/admin/issues/${issueId}/notes`).send({ message: "secret note" }).expect(201);
  });
  it("lets assigned staff work and resolve", async () => {
    expect((await staff.get("/api/staff/issues").expect(200)).body.data.total).toBe(1);
    await staff.patch(`/api/staff/issues/${issueId}/status`).send({ status: "In Progress" }).expect(200);
    await staff.post(`/api/staff/issues/${issueId}/resolve`).send({}).expect(400);
    await staff.post(`/api/staff/issues/${issueId}/resolve`).send({ description: "Replaced the power cable" }).expect(200);
  });
  it("hides internal notes, notifies, and allows reopening", async () => {
    const res = await one.get(`/api/issues/${issueId}`).expect(200);
    expect(JSON.stringify(res.body)).not.toContain("secret note");
    expect(res.body.data.canReopen).toBe(true);
    const n = await one.get("/api/notifications?limit=50").expect(200);
    expect(n.body.data.items.map((x) => x.type)).toEqual(expect.arrayContaining(["received", "reviewed", "assigned", "started", "resolved"]));
    await one.patch("/api/notifications/read-all").expect(200);
    await one.patch(`/api/issues/${issueId}/reopen`).send({ reason: "It failed again today" }).expect(200);
  });
  it("reports analytics that match the database", async () => {
    const res = await admin.get("/api/admin/dashboard").expect(200);
    expect(res.body.data.stats.total).toBe(await Issue.countDocuments());
    const a = await admin.get("/api/admin/analytics").expect(200);
    expect(a.body.data.statuses).toEqual([{ name: "Reopened", count: 1 }]);
  });
});

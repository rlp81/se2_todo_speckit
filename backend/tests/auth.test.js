/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { closeTestDatabase, registerUser, syncTestDatabase } from "./helpers.js";

describe("Feature 1 — User Authentication & Session Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe("US-1.1 — Register an account", () => {
    it("User registers with valid information", async () => {
      const { response } = await registerUser();

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        username: "jdoe",
        email: "jdoe@example.com",
        fName: "Jane",
        lName: "Doe",
        role: "worker",
      });
      expect(response.body.userId).toEqual(expect.any(Number));
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.password).toBeUndefined();

      const stored = await db.user.unscoped().findByPk(response.body.userId);
      expect(stored.password).not.toBe("password123");
      expect(await bcrypt.compare("password123", stored.password)).toBe(true);

      const session = await db.session.findOne({ where: { userId: stored.id } });
      expect(session.token).toBe(response.body.token);
    });

    it("User submits registration with missing email", async () => {
      const response = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "   ",
        username: "jdoe",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is required." });
      expect(await db.user.count()).toBe(0);
    });

    it("User submits registration with password too short", async () => {
      const response = await request(app).post("/todo/register").send({
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        password: "short",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
      expect(await db.user.count()).toBe(0);
    });

    it("User registers with a duplicate username", async () => {
      await registerUser();
      const response = await request(app).post("/todo/register").send({
        fName: "Other",
        lName: "Person",
        email: "other@example.com",
        username: "jdoe",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });
    });

    it("User registers with a duplicate email", async () => {
      await registerUser();
      const response = await request(app).post("/todo/register").send({
        fName: "Other",
        lName: "Person",
        email: "jdoe@example.com",
        username: "other",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });
    });
  });

  describe("US-1.2 — Sign in", () => {
    it("User signs in with valid credentials", async () => {
      await registerUser();
      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "password123",
      });

      expect(response.status).toBe(200);
      expect(response.body.userId).toEqual(expect.any(Number));
      expect(response.body.username).toBe("jdoe");
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.role).toBe("worker");
      expect(response.body.password).toBeUndefined();

      const sessions = await db.session.findAll({ where: { userId: response.body.userId } });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].token).toBe(response.body.token);
    });

    it("User signs in with invalid password", async () => {
      await registerUser();
      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "wrong-password",
      });

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ message: "Invalid username or password." });
    });

    it("User signs in with missing username", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "  ",
        password: "password123",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is required." });
    });

    it("User signs in with missing password", async () => {
      const response = await request(app).post("/todo/login").send({
        username: "jdoe",
        password: "",
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password is required." });
    });
  });

  describe("US-1.4 — Sign out", () => {
    it("User signs out", async () => {
      const { response: registered } = await registerUser();
      const logout = await request(app)
        .post("/todo/logout")
        .set("Authorization", `Bearer ${registered.body.token}`);

      expect(logout.status).toBe(200);

      const session = await db.session.findOne({
        where: { token: registered.body.token },
      });
      expect(session).toBeNull();

      const again = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${registered.body.token}`);
      expect(again.status).toBe(401);
    });
  });
});

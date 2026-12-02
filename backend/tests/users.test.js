/**
 * Feature 4 — User Profile Management
 * Spec: features/feature-4-user-profile-management.md
 */
import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { closeTestDatabase, registerUser, syncTestDatabase } from "./helpers.js";

describe("Feature 4 — User Profile Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  const profileBody = {
    fName: "Janet",
    lName: "Doe",
    email: "janet@example.com",
    username: "janet",
  };

  describe("US-4.2 — Edit profile", () => {
    it("User saves profile changes", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send(profileBody);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.body.userId,
        ...profileBody,
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User fetches their own profile", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .get(`/todo/users/${user.body.userId}`)
        .set("Authorization", `Bearer ${user.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.body.userId,
        fName: "Jane",
        lName: "Doe",
        email: "jdoe@example.com",
        username: "jdoe",
        role: "worker",
      });
      expect(response.body.password).toBeUndefined();
    });

    it("User attempts to fetch another user's profile", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });

      const response = await request(app)
        .get(`/todo/users/${userB.body.userId}`)
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.body.userId} not found.` });
    });

    it("User attempts to update another user's profile", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });

      const response = await request(app)
        .put(`/todo/users/${userB.body.userId}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ ...profileBody, fName: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `User with id=${userB.body.userId} not found.` });

      const stored = await db.user.findByPk(userB.body.userId);
      expect(stored.fName).toBe("Bob");
    });

    it("Unauthenticated profile API request", async () => {
      const response = await request(app).get("/todo/users/1");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });

    it("Profile update rejects a password that is too short", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ password: "short" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Password must be at least 8 characters." });
    });

    it("Profile update rejects missing required fields", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .put(`/todo/users/${user.body.userId}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ lName: "Doe", email: "jdoe@example.com", username: "jdoe" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "First name is required." });

      const stored = await db.user.findByPk(user.body.userId);
      expect(stored.fName).toBe("Jane");
    });

    it("Profile update rejects a duplicate username", async () => {
      const { response: userA } = await registerUser();
      await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });

      const response = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ ...profileBody, username: "userb" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Username is already taken." });

      const bob = await db.user.findOne({ where: { username: "userb" } });
      expect(bob.fName).toBe("Bob");
    });

    it("Profile update rejects a duplicate email", async () => {
      const { response: userA } = await registerUser();
      await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "b@example.com",
        username: "userb",
      });

      const response = await request(app)
        .put(`/todo/users/${userA.body.userId}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ ...profileBody, email: "b@example.com" });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Email is already registered." });

      const bob = await db.user.findOne({ where: { email: "b@example.com" } });
      expect(bob.email).toBe("b@example.com");
    });

    it("Unauthenticated profile update API request", async () => {
      const response = await request(app).put("/todo/users/1").send(profileBody);

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });

  it("keeps the existing password when a new one is omitted", async () => {
    const { response: user } = await registerUser();
    await request(app)
      .put(`/todo/users/${user.body.userId}`)
      .set("Authorization", `Bearer ${user.body.token}`)
      .send(profileBody);

    const stored = await db.user.unscoped().findByPk(user.body.userId);
    expect(await bcrypt.compare("password123", stored.password)).toBe(true);
  });
});

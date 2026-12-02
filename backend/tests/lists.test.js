/**
 * Feature 2 — Todo List Management
 * Spec: features/feature-2-todo-list-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { closeTestDatabase, registerUser, syncTestDatabase } from "./helpers.js";

describe("Feature 2 — Todo List Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe("US-2.1 — Create todo lists", () => {
    it("User creates a new list", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "Groceries" });

      expect(response.status).toBe(201);
      expect(response.body.id).toEqual(expect.any(Number));
      expect(response.body.name).toBe("Groceries");
      expect(response.body.userId).toBe(user.body.userId);
    });

    it("User creates a list with an empty name", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "List name is required." });
      expect(await db.list.count()).toBe(0);
    });

    it("User creates a list with a name that is too long", async () => {
      const { response: user } = await registerUser();
      const response = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "a".repeat(101) });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        message: "List name must be 100 characters or fewer.",
      });
    });
  });

  describe("US-2.2 — View my lists", () => {
    it("Dashboard loads with existing lists", async () => {
      const { response: user } = await registerUser();
      await db.list.create({ name: "Work", userId: user.body.userId });
      await db.list.create({ name: "Personal", userId: user.body.userId });

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Personal", "Work"]);
    });

    it("User cannot see another user's lists", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      await db.list.create({ name: "Secret Project", userId: userB.body.userId });
      await db.list.create({ name: "Groceries", userId: userA.body.userId });

      const response = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body.map((list) => list.name)).toEqual(["Groceries"]);
      expect(response.body.every((list) => list.userId === userA.body.userId)).toBe(true);
    });
  });

  describe("US-2.4 — Rename and delete lists", () => {
    it("User renames a list", async () => {
      const { response: user } = await registerUser();
      const created = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "Groceries" });

      const response = await request(app)
        .put(`/todo/lists/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "Shopping" });

      expect(response.status).toBe(200);
      expect(response.body.name).toBe("Shopping");
    });

    it("User deletes a list", async () => {
      const { response: user } = await registerUser();
      const created = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ name: "Groceries" });

      const response = await request(app)
        .delete(`/todo/lists/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`);

      expect(response.status).toBe(200);
      expect(await db.list.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-2.5 — Private lists only", () => {
    it("User attempts to rename another user's list", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });

      const response = await request(app)
        .put(`/todo/lists/${secret.id}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ name: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      await secret.reload();
      expect(secret.name).toBe("Secret");
    });

    it("User attempts to delete another user's list", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });

      const response = await request(app)
        .delete(`/todo/lists/${secret.id}`)
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      expect(await db.list.findByPk(secret.id)).not.toBeNull();
    });

    it("Client cannot assign a list to another user on create", async () => {
      const { response: userA } = await registerUser();
      const response = await request(app)
        .post("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ name: "Groceries", userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(userA.body.userId);
      expect(response.body.userId).not.toBe(999);
    });

    it("Unauthenticated API request to lists", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });
});

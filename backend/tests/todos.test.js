/**
 * Feature 3 — Todo List Item Management
 * Spec: features/feature-3-todo-list-item-management.md
 */
import request from "supertest";
import app from "../server.js";
import db from "../app/models/index.js";
import { closeTestDatabase, registerUser, syncTestDatabase } from "./helpers.js";

describe("Feature 3 — Todo List Item Management", () => {
  beforeEach(async () => {
    await syncTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function ownedList(token, name = "Groceries") {
    const response = await request(app)
      .post("/todo/lists")
      .set("Authorization", `Bearer ${token}`)
      .send({ name });
    return response.body;
  }

  describe("US-3.1 — Add tasks to a list", () => {
    it("User adds a todo to a list via dialog", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      expect(response.status).toBe(201);
      expect(response.body.completed).toBe(false);
      expect(response.body.userId).toBe(user.body.userId);
      expect(response.body.listId).toBe(list.id);
      expect(response.body.title).toBe("Buy milk");
    });

    it("User adds a todo with an empty title", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "   " });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: "Todo title is required." });
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-3.2 — View tasks in a list", () => {
    it("User only sees their own todos when opening items", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const listA = await db.list.create({ name: "Work", userId: userA.body.userId });
      const listB = await db.list.create({ name: "Work", userId: userB.body.userId });
      await db.todo.create({
        title: "Done",
        listId: listA.id,
        userId: userA.body.userId,
        completed: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      });
      await db.todo.create({
        title: "Second",
        listId: listA.id,
        userId: userA.body.userId,
        completed: false,
        createdAt: new Date("2026-01-03T00:00:00.000Z"),
      });
      await db.todo.create({
        title: "First",
        listId: listA.id,
        userId: userA.body.userId,
        completed: false,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      });
      await db.todo.create({
        title: "Their task",
        listId: listB.id,
        userId: userB.body.userId,
        completed: false,
      });

      const response = await request(app)
        .get(`/todo/lists/${listA.id}/todos`)
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(200);
      expect(response.body.map((todo) => todo.title)).toEqual(["First", "Second", "Done"]);
    });
  });

  describe("US-3.3 — Complete tasks", () => {
    it("User marks a todo as complete", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
    });

    it("User marks a completed todo as incomplete", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ completed: false });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(false);
    });
  });

  describe("US-3.4 — Edit and remove tasks", () => {
    it("User edits a todo title", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy oat milk" });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe("Buy oat milk");
    });

    it("User deletes a todo", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      const response = await request(app)
        .delete(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`);

      expect(response.status).toBe(200);
      expect(await db.todo.findByPk(created.body.id)).toBeNull();
    });
  });

  describe("US-3.5 — Private items only", () => {
    it("User cannot read todos in another user's list", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });
      await db.todo.create({
        title: "Hidden task",
        listId: secret.id,
        userId: userB.body.userId,
        completed: false,
      });

      const response = await request(app)
        .get(`/todo/lists/${secret.id}/todos`)
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      expect(JSON.stringify(response.body)).not.toContain("Hidden task");
    });

    it("User attempts to add a todo to another user's list", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });

      const response = await request(app)
        .post(`/todo/lists/${secret.id}/todos`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ title: "Intruder task" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `List with id=${secret.id} not found.` });
      expect(await db.todo.count({ where: { listId: secret.id } })).toBe(0);
    });

    it("User attempts to rename another user's todo", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });
      const todo = await db.todo.create({
        title: "Hidden task",
        listId: secret.id,
        userId: userB.body.userId,
        completed: false,
      });

      const response = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ title: "Hijacked" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      await todo.reload();
      expect(todo.title).toBe("Hidden task");
    });

    it("User attempts to delete another user's todo", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });
      const todo = await db.todo.create({
        title: "Hidden task",
        listId: secret.id,
        userId: userB.body.userId,
        completed: false,
      });

      const response = await request(app)
        .delete(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      expect(await db.todo.findByPk(todo.id)).not.toBeNull();
    });

    it("Client cannot assign a todo to another user on create", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk", userId: 999 });

      expect(response.status).toBe(201);
      expect(response.body.userId).toBe(user.body.userId);
    });

    it("Unauthenticated API request for todos", async () => {
      const response = await request(app).get("/todo/lists/1/todos");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-3.6 — Lists carry their items", () => {
    it("Deleting a list removes its todos", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });
      await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy eggs" });

      const response = await request(app)
        .delete(`/todo/lists/${list.id}`)
        .set("Authorization", `Bearer ${user.body.token}`);

      expect(response.status).toBe(200);
      expect(await db.todo.count({ where: { listId: list.id } })).toBe(0);

      const again = await request(app)
        .get(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`);
      expect(again.status).toBe(404);
    });
  });

  describe("US-5.1 — Set a due date when creating a todo", () => {
    it("User adds a todo with a due date", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk", dueDate: "2026-07-15" });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBe("2026-07-15");
    });

    it("User adds a todo without a due date", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      expect(response.status).toBe(201);
      expect(response.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on create", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const response = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Task", dueDate: "not-a-date" });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Due date must be a valid date in YYYY-MM-DD format.");
      expect(await db.todo.count()).toBe(0);
    });
  });

  describe("US-5.3 — Edit or clear a due date", () => {
    it("User sets a due date when editing a todo", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ dueDate: "2026-07-20" });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBe("2026-07-20");
    });

    it("User clears a due date when editing a todo", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk", dueDate: "2026-07-20" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ dueDate: null });

      expect(response.status).toBe(200);
      expect(response.body.dueDate).toBeNull();
    });

    it("API rejects an invalid due date on update", async () => {
      const { response: user } = await registerUser();
      const list = await ownedList(user.body.token);
      const created = await request(app)
        .post(`/todo/lists/${list.id}/todos`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ title: "Buy milk", dueDate: "2026-07-20" });

      const response = await request(app)
        .put(`/todo/todos/${created.body.id}`)
        .set("Authorization", `Bearer ${user.body.token}`)
        .send({ dueDate: "2026-99-99" });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe("Due date must be a valid date in YYYY-MM-DD format.");

      const stored = await db.todo.findByPk(created.body.id);
      expect(String(stored.dueDate).slice(0, 10)).toBe("2026-07-20");
    });

    it("User cannot set due date on another user's todo", async () => {
      const { response: userA } = await registerUser();
      const { response: userB } = await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });
      const secret = await db.list.create({ name: "Secret", userId: userB.body.userId });
      const todo = await db.todo.create({
        title: "Hidden task",
        listId: secret.id,
        userId: userB.body.userId,
        completed: false,
        dueDate: null,
      });

      const response = await request(app)
        .put(`/todo/todos/${todo.id}`)
        .set("Authorization", `Bearer ${userA.body.token}`)
        .send({ dueDate: "2026-07-15" });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ message: `Todo with id=${todo.id} not found.` });
      await todo.reload();
      expect(todo.dueDate).toBeNull();
    });
  });
});

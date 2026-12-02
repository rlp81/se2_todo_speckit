/**
 * Feature 1 — User Authentication & Session Management
 * Spec: features/feature-1-user-auth.md
 */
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

  describe("US-1.3 — Stay signed in across page loads", () => {
    it("API request includes session token", async () => {
      const { response } = await registerUser();
      const protectedResponse = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${response.body.token}`);

      expect(protectedResponse.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(protectedResponse.request.header.Authorization).toBe(
        `Bearer ${response.body.token}`
      );
    });

    it("Protected API request succeeds with a valid session", async () => {
      const { response: userA } = await registerUser();
      await registerUser({
        fName: "Bob",
        lName: "Smith",
        email: "bob@example.com",
        username: "bob",
      });

      const lists = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${userA.body.token}`);

      expect(lists.status).toBe(200);
      expect(Array.isArray(lists.body)).toBe(true);
      for (const list of lists.body) {
        expect(list.userId).toBe(userA.body.userId);
      }
    });

    it("Expired or invalid session token", async () => {
      const { response } = await registerUser();
      await db.session.update(
        { expirationDate: new Date(Date.now() - 60 * 1000) },
        { where: { token: response.body.token } }
      );

      const expired = await request(app)
        .get("/todo/lists")
        .set("Authorization", `Bearer ${response.body.token}`);

      expect(expired.status).toBe(401);
      expect(expired.body.message).toMatch(/Unauthorized/i);

      const invalid = await request(app)
        .get("/todo/lists")
        .set("Authorization", "Bearer not-a-real-token");

      expect(invalid.status).toBe(401);
      expect(invalid.body.message).toMatch(/Unauthorized/i);
    });
  });

  describe("US-1.5 — Block unauthenticated access", () => {
    it("Unauthenticated user accesses a protected route", async () => {
      const response = await request(app).get("/todo/lists");

      expect(response.status).toBe(401);
      expect(response.body.message).toMatch(/Unauthorized/i);
    });
  });
});

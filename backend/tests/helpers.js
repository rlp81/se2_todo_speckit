import bcrypt from "bcryptjs";
import request from "supertest";
import db from "../app/models/index.js";
import app from "../server.js";

/** Sync schema for tests. */
export const syncTestDatabase = async () => {
  await db.sequelize.sync({ force: true });
};

export const closeTestDatabase = async () => {
  await db.sequelize.close();
};

export async function registerUser(overrides = {}) {
  const payload = {
    fName: "Jane",
    lName: "Doe",
    email: "jdoe@example.com",
    username: "jdoe",
    password: "password123",
    ...overrides,
  };

  const response = await request(app).post("/todo/register").send(payload);
  return { payload, response };
}

export async function createUserDirect(overrides = {}) {
  const password = overrides.password || "password123";
  const user = await db.user.create({
    fName: overrides.fName || "Jane",
    lName: overrides.lName || "Doe",
    email: overrides.email || "jdoe@example.com",
    username: overrides.username || "jdoe",
    password: await bcrypt.hash(password, 10),
    role: overrides.role || "worker",
  });

  return { user, password };
}

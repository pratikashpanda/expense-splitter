import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { userRepository } from "../users/users.repository.js";

vi.mock("../users/users.repository.js", () => ({
  userRepository: {
    create: vi.fn(),
    findByEmail: vi.fn(),
    findByEmailPublic: vi.fn(),
    findById: vi.fn(),
  },
}));

const repo = vi.mocked(userRepository);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /auth/register", () => {
  it("returns 400 and never hits the repository on invalid input", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ name: "", email: "bad", password: "1" });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("returns 201 with the created user", async () => {
    repo.create.mockResolvedValue(7);

    const res = await request(app)
      .post("/auth/register")
      .send({ name: "Asha", email: "ASHA@test.com", password: "password123" });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 7, name: "Asha", email: "asha@test.com" });
  });
});

describe("auth flow", () => {
  it("logs in, then reaches /users/me with the issued token", async () => {
    const user = { id: 7, name: "Asha", email: "asha@test.com" };
    repo.findByEmail.mockResolvedValue({
      ...user,
      passwordHash: await argon2.hash("password123"),
    });
    repo.findById.mockResolvedValue(user);

    const login = await request(app)
      .post("/auth/login")
      .send({ email: "asha@test.com", password: "password123" });
    expect(login.status).toBe(200);

    const me = await request(app)
      .get("/users/me")
      .set("Authorization", `Bearer ${login.body.accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body).toEqual(user);
  });

  it("returns 401 on /users/me without a token", async () => {
    const res = await request(app).get("/users/me");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("MISSING_TOKEN");
  });
});

import argon2 from "argon2";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { createRefreshToken } from "../../lib/refreshToken.js";
import { userRepository } from "../users/users.repository.js";
import { sessionsRepository } from "./sessions.repository.js";

vi.mock("../users/users.repository.js", () => ({
  userRepository: {
    create: vi.fn(),
    findByEmail: vi.fn(),
    findByEmailPublic: vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock("./sessions.repository.js", () => ({
  SESSION_DAYS: 30,
  sessionsRepository: { create: vi.fn(), rotate: vi.fn(), remove: vi.fn() },
}));

const repo = vi.mocked(userRepository);
const sessions = vi.mocked(sessionsRepository);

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
    expect(login.body).toEqual({ accessToken: expect.any(String) });
    expect(login.headers["set-cookie"]![0]).toMatch(/^refreshToken=.*HttpOnly/);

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

describe("refresh and logout", () => {
  const { token, sessionId } = createRefreshToken();
  const cookie = `refreshToken=${token}`;

  it("returns 401 without a cookie", async () => {
    const res = await request(app).post("/auth/refresh");

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("INVALID_REFRESH_TOKEN");
    expect(sessions.rotate).not.toHaveBeenCalled();
  });

  it("returns a new access token and replaces the cookie", async () => {
    sessions.rotate.mockResolvedValue({ userId: 7, rotated: true });

    const res = await request(app).post("/auth/refresh").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ accessToken: expect.any(String) });
    const setCookie = res.headers["set-cookie"]![0]!;
    expect(setCookie).toContain(sessionId);
    expect(setCookie).not.toContain(token);
  });

  it("leaves the cookie alone during the grace period", async () => {
    sessions.rotate.mockResolvedValue({ userId: 7, rotated: false });

    const res = await request(app).post("/auth/refresh").set("Cookie", cookie);

    expect(res.status).toBe(200);
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("logs out by removing the session", async () => {
    const res = await request(app).post("/auth/logout").set("Cookie", cookie);

    expect(res.status).toBe(204);
    expect(sessions.remove).toHaveBeenCalledWith(sessionId);
  });
});

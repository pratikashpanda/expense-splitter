import argon2 from "argon2";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, UnauthorizedError } from "../../errors.js";
import { userRepository } from "../users/users.repository.js";
import { authService } from "./auth.service.js";

vi.mock("../users/users.repository.js", () => ({
  userRepository: { create: vi.fn(), findByEmail: vi.fn() },
}));

vi.mock("./sessions.repository.js", () => ({
  sessionsRepository: { create: vi.fn(), rotate: vi.fn(), remove: vi.fn() },
}));

const repo = vi.mocked(userRepository);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("authService.register", () => {
  const input = {
    name: "Asha",
    email: "asha@test.com",
    password: "password123",
  };

  it("stores a hash, never the plaintext password", async () => {
    repo.create.mockResolvedValue(1);

    const user = await authService.register(input);

    expect(user).toEqual({ id: 1, name: "Asha", email: "asha@test.com" });
    const saved = repo.create.mock.calls[0]![0];
    expect(saved.passwordHash).not.toBe(input.password);
    expect(saved.passwordHash.startsWith("$argon2id$")).toBe(true);
  });

  it("maps an Oracle unique violation to ConflictError", async () => {
    repo.create.mockRejectedValue({ errorNum: 1 });

    await expect(authService.register(input)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });
});

describe("authService.login", () => {
  it("returns an access token for valid credentials", async () => {
    repo.findByEmail.mockResolvedValue({
      id: 1,
      name: "Asha",
      email: "asha@test.com",
      passwordHash: await argon2.hash("password123"),
    });

    const result = await authService.login({
      email: "asha@test.com",
      password: "password123",
    });

    expect(result.accessToken).toBeTypeOf("string");
  });

  it("rejects a wrong password", async () => {
    repo.findByEmail.mockResolvedValue({
      id: 1,
      name: "Asha",
      email: "asha@test.com",
      passwordHash: await argon2.hash("password123"),
    });

    await expect(
      authService.login({ email: "asha@test.com", password: "wrong-password" }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it("rejects an unknown email", async () => {
    repo.findByEmail.mockResolvedValue(null);

    await expect(
      authService.login({ email: "nobody@test.com", password: "password123" }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

import argon2 from "argon2";
import type { User } from "../users/users.types.js";
import type { LoginInput, RegisterInput } from "./auth.schemas.js";
import { userRepository } from "../users/users.repository.js";
import { isUniqueViolation } from "../../db.js";
import { ConflictError, UnauthorizedError } from "../../errors.js";
import { signAccessToken } from "../../lib/jwt.js";
import { createRefreshToken, parseRefreshToken } from "../../lib/refreshToken.js";
import { sessionsRepository } from "./sessions.repository.js";

const invalidRefreshToken = () =>
  new UnauthorizedError("INVALID_REFRESH_TOKEN", "Please log in again");

export const authService = {
  async register({ name, email, password }: RegisterInput): Promise<User> {
    const passwordHash = await argon2.hash(password);
    try {
      const id = await userRepository.create({
        name,
        email,
        passwordHash,
      });
      return { id, name, email };
    } catch (err) {
      if (isUniqueViolation(err)) {
        throw new ConflictError("EMAIL_TAKEN", "Email already registered");
      }
      throw err;
    }
  },

  async login({
    email,
    password,
  }: LoginInput): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await userRepository.findByEmail(email);
    const validUser =
      user && (await argon2.verify(user.passwordHash, password));
    if (!user || !validUser) {
      throw new UnauthorizedError(
        "INVALID_CREDENTIALS",
        "Invalid email or password",
      );
    }
    const refresh = createRefreshToken();
    await sessionsRepository.create(refresh.sessionId, user.id, refresh.hash);
    return {
      accessToken: signAccessToken(user.id),
      refreshToken: refresh.token,
    };
  },

  async refresh(
    token: unknown,
  ): Promise<{ accessToken: string; refreshToken?: string }> {
    const presented = parseRefreshToken(token);
    if (!presented) throw invalidRefreshToken();

    const next = createRefreshToken(presented.sessionId);
    const session = await sessionsRepository.rotate(
      presented.sessionId,
      presented.hash,
      next.hash,
    );
    if (!session) throw invalidRefreshToken();

    const accessToken = signAccessToken(session.userId);
    return session.rotated
      ? { accessToken, refreshToken: next.token }
      : { accessToken };
  },

  async logout(token: unknown): Promise<void> {
    const presented = parseRefreshToken(token);
    if (presented) await sessionsRepository.remove(presented.sessionId);
  },
};

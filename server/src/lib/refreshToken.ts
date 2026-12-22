import { createHash, randomBytes, randomUUID } from "node:crypto";

// Token format: "<session id>.<secret>"
const TOKEN_PATTERN = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/;

const hash = (secret: string): string =>
  createHash("sha256").update(secret).digest("hex");

export const createRefreshToken = (sessionId: string = randomUUID()) => {
  const secret = randomBytes(32).toString("base64url");
  return { sessionId, token: `${sessionId}.${secret}`, hash: hash(secret) };
};

export const parseRefreshToken = (
  token: unknown,
): { sessionId: string; hash: string } | null => {
  if (typeof token !== "string") return null;
  const match = TOKEN_PATTERN.exec(token);
  if (!match) return null;
  return { sessionId: match[1]!, hash: hash(match[2]!) };
};

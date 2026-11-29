import { describe, expect, it } from "vitest";
import { registerSchema } from "./auth.schemas.js";

describe("registerSchema", () => {
  it("trims the name and lowercases the email", () => {
    const result = registerSchema.parse({
      name: "Asha",
      email: " ASHA@Test.com ",
      password: "password123",
    });
    expect(result).toEqual({
      name: "Asha",
      email: "asha@test.com",
      password: "password123",
    });
  });
  it("rejects a short password", () => {
    const result = registerSchema.safeParse({
      name: "Asha",
      email: "asha@test.com",
      password: "123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Asha",
      email: "not-an-email",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });
});

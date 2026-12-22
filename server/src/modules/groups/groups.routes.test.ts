import request from "supertest";
import { expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { signAccessToken } from "../../lib/jwt.js";
import { groupRepository } from "./groups.repository.js";

vi.mock("./groups.repository.js", () => ({
  groupRepository: { findByUser: vi.fn() },
}));

it("GET /groups returns the caller's groups with their balance", async () => {
  vi.mocked(groupRepository.findByUser).mockResolvedValue([
    {
      id: 5,
      name: "Goa trip",
      createdBy: 1,
      createdAt: new Date(),
      myBalance: -130000,
    },
  ]);

  const res = await request(app)
    .get("/groups")
    .set("Authorization", `Bearer ${signAccessToken(1)}`);

  expect(res.status).toBe(200);
  expect(res.body[0]).toMatchObject({ id: 5, myBalance: -130000 });
  expect(groupRepository.findByUser).toHaveBeenCalledWith(1);
});

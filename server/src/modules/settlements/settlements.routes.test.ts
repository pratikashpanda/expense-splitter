import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { signAccessToken } from "../../lib/jwt.js";
import { groupRepository } from "../groups/groups.repository.js";
import { settlementsRepository } from "./settlements.repository.js";

vi.mock("../groups/groups.repository.js", () => ({
  groupRepository: { isMember: vi.fn() },
}));
vi.mock("./settlements.repository.js", () => ({
  settlementsRepository: {
    create: vi.fn(),
    findById: vi.fn(),
    listByGroup: vi.fn(),
  },
}));

const groups = vi.mocked(groupRepository);
const settlements = vi.mocked(settlementsRepository);

const postSettlement = (body: object) =>
  request(app)
    .post("/groups/1/settlements")
    .set("Authorization", `Bearer ${signAccessToken(2)}`)
    .set("Idempotency-Key", "test-key-1")
    .send(body);

beforeEach(() => {
  vi.resetAllMocks();
  groups.isMember.mockResolvedValue(true);
});

describe("POST /groups/:id/settlements", () => {
  it.each([
    { created: true, status: 201 },
    { created: false, status: 200 },
  ])(
    "returns $status when created is $created",
    async ({ created, status }) => {
      settlements.create.mockResolvedValue({ id: 9, created });
      settlements.findById.mockResolvedValue({
        id: 9,
        groupId: 1,
        fromUser: 2,
        toUser: 1,
        amount: 100,
        createdAt: new Date(),
      });

      const res = await postSettlement({ fromUser: 2, toUser: 1, amount: 100 });

      expect(res.status).toBe(status);
      expect(res.body).toMatchObject({ id: 9, amount: 100 });
    },
  );

  it("maps the overpayment error to 422", async () => {
    settlements.create.mockRejectedValue({ errorNum: 20013 });

    const res = await postSettlement({ fromUser: 2, toUser: 1, amount: 999 });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("SETTLEMENT_EXCEEDS_DEBT");
  });

  it("rejects paying yourself", async () => {
    const res = await postSettlement({ fromUser: 2, toUser: 2, amount: 100 });

    expect(res.status).toBe(400);
    expect(settlements.create).not.toHaveBeenCalled();
  });
});

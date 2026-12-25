import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { signAccessToken } from "../../lib/jwt.js";
import { groupRepository } from "../groups/groups.repository.js";
import { balanceRepository } from "./balances.repository.js";

vi.mock("../groups/groups.repository.js", () => ({
  groupRepository: { isMember: vi.fn() },
}));
vi.mock("./balances.repository.js", () => ({
  balanceRepository: { findTotals: vi.fn() },
}));

const groups = vi.mocked(groupRepository);
const balances = vi.mocked(balanceRepository);

const getBalances = () =>
  request(app)
    .get("/groups/1/balances")
    .set("Authorization", `Bearer ${signAccessToken(1)}`);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /groups/:id/balances", () => {
  it("nets expenses and settlements per member", async () => {
    groups.isMember.mockResolvedValue(true);
    // Asha paid 1000 split 500/300/200, then Ravi sent her 100
    const asha = {
      userId: 1,
      name: "Asha",
      paid: 1000,
      share: 500,
      sent: 0,
      received: 100,
    };
    const ravi = {
      userId: 2,
      name: "Ravi",
      paid: 0,
      share: 300,
      sent: 100,
      received: 0,
    };
    const meera = {
      userId: 3,
      name: "Meera",
      paid: 0,
      share: 200,
      sent: 0,
      received: 0,
    };
    balances.findTotals.mockResolvedValue([asha, ravi, meera]);

    const res = await getBalances();

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { ...asha, balance: 400 },
      { ...ravi, balance: -200 },
      { ...meera, balance: -200 },
    ]);
  });

  it("returns 404 to non-members without reading balances", async () => {
    groups.isMember.mockResolvedValue(false);

    const res = await getBalances();

    expect(res.status).toBe(404);
    expect(balances.findTotals).not.toHaveBeenCalled();
  });
});

describe("GET /groups/:id/balances/suggestions", () => {
  it("turns balances into payments", async () => {
    groups.isMember.mockResolvedValue(true);
    // Asha +400, Ravi -200, Meera -200
    balances.findTotals.mockResolvedValue([
      { userId: 1, name: "Asha", paid: 1000, share: 600, sent: 0, received: 0 },
      { userId: 2, name: "Ravi", paid: 0, share: 200, sent: 0, received: 0 },
      { userId: 3, name: "Meera", paid: 0, share: 200, sent: 0, received: 0 },
    ]);

    const res = await request(app)
      .get("/groups/1/balances/suggestions")
      .set("Authorization", `Bearer ${signAccessToken(1)}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([
      { fromUser: 2, toUser: 1, amount: 200 },
      { fromUser: 3, toUser: 1, amount: 200 },
    ]);
  });
});

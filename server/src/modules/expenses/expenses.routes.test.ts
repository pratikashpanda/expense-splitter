import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { signAccessToken } from "../../lib/jwt.js";
import { groupRepository } from "../groups/groups.repository.js";
import { expenseRepository } from "./expense.repository.js";

vi.mock("../groups/groups.repository.js", () => ({
  groupRepository: { isMember: vi.fn() },
}));
vi.mock("./expense.repository.js", () => ({
  expenseRepository: {
    update: vi.fn(),
    remove: vi.fn(),
    findById: vi.fn(),
    findShares: vi.fn(),
    listByGroup: vi.fn(),
  },
}));

const groups = vi.mocked(groupRepository);
const expenses = vi.mocked(expenseRepository);
const auth = `Bearer ${signAccessToken(1)}`;

const body = {
  description: "Dinner",
  amount: 1000,
  paidBy: 1,
  splitType: "EQUAL",
  participants: [1, 2, 3],
};

beforeEach(() => {
  vi.resetAllMocks();
  groups.isMember.mockResolvedValue(true);
});

it("GET /groups/:id/expenses asks for the caller's own share", async () => {
  expenses.listByGroup.mockResolvedValue([
    {
      id: 9,
      groupId: 5,
      description: "Dinner",
      amount: 1000,
      splitType: "EQUAL",
      paidBy: 2,
      createdAt: new Date(),
      myShare: 334,
    },
  ]);

  const res = await request(app)
    .get("/groups/5/expenses")
    .set("Authorization", auth);

  expect(res.status).toBe(200);
  expect(res.body[0]).toMatchObject({ id: 9, myShare: 334 });
  expect(expenses.listByGroup).toHaveBeenCalledWith(5, 1);
});

describe("PUT /groups/:id/expenses/:expenseId", () => {
  const put = () =>
    request(app)
      .put("/groups/5/expenses/9")
      .set("Authorization", auth)
      .send(body);

  it("recomputes the shares and returns the updated expense", async () => {
    const shares = [
      { userId: 1, amount: 334 },
      { userId: 2, amount: 333 },
      { userId: 3, amount: 333 },
    ];
    expenses.findById.mockResolvedValue({
      id: 9,
      groupId: 5,
      description: "Dinner",
      amount: 1000,
      splitType: "EQUAL",
      paidBy: 1,
      createdAt: new Date(),
    });
    expenses.findShares.mockResolvedValue(shares);

    const res = await put();

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 9, shares });
    expect(expenses.update).toHaveBeenCalledWith(
      9,
      expect.objectContaining({ groupId: 5, amount: 1000, shares }),
      1, // the logged-in user, for the audit log
    );
  });

  it("returns 404 when the expense is not in the group", async () => {
    expenses.update.mockRejectedValue({ errorNum: 20004 });

    expect((await put()).status).toBe(404);
  });

  it("returns 404 to non-members without touching the expense", async () => {
    groups.isMember.mockResolvedValue(false);

    expect((await put()).status).toBe(404);
    expect(expenses.update).not.toHaveBeenCalled();
  });
});

describe("DELETE /groups/:id/expenses/:expenseId", () => {
  const del = () =>
    request(app).delete("/groups/5/expenses/9").set("Authorization", auth);

  it("returns 204 when deleted and 404 when nothing matched", async () => {
    expenses.remove.mockResolvedValueOnce(true).mockResolvedValueOnce(false);

    expect((await del()).status).toBe(204);
    expect((await del()).status).toBe(404);
  });

  it("returns 404 to non-members without deleting", async () => {
    groups.isMember.mockResolvedValue(false);

    expect((await del()).status).toBe(404);
    expect(expenses.remove).not.toHaveBeenCalled();
  });
});

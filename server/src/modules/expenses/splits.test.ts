import { describe, expect, it } from "vitest";
import { allocateByWeights, computeShares } from "./splits.js";

describe("allocateByWeights", () => {
  it("gives the leftover paisa to the lowest index on ties", () => {
    expect(allocateByWeights(1000, [1, 1, 1])).toEqual([334, 333, 333]);
  });

  it("always sums to the total", () => {
    for (const total of [1, 7, 100, 999, 123457]) {
      const out = allocateByWeights(total, [3, 5, 7, 11]);
      expect(out.reduce((a, b) => a + b, 0)).toBe(total);
    }
  });
});

describe("computeShares", () => {
  it("splits EQUAL by sorted user id", () => {
    const shares = computeShares({
      splitType: "EQUAL",
      description: "Dinner",
      amount: 1000,
      paidBy: 1,
      participants: [3, 1, 2],
    });
    expect(shares).toEqual([
      { userId: 1, amount: 334 },
      { userId: 2, amount: 333 },
      { userId: 3, amount: 333 },
    ]);
  });

  it("rejects EXACT shares that do not add up", () => {
    expect(() =>
      computeShares({
        splitType: "EXACT",
        description: "Cab",
        amount: 1000,
        paidBy: 1,
        shares: [
          { userId: 1, amount: 400 },
          { userId: 2, amount: 400 },
        ],
      }),
    ).toThrow();
  });

  it("rejects PERCENT that does not total 100", () => {
    expect(() =>
      computeShares({
        splitType: "PERCENT",
        description: "Rent",
        amount: 1000,
        paidBy: 1,
        shares: [
          { userId: 1, percent: 60 },
          { userId: 2, percent: 30 },
        ],
      }),
    ).toThrow();
  });
});

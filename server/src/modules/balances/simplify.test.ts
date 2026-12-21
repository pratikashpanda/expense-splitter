import { describe, expect, it } from "vitest";
import { simplifyDebts } from "./simplify.js";
import type { MemberBalance, Transfer } from "./balances.types.js";

const members = (...balances: number[]): MemberBalance[] =>
  balances.map((balance, i) => ({ userId: i + 1, name: `u${i + 1}`, balance }));

// Apply the transfers and return what each member is left with
function apply(start: MemberBalance[], transfers: Transfer[]): number[] {
  const left = new Map(start.map((m) => [m.userId, m.balance]));
  for (const t of transfers) {
    left.set(t.fromUser, left.get(t.fromUser)! + t.amount);
    left.set(t.toUser, left.get(t.toUser)! - t.amount);
  }
  return [...left.values()];
}

describe("simplifyDebts", () => {
  it("settles the trip example in two payments", () => {
    // Asha +1400, Ravi -100, Meera -1300
    expect(simplifyDebts(members(1400, -100, -1300))).toEqual([
      { fromUser: 3, toUser: 1, amount: 1300 },
      { fromUser: 2, toUser: 1, amount: 100 },
    ]);
  });

  it("skips the middleman in a chain", () => {
    // 1 owes 2, 2 owes 3: member 2 nets to zero and pays nothing
    expect(simplifyDebts(members(-100, 0, 100))).toEqual([
      { fromUser: 1, toUser: 3, amount: 100 },
    ]);
  });

  it("returns nothing when everyone is even", () => {
    expect(simplifyDebts(members(0, 0, 0))).toEqual([]);
  });

  it("refuses balances that do not sum to zero", () => {
    expect(() => simplifyDebts(members(100, -50))).toThrow(/sum to zero/);
  });

  it("zeroes everyone in at most n - 1 payments", () => {
    let seed = 42;
    const rand = (max: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
      return seed % max;
    };

    for (let run = 0; run < 500; run++) {
      const n = 2 + rand(9);
      const values = Array.from({ length: n - 1 }, () => rand(20_001) - 10_000);
      values.push(-values.reduce((a, b) => a + b, 0));
      const start = members(...values);

      const transfers = simplifyDebts(start);

      expect(apply(start, transfers).every((b) => b === 0)).toBe(true);
      expect(transfers.length).toBeLessThanOrEqual(n - 1);
      expect(transfers.every((t) => t.amount > 0)).toBe(true);
    }
  });
});

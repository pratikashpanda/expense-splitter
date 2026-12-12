import { ValidationError } from "../../errors.js";
import type { CreateExpenseInput } from "./expenses.schemas.js";
import type { ShareAmount } from "./expense.types.js";

export function allocateByWeights(total: number, weights: number[]): number[] {
  const sumW = weights.reduce((a, w) => a + BigInt(w), 0n);
  if (weights.length === 0 || sumW <= 0n) {
    throw new Error("weights must be positive");
  }
  const T = BigInt(total);
  const base = weights.map((w) => (T * BigInt(w)) / sumW);
  const remainders = weights.map((w, i) => ({
    i,
    rem: (T * BigInt(w)) % sumW,
  }));

  const out = base.map(Number);
  const leftover = Number(T - base.reduce((a, b) => a + b, 0n));

  remainders.sort((a, b) =>
    a.rem === b.rem ? a.i - b.i : a.rem > b.rem ? -1 : 1,
  );
  for (let k = 0; k < leftover; k++) {
    const r = remainders[k];
    if (r !== undefined) {
      out[r.i] = (out[r.i] ?? 0) + 1;
    }
  }
  return out;
}

function assertUnique(ids: number[], path: string): void {
  if (new Set(ids).size !== ids.length) {
    throw new ValidationError([{ path, message: "Duplicate user in split" }]);
  }
}

function toBasisPoints(percent: number): number {
  const bps = Math.round(percent * 100);
  if (Math.abs(bps - percent * 100) > 1e-9) {
    throw new ValidationError([
      { path: "shares.percent", message: "At most 2 decimal places" },
    ]);
  }
  return bps;
}

function allocateUserShares(
  total: number,
  userIds: number[],
  weights: number[],
): ShareAmount[] {
  const amounts = allocateByWeights(total, weights);
  return userIds.map((userId, i) => {
    const amount = amounts[i];
    if (amount === undefined) {
      throw new Error("Allocated amounts length mismatch");
    }
    return { userId, amount };
  });
}

export function computeShares(input: CreateExpenseInput): ShareAmount[] {
  let shares: ShareAmount[];

  switch (input.splitType) {
    case "EQUAL": {
      assertUnique(input.participants, "participants");
      const users = [...input.participants].sort((a, b) => a - b);
      shares = allocateUserShares(
        input.amount,
        users,
        users.map(() => 1),
      );
      break;
    }
    case "EXACT": {
      assertUnique(
        input.shares.map((s) => s.userId),
        "shares",
      );
      const sum = input.shares.reduce((a, s) => a + s.amount, 0);
      if (sum !== input.amount) {
        throw new ValidationError([
          {
            path: "shares",
            message: `Shares sum to ${sum}, expected ${input.amount}`,
          },
        ]);
      }
      shares = input.shares.map((s) => ({
        userId: s.userId,
        amount: s.amount,
      }));
      break;
    }
    case "PERCENT": {
      assertUnique(
        input.shares.map((s) => s.userId),
        "shares",
      );
      const bps = input.shares.map((s) => toBasisPoints(s.percent));
      if (bps.reduce((a, b) => a + b, 0) !== 10_000) {
        throw new ValidationError([
          { path: "shares", message: "Percentages must add up to 100" },
        ]);
      }
      shares = allocateUserShares(
        input.amount,
        input.shares.map((s) => s.userId),
        bps,
      );
      break;
    }
    case "SHARES": {
      assertUnique(
        input.shares.map((s) => s.userId),
        "shares",
      );
      shares = allocateUserShares(
        input.amount,
        input.shares.map((s) => s.userId),
        input.shares.map((s) => s.shares),
      );
      break;
    }
  }

  return shares.filter((s) => s.amount > 0);
}

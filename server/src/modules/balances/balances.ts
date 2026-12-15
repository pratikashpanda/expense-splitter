import type { MemberBalance, MemberTotals } from "./balances.types.js";

export function toBalance(t: MemberTotals): MemberBalance {
  return {
    userId: t.userId,
    name: t.name,
    balance: t.paid - t.share + t.sent - t.received,
  };
}

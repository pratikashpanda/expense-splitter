import type { MemberBalanceDetails, MemberTotals } from "./balances.types.js";

export function toBalance(t: MemberTotals): MemberBalanceDetails {
  return {
    ...t,
    balance: t.paid - t.share + t.sent - t.received,
  };
}

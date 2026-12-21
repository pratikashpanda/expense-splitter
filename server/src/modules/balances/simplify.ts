import type { MemberBalance, Transfer } from "./balances.types.js";

interface Open {
  userId: number;
  amount: number;
}

// The open member furthest from zero on one side: sign 1 = creditors
// sign -1 = debtors. If there is a tie, the one with lower userId is chosen
// so results are repeatable and deterministic.

function largest(open: Open[], sign: 1 | -1): Open | undefined {
  let best: Open | undefined;
  for (const p of open) {
    if (p.amount * sign <= 0) continue;
    if (
      !best ||
      p.amount * sign > best.amount * sign ||
      (p.amount === best.amount && p.userId < best.userId)
    ) {
      best = p;
    }
  }
  return best;
}

// Greedy minimum cash flow: the biggest debtor pays the biggest creditor
// the smaller of the 2 amounts, untill everyone is at zero
// each payment zeroes atleast one member, so n members need atmost n-1 payments
export function simplifyDebts(balances: MemberBalance[]): Transfer[] {
  const total = balances.reduce((sum, b) => sum + b.balance, 0);
  if (total !== 0) {
    throw new Error(`Balances must sum to zero, got ${total}`);
  }
  const open: Open[] = balances
    .filter((b) => b.balance != 0)
    .map((b) => ({ userId: b.userId, amount: b.balance }));

  const transfers: Transfer[] = [];
  for (;;) {
    const creditor = largest(open, 1);
    const debtor = largest(open, -1);
    if (!creditor || !debtor) break;

    const amount = Math.min(creditor.amount, -debtor.amount);
    transfers.push({
      fromUser: debtor.userId,
      toUser: creditor.userId,
      amount,
    });
    creditor.amount -= amount;
    debtor.amount += amount;
  }
  return transfers;
}

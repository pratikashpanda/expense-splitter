export interface MemberTotals {
  userId: number;
  name: string;
  paid: number;
  share: number;
  sent: number;
  received: number;
}

export interface MemberBalance {
  userId: number;
  name: string;
  balance: number;
}

// What GET /balances returns: the balance and the totals behind it
export interface MemberBalanceDetails extends MemberTotals, MemberBalance {}

export interface Transfer {
  fromUser: number;
  toUser: number;
  amount: number;
}

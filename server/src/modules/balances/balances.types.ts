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

export interface Transfer {
  fromUser: number;
  toUser: number;
  amount: number;
}

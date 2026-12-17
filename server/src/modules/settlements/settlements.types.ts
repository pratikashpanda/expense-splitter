export interface Settlement {
  id: number;
  groupId: number;
  fromUser: number;
  toUser: number;
  amount: number;
  createdAt: Date;
}

export interface NewSettlement {
  groupId: number;
  fromUser: number;
  toUser: number;
  amount: number;
  idempotencyKey: string;
}

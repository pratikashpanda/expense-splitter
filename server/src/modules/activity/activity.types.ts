import type { SplitType } from "../expenses/expense.types.js";

export interface ExpenseSnapshot {
  paidBy: number;
  description: string;
  amount: number; // paise
  splitType: SplitType;
}

export interface SettlementSnapshot {
  fromUser: number;
  toUser: number;
  amount: number; // paise
}

interface ActivityBase {
  id: number;
  action: "created" | "updated" | "deleted";
  recordId: number;
  actor: { id: number; name: string } | null; // null = unknown
  createdAt: Date;
}

// "before" is null for created, "after" is null for deleted.
export type Activity = ActivityBase &
  (
    | {
        type: "expense";
        before: ExpenseSnapshot | null;
        after: ExpenseSnapshot | null;
      }
    | {
        type: "settlement";
        before: SettlementSnapshot | null;
        after: SettlementSnapshot | null;
      }
  );

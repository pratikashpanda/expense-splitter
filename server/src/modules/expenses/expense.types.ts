export type SplitType = "EQUAL" | "PERCENT" | "SHARES" | "EXACT";

export interface ShareAmount {
  userId: number;
  amount: number; //paise
}

export interface Expense {
  id: number;
  groupId: number;
  description: string;
  amount: number;
  splitType: SplitType;
  createdAt: Date;
  paidBy: number;
}

export interface ExpenseSummary extends Expense {
  myShare: number; // paise; 0 = the caller was not part of it
}

export interface ExpenseDetails extends Expense {
  shares: ShareAmount[];
}

export interface ExpenseData {
  groupId: number;
  paidBy: number;
  description: string;
  amount: number;
  splitType: SplitType;
  shares: ShareAmount[];
}

export interface NewExpense extends ExpenseData {
  idempotencyKey: string;
}

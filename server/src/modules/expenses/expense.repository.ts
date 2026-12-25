import oracledb from "oracledb";
import { withConnection } from "../../db.js";
import type {
  Expense,
  ExpenseData,
  ExpenseSummary,
  NewExpense,
  ShareAmount,
  SplitType,
} from "./expense.types.js";

interface ExpenseRow {
  ID: number;
  GROUP_ID: number;
  PAID_BY: number;
  DESCRIPTION: string;
  AMOUNT: number;
  SPLIT_TYPE: SplitType;
  CREATED_AT: Date;
}

interface ExpenseSummaryRow extends ExpenseRow {
  MY_SHARE: number;
}

interface ShareRow {
  USER_ID: number;
  SHARE_AMOUNT: number;
}

const toExpense = (row: ExpenseRow): Expense => ({
  id: row.ID,
  groupId: row.GROUP_ID,
  paidBy: row.PAID_BY,
  description: row.DESCRIPTION,
  amount: row.AMOUNT,
  splitType: row.SPLIT_TYPE,
  createdAt: row.CREATED_AT,
});

const EXPENSE_COLUMN = `id, group_id, paid_by, description, amount, split_type, created_at`;

export const expenseRepository = {
  async create(
    data: NewExpense,
    actorId: number,
  ): Promise<{ id: number; created: boolean }> {
    const r = await withConnection((conn) =>
      conn.execute(
        `begin
           expense_pkg.add_expense(
             p_group_id    => :groupId,
             p_paid_by     => :paidBy,
             p_description => :description,
             p_amount      => :amount,
             p_split_type  => :splitType,
             p_idem_key    => :idempotencyKey,
             p_shares_json => :sharesJson,
             p_expense_id  => :expenseId,
             p_created     => :created);
         end;`,
        {
          groupId: data.groupId,
          paidBy: data.paidBy,
          description: data.description,
          amount: data.amount,
          splitType: data.splitType,
          idempotencyKey: data.idempotencyKey,
          sharesJson: JSON.stringify(data.shares),
          expenseId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          created: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true },
      ),
      actorId,
    );
    const out = r.outBinds as { expenseId: number; created: number };
    return { id: out.expenseId, created: out.created === 1 };
  },

  async update(
    expenseId: number,
    data: ExpenseData,
    actorId: number,
  ): Promise<void> {
    await withConnection((conn) =>
      conn.execute(
        `begin
           expense_pkg.update_expense(
             p_group_id    => :groupId,
             p_expense_id  => :expenseId,
             p_paid_by     => :paidBy,
             p_description => :description,
             p_amount      => :amount,
             p_split_type  => :splitType,
             p_shares_json => :sharesJson);
         end;`,
        {
          groupId: data.groupId,
          expenseId,
          paidBy: data.paidBy,
          description: data.description,
          amount: data.amount,
          splitType: data.splitType,
          sharesJson: JSON.stringify(data.shares),
        },
        { autoCommit: true },
      ),
      actorId,
    );
  },

  // Shares go too, through on delete cascade. Returns false if nothing matched.
  async remove(
    groupId: number,
    expenseId: number,
    actorId: number,
  ): Promise<boolean> {
    const r = await withConnection((conn) =>
      conn.execute(
        `delete from expense where id = :expenseId and group_id = :groupId`,
        { expenseId, groupId },
        { autoCommit: true },
      ),
      actorId,
    );
    return r.rowsAffected === 1;
  },

  async listByGroup(
    groupId: number,
    userId: number,
  ): Promise<ExpenseSummary[]> {
    const r = await withConnection((conn) =>
      conn.execute<ExpenseSummaryRow>(
        `select ${EXPENSE_COLUMN},
                nvl((select s.share_amount
                       from expense_share s
                      where s.expense_id = expense.id
                        and s.user_id = :userId), 0) as my_share
            from expense
            where group_id = :groupId
            order by created_at desc, id desc
            fetch first 100 rows only`,
        { groupId, userId },
      ),
    );
    return (r.rows ?? []).map((row) => ({
      ...toExpense(row),
      myShare: row.MY_SHARE,
    }));
  },

  async findById(groupId: number, expenseId: number): Promise<Expense | null> {
    const r = await withConnection((conn) =>
      conn.execute<ExpenseRow>(
        `select ${EXPENSE_COLUMN}
        from expense
        where id = :expenseId and group_id = :groupId`,
        { expenseId, groupId },
      ),
    );
    const row = r.rows?.[0];
    return row ? toExpense(row) : null;
  },

  async findShares(expenseId: number): Promise<ShareAmount[]> {
    const r = await withConnection((conn) =>
      conn.execute<ShareRow>(
        `select user_id, share_amount
           from expense_share
          where expense_id = :expenseId
          order by user_id`,
        { expenseId },
      ),
    );
    return (r.rows ?? []).map((s) => ({
      userId: s.USER_ID,
      amount: s.SHARE_AMOUNT,
    }));
  },
};

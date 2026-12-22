import oracledb from "oracledb";
import { withConnection, withTransaction } from "../../db.js";
import type { Group, GroupMember, GroupSummary } from "./groups.types.js";

interface GroupRow {
  ID: number;
  NAME: string;
  CREATED_BY: number;
  CREATED_AT: Date;
}

interface GroupSummaryRow extends GroupRow {
  MY_BALANCE: number;
}

interface MemberRow {
  ID: number;
  NAME: string;
  EMAIL: string;
  JOINED_AT: Date;
}

const toGroup = (row: GroupRow): Group => ({
  id: row.ID,
  name: row.NAME,
  createdBy: row.CREATED_BY,
  createdAt: row.CREATED_AT,
});

const toGroupSummary = (row: GroupSummaryRow): GroupSummary => ({
  ...toGroup(row),
  myBalance: row.MY_BALANCE,
});

const toMember = (row: MemberRow): GroupMember => ({
  id: row.ID,
  name: row.NAME,
  email: row.EMAIL,
  joinedAt: row.JOINED_AT,
});

export const groupRepository = {
  async createWithOwner(
    name: string,
    ownerId: number,
  ): Promise<number> {
    return withTransaction(async (conn) => {
      const r = await conn.execute(
        `insert into expense_group(name, created_by)
                 values (:name, :ownerId)
                 returning id into :id`,
        {
          name,
          ownerId,
          id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
      );
      const groupId = (r.outBinds as { id: number[] }).id[0];
      if (groupId === undefined) {
        throw new Error("Failed to retrieve generated group ID");
      }
      await conn.execute(
        `insert into group_member(group_id, user_id)
                 values(:groupId, :ownerId)`,
        { groupId, ownerId },
      );
      return groupId;
    });
  },

  async addMember(groupId: number, userId: number): Promise<void> {
    await withConnection((conn) => {
      return conn.execute(
        `insert into group_member(group_id, user_id)
                values (:groupId, :userId)`,
        { groupId, userId },
        { autoCommit: true },
      );
    });
  },

  // my_balance = paid - share + sent - received, same as the balances module
  async findByUser(userId: number): Promise<GroupSummary[]> {
    const r = await withConnection((conn) =>
      conn.execute<GroupSummaryRow>(
        `with entries as (
                select group_id, amount
                from expense
                where paid_by = :userId
                union all
                select e.group_id, -s.share_amount
                from expense_share s
                join expense e on e.id = s.expense_id
                where s.user_id = :userId
                union all
                select group_id, amount
                from settlement
                where from_user = :userId
                union all
                select group_id, -amount
                from settlement
                where to_user = :userId
            ), totals as (
                select group_id, sum(amount) as balance
                from entries
                group by group_id
            )
            select g.id, g.name, g.created_by, g.created_at,
                nvl(t.balance, 0) as my_balance
            from expense_group g
            join group_member m on m.group_id = g.id
            left join totals t on t.group_id = g.id
            where m.user_id = :userId
            order by g.created_at desc`,
        { userId },
      ),
    );
    return (r.rows ?? []).map(toGroupSummary);
  },

  async findById(id: number): Promise<Group | null> {
    const r = await withConnection((conn) =>
      conn.execute<GroupRow>(
        `select id, name, created_by, created_at from expense_group where id = :id`,
        { id },
      ),
    );
    const row = r.rows?.[0];
    return row ? toGroup(row) : null;
  },

  async findMembers(groupId: number): Promise<GroupMember[]> {
    const r = await withConnection((conn) =>
      conn.execute<MemberRow>(
        `
            select u.id, u.name, u.email, m.joined_at
            from app_user u join group_member m
            on u.id = m.user_id
            where m.group_id = :groupId
            order by m.joined_at
            `,
        { groupId },
      ),
    );
    return (r.rows ?? []).map(toMember);
  },

  async isMember(groupId: number, userId: number): Promise<boolean> {
    const r = await withConnection((conn) =>
      conn.execute(
        `select 1
         from group_member
         where group_id = :groupId
           and user_id = :userId`,
        { groupId, userId },
      ),
    );
    return (r.rows?.length ?? 0) > 0;
  },
};

import { withConnection } from "../../db.js";
import type { MemberTotals } from "./balances.types.js";

interface TotalsRow {
  USER_ID: number;
  NAME: string;
  PAID: number;
  SHARE_TOTAL: number;
  SENT: number;
  RECEIVED: number;
}

const toTotals = (row: TotalsRow): MemberTotals => ({
  userId: row.USER_ID,
  name: row.NAME,
  paid: row.PAID,
  share: row.SHARE_TOTAL,
  sent: row.SENT,
  received: row.RECEIVED,
});

export const balanceRepository = {
  async findTotals(groupId: number): Promise<MemberTotals[]> {
    const r = await withConnection(async (conn) =>
      conn.execute<TotalsRow>(
        `with paid as (
                select paid_by as user_id, sum(amount) as total
                from expense
                where group_id = :groupId
                group by paid_by
            ), shares as (
                select s.user_id, sum(s.share_amount) as total
                from expense_share s
                join expense e on e.id = s.expense_id
                where e.group_id = :groupId
                group by s.user_id
            ), sent as (
                select from_user as user_id, sum(amount) as total
                from settlement
                where group_id = :groupId
                group by from_user
            ), received as (
                select to_user as user_id, sum(amount) as total
                from settlement
                where group_id = :groupId
                group by to_user 
            )
            select u.id as user_id,
                u.name,
                nvl(p.total, 0) as paid,
                nvl(s.total, 0) as share_total,
                nvl(se.total, 0) as sent,
                nvl(r.total, 0) as received
            from group_member m
            join app_user u on u.id = m.user_id
            left join paid p on p.user_id = m.user_id
            left join shares s on s.user_id = m.user_id
            left join sent se on se.user_id = m.user_id
            left join received r on r.user_id = m.user_id
            where m.group_id = :groupId
            order by u.id    
            `,
        { groupId },
      ),
    );
    return (r.rows ?? []).map(toTotals);
  },
};

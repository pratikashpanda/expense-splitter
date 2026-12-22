import oracledb from "oracledb";
import { withConnection } from "../../db.js";
import type { NewSettlement, Settlement } from "./settlements.types.js";

interface SettlementRow {
  ID: number;
  GROUP_ID: number;
  FROM_USER: number;
  TO_USER: number;
  AMOUNT: number;
  CREATED_AT: Date;
}

const toSettlement = (row: SettlementRow): Settlement => ({
  id: row.ID,
  groupId: row.GROUP_ID,
  fromUser: row.FROM_USER,
  toUser: row.TO_USER,
  amount: row.AMOUNT,
  createdAt: row.CREATED_AT,
});

const SETTLEMENT_COLUMNS = `id, group_id, from_user, to_user, amount, created_at`;

export const settlementsRepository = {
  async create(
    data: NewSettlement,
    actorId: number,
  ): Promise<{ id: number; created: boolean }> {
    const r = await withConnection((conn) =>
      conn.execute(
        `begin
            settlement_pkg.add_settlement(
                p_group_id      => :groupId,
                p_from_user     => :fromUser,
                p_to_user       => :toUser,
                p_amount        => :amount,
                p_idem_key      => :idempotencyKey,
                p_settlement_id => :settlementId,
                p_created       => :created);
            end;`,
        {
          groupId: data.groupId,
          fromUser: data.fromUser,
          toUser: data.toUser,
          amount: data.amount,
          idempotencyKey: data.idempotencyKey,
          settlementId: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          created: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true },
      ),
      actorId,
    );
    const out = r.outBinds as { settlementId: number; created: number };
    return { id: out.settlementId, created: out.created === 1 };
  },

  async findById(
    groupId: number,
    settlementId: number,
  ): Promise<Settlement | null> {
    const r = await withConnection((conn) =>
      conn.execute<SettlementRow>(
        `select ${SETTLEMENT_COLUMNS}
            from settlement
            where id = :settlementId
            and group_id = :groupId`,
        { settlementId, groupId },
      ),
    );
    const row = r.rows?.[0];
    return row ? toSettlement(row) : null;
  },

  async listByGroup(groupId: number): Promise<Settlement[]> {
    const r = await withConnection((conn) =>
      conn.execute<SettlementRow>(
        `select ${SETTLEMENT_COLUMNS}
                from settlement
            where group_id = :groupId
            order by created_at desc, id desc
            fetch first 100 rows only`,
        { groupId },
      ),
    );
    return (r.rows ?? []).map(toSettlement);
  },
};

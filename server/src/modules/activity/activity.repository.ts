import { withConnection } from "../../db.js";
import type { Activity } from "./activity.types.js";

interface ActivityRow {
  ID: number;
  TABLE_NAME: "EXPENSE" | "SETTLEMENT";
  RECORD_ID: number;
  ACTION: "INSERT" | "UPDATE" | "DELETE";
  OLD_DATA: unknown;
  NEW_DATA: unknown;
  ACTOR_ID: number | null;
  ACTOR_NAME: string | null;
  CREATED_AT: Date;
}

const TYPES = { EXPENSE: "expense", SETTLEMENT: "settlement" } as const;
const ACTIONS = {
  INSERT: "created",
  UPDATE: "updated",
  DELETE: "deleted",
} as const;

// The cast is safe because the audit triggers write a fixed shape per table.
const toActivity = (row: ActivityRow): Activity =>
  ({
    id: row.ID,
    type: TYPES[row.TABLE_NAME],
    action: ACTIONS[row.ACTION],
    recordId: row.RECORD_ID,
    actor:
      row.ACTOR_ID !== null && row.ACTOR_NAME !== null
        ? { id: row.ACTOR_ID, name: row.ACTOR_NAME }
        : null,
    before: row.OLD_DATA,
    after: row.NEW_DATA,
    createdAt: row.CREATED_AT,
  }) as Activity;

export const activityRepository = {
  async listByGroup(groupId: number): Promise<Activity[]> {
    const r = await withConnection((conn) =>
      conn.execute<ActivityRow>(
        `select a.id, a.table_name, a.record_id, a.action,
                a.old_data, a.new_data, a.created_at,
                a.actor_id, u.name as actor_name
           from audit_log a
           left join app_user u on u.id = a.actor_id
          where a.group_id = :groupId
          order by a.created_at desc, a.id desc
          fetch first 100 rows only`,
        { groupId },
      ),
    );
    return (r.rows ?? []).map(toActivity);
  },
};

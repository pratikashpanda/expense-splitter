import oracledb from "oracledb";
import { withConnection, withTransaction } from "../../db.js";
import type { Group, GroupMember } from "./groups.types.js";

interface GroupRow {
  ID: number;
  NAME: string;
  CREATED_BY: number;
  CREATED_AT: Date;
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

  async findByUser(userId: number): Promise<Group[]> {
    const r = await withConnection((conn) =>
      conn.execute<GroupRow>(
        `select g.id, g.name, g.created_by, g.created_at
             from expense_group g
             join group_member m
             on g.id = m.group_id
             where m.user_id = :userId
             order by g.created_at desc`,
        { userId },
      ),
    );
    return (r.rows ?? []).map(toGroup);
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

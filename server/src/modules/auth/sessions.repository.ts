import { withConnection, withTransaction } from "../../db.js";

export const SESSION_DAYS = 30;
const GRACE_SECONDS = 10;

interface SessionRow {
  USER_ID: number;
  TOKEN_HASH: string;
  PREV_HASH: string | null;
  EXPIRED: number;
  IN_GRACE: number;
}

export const sessionsRepository = {
  async create(id: string, userId: number, tokenHash: string): Promise<void> {
    await withTransaction(async (conn) => {
      await conn.execute(
        `delete from auth_session
          where user_id = :userId and expires_at <= systimestamp`,
        { userId },
      );
      await conn.execute(
        `insert into auth_session (id, user_id, token_hash, expires_at)
         values (:id, :userId, :tokenHash,
                 systimestamp + numtodsinterval(:days, 'DAY'))`,
        { id, userId, tokenHash, days: SESSION_DAYS },
      );
    });
  },

  // null means the session can't be used and the user must log in again.
  async rotate(
    id: string,
    presentedHash: string,
    newHash: string,
  ): Promise<{ userId: number; rotated: boolean } | null> {
    return withTransaction(async (conn) => {
      const result = await conn.execute<SessionRow>(
        `select user_id, token_hash, prev_hash,
                case when expires_at <= systimestamp then 1 else 0 end as expired,
                case when rotated_at > systimestamp - numtodsinterval(:grace, 'SECOND')
                     then 1 else 0 end as in_grace
           from auth_session
          where id = :id
            for update`,
        { id, grace: GRACE_SECONDS },
      );
      const session = result.rows?.[0];
      if (!session || session.EXPIRED) return null;

      if (session.TOKEN_HASH === presentedHash) {
        await conn.execute(
          `update auth_session
              set token_hash = :newHash,
                  prev_hash  = :presentedHash,
                  rotated_at = systimestamp,
                  expires_at = systimestamp + numtodsinterval(:days, 'DAY')
            where id = :id`,
          { id, newHash, presentedHash, days: SESSION_DAYS },
        );
        return { userId: session.USER_ID, rotated: true };
      }

      if (session.PREV_HASH === presentedHash && session.IN_GRACE) {
        return { userId: session.USER_ID, rotated: false };
      }

      // An old token came back: assume theft and end the session.
      // Return instead of throwing, because a throw would roll back this delete.
      await conn.execute(`delete from auth_session where id = :id`, { id });
      return null;
    });
  },

  async remove(id: string): Promise<void> {
    await withConnection((conn) =>
      conn.execute(
        `delete from auth_session where id = :id`,
        { id },
        { autoCommit: true },
      ),
    );
  },
};

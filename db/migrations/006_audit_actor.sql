WHENEVER SQLERROR EXIT FAILURE;

-- The app user who made the change. Null when unknown, such as a change made
-- by hand in sqlplus. No foreign key, so history survives a deleted user.
alter table audit_log add (actor_id number);

EXIT;

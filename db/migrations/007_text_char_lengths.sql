WHENEVER SQLERROR EXIT FAILURE;

-- varchar2(100) means 100 bytes by default, but the API counts characters.
-- A Hindi letter takes 3 bytes, so a valid name could be rejected by Oracle.
alter table app_user modify (name varchar2(100 char));
alter table expense_group modify (name varchar2(100 char));
alter table expense modify (description varchar2(255 char));

EXIT;

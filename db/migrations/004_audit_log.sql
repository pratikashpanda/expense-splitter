WHENEVER SQLERROR EXIT FAILURE;

create table audit_log(
    id number generated always as identity primary key,
    table_name varchar2(30) not null,
    record_id number not null,
    group_id number not null,
    action varchar2(10) not null,
    old_data json,
    new_data json,
    db_user varchar2(128) default sys_context('USERENV', 'SESSION_USER') not null,
    created_at timestamp with time zone default systimestamp not null,
    constraint chk_audit_action check (action in ('INSERT', 'UPDATE', 'DELETE'))
);

create index ix_audit_record on audit_log(table_name, record_id);
create index ix_audit_group_created on audit_log(group_id, created_at);

EXIT;
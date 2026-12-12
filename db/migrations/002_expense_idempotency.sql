WHENEVER SQLERROR EXIT FAILURE;

alter table expense add (idempotency_key varchar2(64) not null);

alter table expense
    add constraint uq_expense_idem unique (group_id, idempotency_key);

create index ix_expense_group_created on expense (group_id, created_at);

EXIT;
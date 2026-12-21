WHENEVER SQLERROR EXIT FAILURE;

alter table settlement add (idempotency_key varchar2(64) not null);

alter table settlement
    add constraint uq_settlement_idem unique (group_id, idempotency_key);

EXIT;
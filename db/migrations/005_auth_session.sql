WHENEVER SQLERROR EXIT FAILURE;

create table auth_session (
    id          varchar2(36) primary key,
    user_id     number       not null,
    token_hash  varchar2(64) not null,
    prev_hash   varchar2(64),
    rotated_at  timestamp with time zone,
    expires_at  timestamp with time zone not null,
    created_at  timestamp with time zone default systimestamp not null,
    constraint fk_auth_session_user foreign key (user_id)
        references app_user (id) on delete cascade
);

create index ix_auth_session_user on auth_session (user_id);

EXIT;

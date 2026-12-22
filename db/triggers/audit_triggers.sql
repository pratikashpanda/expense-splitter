-- actor_id: the server puts the logged-in user's id in CLIENT_IDENTIFIER
-- (see withConnection in server/src/db.ts). Anything that isn't a number is null.
create or replace trigger trg_expense_audit
after insert or update or delete on expense
for each row
declare
    v_action varchar2(10);
begin
    v_action := case
        when inserting then 'INSERT'
        when updating  then 'UPDATE'
        else 'DELETE'
    end;

    insert into audit_log (table_name, record_id, group_id, action, actor_id, old_data, new_data)
    values (
        'EXPENSE',
        nvl(:new.id, :old.id),
        nvl(:new.group_id, :old.group_id),
        v_action,
        to_number(sys_context('USERENV', 'CLIENT_IDENTIFIER')
                  default null on conversion error),
        case when v_action <> 'INSERT' then
            json_object(
                'paidBy'      value :old.paid_by,
                'description' value :old.description,
                'amount'      value :old.amount,
                'splitType'   value :old.split_type
                returning json)
        end,
        case when v_action <> 'DELETE' then
            json_object(
                'paidBy'      value :new.paid_by,
                'description' value :new.description,
                'amount'      value :new.amount,
                'splitType'   value :new.split_type
                returning json)
        end
    );
end;
/

create or replace trigger trg_settlement_audit
after insert or update or delete on settlement
for each row
declare
    v_action varchar2(10);
begin
    v_action := case
        when inserting then 'INSERT'
        when updating  then 'UPDATE'
        else 'DELETE'
    end;

    insert into audit_log (table_name, record_id, group_id, action, actor_id, old_data, new_data)
    values (
        'SETTLEMENT',
        nvl(:new.id, :old.id),
        nvl(:new.group_id, :old.group_id),
        v_action,
        to_number(sys_context('USERENV', 'CLIENT_IDENTIFIER')
                  default null on conversion error),
        case when v_action <> 'INSERT' then
            json_object(
                'fromUser' value :old.from_user,
                'toUser'   value :old.to_user,
                'amount'   value :old.amount
                returning json)
        end,
        case when v_action <> 'DELETE' then
            json_object(
                'fromUser' value :new.from_user,
                'toUser'   value :new.to_user,
                'amount'   value :new.amount
                returning json)
        end
    );
end;
/
show errors trigger trg_expense_audit
show errors trigger trg_settlement_audit
exit;
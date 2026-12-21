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

    insert into audit_log (table_name, record_id, group_id, action, old_data, new_data)
    values (
        'EXPENSE',
        nvl(:new.id, :old.id),
        nvl(:new.group_id, :old.group_id),
        v_action,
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

    insert into audit_log (table_name, record_id, group_id, action, old_data, new_data)
    values (
        'SETTLEMENT',
        nvl(:new.id, :old.id),
        nvl(:new.group_id, :old.group_id),
        v_action,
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
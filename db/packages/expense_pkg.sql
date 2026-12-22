create or replace package expense_pkg as
    procedure add_expense(
        p_group_id      in number,
        p_paid_by       in number,
        p_description   in varchar2,
        p_amount        in number,
        p_split_type    in varchar2,
        p_idem_key      in varchar2,
        p_shares_json   in clob,
        p_expense_id    out number,
        p_created       out number
    );

    procedure update_expense(
        p_group_id      in number,
        p_expense_id    in number,
        p_paid_by       in number,
        p_description   in varchar2,
        p_amount        in number,
        p_split_type    in varchar2,
        p_shares_json   in clob
    );
end expense_pkg;
/

create or replace package body expense_pkg as
    -- Rules that every expense must pass, new or edited
    procedure check_expense(
        p_group_id      in number,
        p_paid_by       in number,
        p_amount        in number,
        p_shares_json   in clob
    ) is
        v_count number;
        v_sum number;
    begin
        -- Payer must be part of group
        select count(*) into v_count
        from group_member
        where group_id = p_group_id and user_id = p_paid_by;

        if v_count = 0 then
            raise_application_error(-20001, 'Payer must be part of group');
        end if;

        -- Every person in the split must belong to the group
        select count(*) into v_count
        from json_table(p_shares_json, '$[*]'
            columns (user_id number path '$.userId')) s
        where not exists (
            select 1 from group_member m
            where m.group_id = p_group_id and m.user_id = s.user_id
        );
        if v_count > 0 then
            raise_application_error(-20002, 'One or more users not part of group');
        end if;

        -- Shares must add up to the expense amount
        select nvl(sum(amount), 0) into v_sum
        from json_table(p_shares_json, '$[*]'
            columns (amount number path '$.amount'));

        if v_sum != p_amount then
            raise_application_error(-20003, 'Shares amount do not match expense amount');
        end if;
    end check_expense;

    -- Insert shares straight from the JSON
    procedure insert_shares(
        p_expense_id    in number,
        p_shares_json   in clob
    ) is
    begin
        insert into expense_share(expense_id, user_id, share_amount)
        select p_expense_id, s.user_id, s.amount
        from json_table(p_shares_json, '$[*]'
            columns (user_id number path '$.userId',
                    amount number path '$.amount')
        ) s;
    end insert_shares;

    procedure add_expense(
        p_group_id      in number,
        p_paid_by       in number,
        p_description   in varchar2,
        p_amount        in number,
        p_split_type    in varchar2,
        p_idem_key      in varchar2,
        p_shares_json   in clob,
        p_expense_id    out number,
        p_created       out number
    ) is
    begin
        check_expense(p_group_id, p_paid_by, p_amount, p_shares_json);

        -- A duplicate idempotency key means "already done"
        begin
            insert into expense(group_id, paid_by, description, amount, split_type, idempotency_key)
            values (p_group_id, p_paid_by, p_description, p_amount, p_split_type, p_idem_key)
            returning id into p_expense_id;

            p_created := 1;
        exception
            when dup_val_on_index then
                select id into p_expense_id
                from expense
                where group_id = p_group_id and idempotency_key = p_idem_key;
                p_created := 0;
                return;
        end;

        insert_shares(p_expense_id, p_shares_json);
    end add_expense;

    procedure update_expense(
        p_group_id      in number,
        p_expense_id    in number,
        p_paid_by       in number,
        p_description   in varchar2,
        p_amount        in number,
        p_split_type    in varchar2,
        p_shares_json   in clob
    ) is
        v_expense_id number;
    begin
        -- 1. Find and lock the expense: edits to one expense run one at a time
        begin
            select id into v_expense_id
            from expense
            where id = p_expense_id and group_id = p_group_id
            for update;
        exception
            when no_data_found then
                raise_application_error(-20004, 'Expense not found');
        end;

        -- 2. Same rules as a new expense
        check_expense(p_group_id, p_paid_by, p_amount, p_shares_json);

        -- 3. Update the expense, then replace all its shares
        update expense
        set paid_by = p_paid_by,
            description = p_description,
            amount = p_amount,
            split_type = p_split_type
        where id = p_expense_id;

        delete from expense_share where expense_id = p_expense_id;

        insert_shares(p_expense_id, p_shares_json);
    end update_expense;

end expense_pkg;
/
show errors
exit;

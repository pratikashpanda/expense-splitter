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
end expense_pkg;
/

create or replace package body expense_pkg as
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
        v_count number;
        v_sum number;
    begin
        -- 1. Check Payer must be part of group
        select count(*) into v_count
        from group_member
        where group_id = p_group_id and user_id = p_paid_by;

        if v_count = 0 then
            raise_application_error(-20001, 'Payer must be part of group');
        end if;

        -- 2. Every person in the split must belong to the group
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

        -- 3. shares must add up to the expense amount
        select nvl(sum(amount), 0) into v_sum
        from json_table(p_shares_json, '$[*]' 
            columns (amount number path '$.amount'));

        if v_sum != p_amount then
            raise_application_error(-20003, 'Shares amount do not match expense amount');
        end if;

        -- 4. insert; a duplicate idempotency key means "already done"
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

        -- 5. insert shares straight from the JSON
        insert into expense_share(expense_id, user_id, share_amount)
        select p_expense_id, s.user_id, s.amount
        from json_table(p_shares_json, '$[*]'
            columns (user_id number path '$.userId',
                    amount number path '$.amount')
        ) s;
        
    end add_expense;
    
end expense_pkg;
/
show errors
exit;

        

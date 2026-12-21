create or replace package settlement_pkg as
    procedure add_settlement(
        p_group_id in number,
        p_from_user in number,
        p_to_user in number,
        p_amount in number,
        p_idem_key in varchar2,
        p_settlement_id out number,
        p_created out number
    );
end settlement_pkg;
/

create or replace package body settlement_pkg as
-- (paid - share + sent - received) positive means the group owes them
    function member_balance(
        p_group_id in number,
        p_user_id in number
    ) return number is
        v_balance number;
    begin
        select
            (select nvl(sum(amount), 0) from expense
                where group_id = p_group_id and paid_by = p_user_id)
        -   (select nvl(sum(es.share_amount), 0) 
                from expense_share es join expense e on es.expense_id = e.id 
                where e.group_id = p_group_id and es.user_id = p_user_id)
        +   (select nvl(sum(amount), 0) from settlement
                where from_user = p_user_id and group_id = p_group_id)
        -   (select nvl(sum(amount), 0) from settlement
                where to_user = p_user_id and group_id = p_group_id)
        into v_balance
        from dual;
        return v_balance;
    end member_balance;


    procedure assert_member(
        p_group_id in number,
        p_user_id in number,
        p_err_code in number,
        p_err_msg in varchar2
    ) is
        v_count number;
    begin
        select count(*) into v_count
        from group_member
        where group_id = p_group_id and user_id = p_user_id;

        if v_count = 0 then
            raise_application_error(p_err_code, p_err_msg);
        end if;
    end assert_member;

    procedure add_settlement(
        p_group_id in number,
        p_from_user in number,
        p_to_user in number,
        p_amount in number,
        p_idem_key in varchar2,
        p_settlement_id out number,
        p_created out number
    ) is
        v_group_id number;
        v_max number;
    begin
        -- 1. Lock the group: settlements in one group run one at a time
        select id into v_group_id
        from expense_group
        where id = p_group_id
        for update;

        -- 2. Replay? must come before the balance check
        begin
            select id into p_settlement_id
            from settlement
            where group_id = p_group_id and idempotency_key = p_idem_key;

            p_created := 0;
            return;
        exception
            when no_data_found then null;
        end;

        -- 3. Both people must belong to the group
        assert_member(p_group_id, p_from_user, -20011, 'Payer must be in group');
        assert_member(p_group_id, p_to_user, -20012, 'Payee must be in group');

        -- 4. No more than the payer owes OR no more than the payee is owed
        v_max := least(
            -member_balance(p_group_id, p_from_user),
            member_balance(p_group_id, p_to_user)
        );

        if p_amount > v_max then
            raise_application_error(-20013, 'Settlement exceeds what is owed');
        end if;
        
        -- 5. Insert
        insert into settlement(group_id, from_user, to_user, amount, idempotency_key)
        values (p_group_id, p_from_user, p_to_user, p_amount, p_idem_key)
        returning id into p_settlement_id;

        p_created := 1;
    end add_settlement;
        
end settlement_pkg;
/
show errors
exit;

begin;
do $$ declare x text; begin
  select string_agg(n, ', ') into x from (
    select relname::text n from pg_class where relnamespace = 'public'::regnamespace and relname in
      ('user_profiles','members','contribution_transactions','dues_rates','special_contribution_rates','expenses','audit_logs','weekly_tithes')
    union all select typname from pg_type where typnamespace = 'public'::regnamespace and typname = 'app_role'
    union all select proname from pg_proc where pronamespace = 'public'::regnamespace and proname in
      ('my_role','dues_rate_on','check_transaction','check_rate_order','block_change','audit','handle_new_user')
    union all select tgname from pg_trigger where tgrelid = 'auth.users'::regclass and tgname = 'on_auth_user_created') s;
  if x is not null then raise exception 'Migration stopped, nothing changed. Already present: %', x; end if;
end $$;
create type app_role as enum ('pending','admin','treasurer','secretary','viewer');
create table user_profiles (id uuid primary key references auth.users, email text, full_name text, role app_role not null default 'pending');
create table members (
  id uuid primary key default gen_random_uuid(),
  member_no bigint generated always as identity unique,
  full_name text not null check (btrim(full_name) <> ''),
  phone text, gender text, address text, notes text,
  date_joined date not null default current_date,
  active boolean not null default true);
create table contribution_transactions (
  id uuid primary key default gen_random_uuid(),
  member_id uuid references members,
  category text not null check (category in ('tithe','dues','special','sunday_school','other')),
  amount numeric(12,2) not null,
  paid_on date not null default current_date,
  month_for date check (extract(day from month_for) = 1),
  sunday_date date check (extract(dow from sunday_date) = 0),
  payment_method text not null default 'cash',
  description text,
  reverses_id uuid unique references contribution_transactions,
  recorded_by uuid not null default auth.uid() references auth.users,
  created_at timestamptz not null default now(),
  check (case when reverses_id is null then amount > 0 else amount < 0 and btrim(coalesce(description,'')) <> '' end),
  check (category not in ('dues','special') or (member_id is not null and month_for is not null)),
  check (category <> 'tithe' or (member_id is not null and sunday_date is not null)));
create index on contribution_transactions (member_id, category, month_for);
create index on contribution_transactions (sunday_date) where category = 'tithe';

create table dues_rates (
  id bigint generated always as identity primary key,
  amount numeric(12,2) not null check (amount > 0),
  effective_from date unique check (extract(day from effective_from) = 1));
create table special_contribution_rates (like dues_rates including all);
insert into dues_rates(amount, effective_from) values (5, null), (10, null), (20, '2027-01-01');
insert into special_contribution_rates(amount, effective_from) values (20, '2027-01-01');

create table expenses (
  id uuid primary key default gen_random_uuid(),
  spent_on date not null, category text not null, description text not null,
  amount numeric(12,2) not null check (amount > 0),
  payment_method text not null, recipient text,
  recorded_by uuid not null default auth.uid() references auth.users,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  approved_by uuid references auth.users,
  check ((status = 'pending') = (approved_by is null)),
  check (approved_by is distinct from recorded_by));
create table audit_logs (id bigint generated always as identity primary key, table_name text not null,
  action text not null, old_data jsonb, new_data jsonb, actor uuid, db_user text not null default session_user,
  at timestamptz not null default now());

create function my_role() returns app_role language sql stable security definer set search_path = public as
$$ select role from user_profiles where id = auth.uid() $$;

create function dues_rate_on(d date) returns numeric language sql stable set search_path = public as
$$ select amount from dues_rates where effective_from <= d
   and (effective_from = (select max(effective_from) from dues_rates)
        or not exists (select 1 from dues_rates where effective_from is null))
   order by effective_from desc limit 1 $$;

create function check_transaction() returns trigger language plpgsql set search_path = public as $$
declare o contribution_transactions;
begin
  if new.reverses_id is not null then
    select * into o from contribution_transactions where id = new.reverses_id;
    if o.id is null or o.reverses_id is not null then raise exception 'Reversal must reference an original payment'; end if;
    if (new.amount, new.category, new.member_id, new.month_for, new.paid_on, new.sunday_date, new.payment_method)
       is distinct from (-o.amount, o.category, o.member_id, o.month_for, o.paid_on, o.sunday_date, o.payment_method)
    then raise exception 'Reversal must exactly offset the original payment'; end if;
    return new;
  end if;
  if new.category = 'tithe' and new.sunday_date is null then
    new.sunday_date := new.paid_on - extract(dow from new.paid_on)::int;
  end if;
  if new.category in ('dues','special') then
    perform pg_advisory_xact_lock(hashtext(concat(new.member_id, new.category, new.month_for)));
    if exists (select 1 from contribution_transactions t
      where t.member_id = new.member_id and t.category = new.category and t.month_for = new.month_for
        and t.reverses_id is null
        and not exists (select 1 from contribution_transactions r where r.reverses_id = t.id))
    then raise exception 'This month is already paid. Reverse the earlier entry to correct it'; end if;
  end if;
  return new;
end $$;
create trigger check_transaction before insert on contribution_transactions for each row execute function check_transaction();

create function check_rate_order() returns trigger language plpgsql set search_path = public as $$
declare bad boolean;
begin
  perform pg_advisory_xact_lock(hashtext(tg_table_name));
  execute format('select exists (select 1 from %I where (id < $1 and effective_from >= $2) or (id > $1 and effective_from <= $2))', tg_table_name)
    into bad using new.id, new.effective_from;
  if bad then raise exception 'Effective date is out of order with the other rates'; end if;
  return new;
end $$;
create trigger rate_order before insert or update on dues_rates for each row execute function check_rate_order();
create trigger rate_order before insert or update on special_contribution_rates for each row execute function check_rate_order();

create function block_change() returns trigger language plpgsql as
$$ begin raise exception '% on % is not allowed', tg_op, tg_table_name; end $$;
create trigger append_only before update or delete on contribution_transactions for each row execute function block_change();
create trigger append_only before update or delete on audit_logs for each row execute function block_change();

create function audit() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_logs(table_name, action, old_data, new_data, actor)
  values (tg_table_name, tg_op, to_jsonb(old), to_jsonb(new), auth.uid());
  return null;
end $$;

create function handle_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin insert into user_profiles(id, email) values (new.id, new.email); return new; end $$;

create view weekly_tithes with (security_invoker = true) as
  select member_id, date_trunc('month', sunday_date)::date as month,
         (extract(day from sunday_date)::int - 1) / 7 + 1 as sunday_no,
         sunday_date, sum(amount) as total
  from contribution_transactions where category = 'tithe'
  group by member_id, sunday_date having sum(amount) <> 0;

do $$ declare t text; begin
  foreach t in array array['user_profiles','members','contribution_transactions','dues_rates','special_contribution_rates','expenses','audit_logs'] loop
    execute format('alter table %I enable row level security', t);
    execute format('revoke all on %I from public, anon, authenticated', t);
    execute format('grant select on %I to authenticated', t);
    if t <> 'audit_logs' then
      execute format('create trigger audit after insert or update or delete on %I for each row execute function audit()', t);
    end if;
  end loop;
  foreach t in array array['contribution_transactions','expenses'] loop
    execute format('create policy read on %I for select to authenticated using (my_role() in (''admin'',''treasurer'',''secretary'',''viewer''))', t);
  end loop;
  foreach t in array array['members','dues_rates','special_contribution_rates'] loop
    execute format('create policy read on %I for select to authenticated using (my_role() <> ''pending'')', t);
  end loop;
  foreach t in array array['dues_rates','special_contribution_rates'] loop
    execute format('grant insert (amount, effective_from), update (effective_from), delete on %I to authenticated', t);
    execute format('create policy add on %I for insert to authenticated with check (my_role() = ''admin'' and effective_from > current_date)', t);
    execute format('create policy set_date on %I for update to authenticated using (my_role() = ''admin'' and effective_from is null) with check (my_role() = ''admin'' and effective_from is not null)', t);
    execute format('create policy remove_future on %I for delete to authenticated using (my_role() = ''admin'' and effective_from > current_date and id > %s)', t, case t when 'dues_rates' then 3 else 1 end);
  end loop;
end $$;
revoke all on weekly_tithes from public, anon, authenticated;
grant select on weekly_tithes to authenticated;

grant insert (full_name, phone, gender, address, notes, date_joined),
      update (full_name, phone, gender, address, notes, date_joined, active) on members to authenticated;
create policy add on members for insert to authenticated with check (my_role() in ('admin','secretary'));
create policy edit on members for update to authenticated using (my_role() in ('admin','secretary'));
grant insert (member_id, category, amount, paid_on, month_for, sunday_date, payment_method, description, reverses_id)
  on contribution_transactions to authenticated;
create policy add on contribution_transactions for insert to authenticated with check (
  recorded_by = auth.uid() and (my_role() = 'admin' or (my_role() = 'treasurer' and reverses_id is null)));
grant insert (spent_on, category, description, amount, payment_method, recipient), update (status, approved_by) on expenses to authenticated;
create policy add on expenses for insert to authenticated with check (my_role() in ('admin','treasurer') and recorded_by = auth.uid());
create policy decide on expenses for update to authenticated using (my_role() = 'admin' and status = 'pending')
  with check (approved_by = auth.uid() and status <> 'pending');
grant update (full_name, role) on user_profiles to authenticated;
create policy read on user_profiles for select to authenticated using (id = auth.uid() or my_role() = 'admin');
create policy manage on user_profiles for update to authenticated using (my_role() = 'admin' and id <> auth.uid());
create policy read on audit_logs for select to authenticated using (my_role() = 'admin');

revoke execute on function my_role(), dues_rate_on(date), audit(), handle_new_user(), check_transaction(), check_rate_order(), block_change() from public, anon, authenticated;
grant execute on function my_role(), dues_rate_on(date) to authenticated;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();
insert into user_profiles(id, email) select id, email from auth.users;
commit;

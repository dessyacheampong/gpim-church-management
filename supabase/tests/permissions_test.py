"""Throwaway local database only. Stubs Supabase auth and roles. pip install pgserver psycopg2-binary"""
import pgserver, psycopg2, tempfile
c = psycopg2.connect(pgserver.get_server(tempfile.mkdtemp()).get_uri()); c.autocommit = True; q = c.cursor()
q.execute("""create schema auth; create table auth.users(id uuid primary key, email text);
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('test.uid',true),'')::uuid $$;
create role anon; create role authenticated; grant usage on schema auth, public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;""")
q.execute(open('supabase/migrations/20261228000000_foundation.sql').read())
U = {r: f'00000000-0000-0000-0000-00000000000{i}' for i, r in enumerate(['admin','treasurer','secretary','viewer','pending'], 1)}
for r, u in U.items():
    q.execute("insert into auth.users(id) values(%s)", (u,)); q.execute("update user_profiles set role=%s where id=%s", (r, u))
q.execute("insert into members(full_name) values('T') returning id"); m = q.fetchone()[0]
fails = []
def t(role, sql, ok, rows=None):
    q.execute("set test.uid=%s", (U.get(role, ''),)); q.execute("set role " + ('anon' if role == 'anon' else 'authenticated'))
    try:
        q.execute(sql); n = q.rowcount; passed = ok and (rows is None or n == rows)
    except Exception as e:
        passed = not ok
    q.execute("reset role")
    if not passed: fails.append((role, sql))
    t.n = getattr(t, 'n', 0) + 1
tx = f"insert into contribution_transactions(member_id,category,amount,month_for,paid_on) values('{m}','dues',20,'2027-01-01','2027-01-31')"
t('treasurer', tx, True); t('treasurer', tx, False)
for r in ['secretary','viewer','pending','anon']: t(r, tx, False)
q.execute("select id from contribution_transactions"); o = q.fetchone()[0]
def rev(a, d='2027-01-31'): return f"insert into contribution_transactions(member_id,category,amount,month_for,paid_on,reverses_id,description) values('{m}','dues',{a},'2027-01-01','{d}','{o}','wrong')"
t('treasurer', rev(-20), False); t('admin', rev(-5), False); t('admin', rev(-20, '2027-02-01'), False)
t('admin', rev(-20), True); t('admin', rev(-20), False); t('treasurer', tx, True)
for r in U:
    t(r, "update contribution_transactions set amount=1", False); t(r, "delete from contribution_transactions", False)
    t(r, "delete from audit_logs", False); t(r, "delete from members", False)
t('treasurer', "insert into contribution_transactions(category,amount,recorded_by) values('other',1,auth.uid())", False)
t('pending', "select * from members", True, 0); t('anon', "select * from members", False)
t('secretary', "select * from contribution_transactions", True, 3)
t('viewer', "insert into members(full_name) values('x')", False); t('secretary', "insert into members(full_name) values('x')", True)
t('admin', "update user_profiles set role='viewer' where id=auth.uid()", True, 0)
t('treasurer', "update user_profiles set role='admin'", True, 0)
exp = "insert into expenses(spent_on,category,description,amount,payment_method) values(now(),'a','b',5,'cash')"
t('admin', exp, True); t('admin', "update expenses set status='approved', approved_by=auth.uid()", False)
t('treasurer', exp, True)
t('admin', "update expenses set status='approved', approved_by=auth.uid() where recorded_by<>auth.uid()", True, 1)
t('admin', "update expenses set status='rejected', approved_by=auth.uid() where status='approved'", True, 0)
t('admin', "delete from dues_rates where amount=5", True, 0)
for d in ['2027-01-03','2027-01-31']:
    t('treasurer', f"insert into contribution_transactions(member_id,category,amount,paid_on) values('{m}','tithe',9,'{d}')", True)
q.execute("select array_agg(sunday_no order by sunday_no) from weekly_tithes"); assert q.fetchone()[0] == [1, 5]
q.execute("select dues_rate_on('2027-03-01'), dues_rate_on('2020-01-01')"); assert q.fetchone() == (20, None)
t('admin', "insert into dues_rates(amount,effective_from) values(25,'2099-01-01')", True)
t('admin', "delete from dues_rates where amount=25", True, 1)
t('secretary', "select * from expenses", True, 2); t('secretary', exp, False)
t('secretary', "update expenses set status='approved', approved_by=auth.uid()", True, 0)
d = "update dues_rates set effective_from='%s' where amount=%s"
t('admin', d % ('2027-02-01', 5), False); t('admin', d % ('2020-01-01', 10), True)
t('admin', d % ('2021-01-01', 5), False); t('admin', d % ('2019-01-01', 5), True)
t('admin', "delete from dues_rates where amount=20", True, 0)
q.execute("select count(*) from auth.users"); assert q.fetchone()[0] == 5
def atomic(setup, auth_cols='id uuid primary key, email text'):
    x = psycopg2.connect(pgserver.get_server(tempfile.mkdtemp()).get_uri()); x.autocommit = True; k = x.cursor()
    k.execute(f"create schema auth; create table auth.users({auth_cols}); create function auth.uid() returns uuid language sql as 'select null::uuid'; create role anon; create role authenticated;" + setup)
    try: k.execute(open('supabase/migrations/20261228000000_foundation.sql').read()); raise SystemExit('should have failed')
    except psycopg2.Error: k.execute('rollback')
    k.execute("select to_regclass('members'), to_regtype('app_role')"); assert k.fetchone() == (None, None)
    return k
k = atomic("create table public.expenses(note text); insert into public.expenses values('keep');")
k.execute('select note from public.expenses'); assert k.fetchall() == [('keep',)]
atomic('', 'id uuid primary key')  # fails at the last statement
print('rate order, no auto-login, existing-object and late-failure rollback: passed')
q.execute("select count(*) from audit_logs where action='DELETE'"); assert q.fetchone()[0] == 1
print(t.n, 'permission checks,', len(fails), 'failed', fails)

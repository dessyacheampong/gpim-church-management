import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'

const url = import.meta.env.NEXT_PUBLIC_SUPABASE_URL
const key = import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const db = url && key ? createClient(url, key) : null
type Row = Record<string, any> // eslint-disable-line @typescript-eslint/no-explicit-any
const box = 'border rounded px-3 py-2 w-full bg-white text-black'
const btn = 'rounded px-4 py-2 bg-indigo-900 text-white'
const roles = ['pending', 'admin', 'treasurer', 'secretary', 'viewer']
const today = () => new Date().toISOString().slice(0, 10)

function Form({ title, onSave, children }: { title: string; onSave: (v: Record<string, string>) => Promise<boolean>; children: ReactNode }) {
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    if (await onSave(Object.fromEntries(new FormData(form)) as Record<string, string>)) form.reset()
  }
  return <form onSubmit={submit} className="space-y-2"><h2 className="font-semibold">{title}</h2>{children}<button className={btn}>Save</button></form>
}
const Pick = ({ name, items }: { name: string; items: string[] }) =>
  <select className={box} name={name}>{items.map(i => <option key={i} value={i}>{i.replace('_', ' ')}</option>)}</select>
const Input = (p: React.InputHTMLAttributes<HTMLInputElement>) => <input className={box} placeholder={p.name?.replace('_', ' ')} {...p} />

export default function SupabaseApp() {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState('')
  const [d, setD] = useState<Record<string, Row[]>>({})
  const [msg, setMsg] = useState('')
  const uid = session?.user.id
  const admin = role === 'admin'
  const money = admin || role === 'treasurer'
  const registrar = admin || role === 'secretary'

  const load = async () => {
    const { data: r, error } = await db!.rpc('my_role')
    if (error) return setMsg(error.message)
    setRole(r)
    if (r === 'pending') return
    const q = await Promise.all([
      db!.from('members').select('*').order('full_name'),
      db!.from('contribution_transactions').select('*').order('created_at', { ascending: false }).limit(50),
      db!.from('expenses').select('*').order('spent_on', { ascending: false }).limit(50),
      db!.from('dues_rates').select('*').order('id'),
      db!.from('user_profiles').select('*').order('email'),
      db!.from('audit_logs').select('*').order('id', { ascending: false }).limit(20),
    ])
    const failed = q.find(x => x.error)
    if (failed) setMsg(failed.error!.message)
    const [members, payments, expenses, rates, staff, audit] = q.map(x => x.data ?? [])
    setD({ members, payments, expenses, rates, staff, audit })
  }
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { setRole(''); setD({}); if (uid) void load() }, [uid])

  if (!db) return <p className="p-6">Configuration error: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, then redeploy.</p>

  const done = async (run: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await run
    setMsg(error?.message ?? 'Saved.')
    if (!error) await load()
    return !error
  }
  const name = (id: string) => d.members?.find(m => m.id === id)?.full_name ?? 'General'
  const reversed = new Set(d.payments?.map(p => p.reverses_id))
  const reverse = (p: Row) => {
    const description = prompt('Reason for reversal')
    if (!description) return
    const { member_id, category, month_for, paid_on, sunday_date, payment_method } = p
    void done(db.from('contribution_transactions').insert({ member_id, category, month_for, paid_on, sunday_date, payment_method, amount: -p.amount, reverses_id: p.id, description }))
  }

  return (
    <main className="max-w-xl mx-auto p-4 space-y-6">
      <h1 className="text-2xl font-semibold">Gracious Palace International Ministries</h1>
      {msg && <p role="status" className="border-l-4 border-amber-500 pl-3">{msg}</p>}
      {!session ? (
        <Form title="Staff sign in" onSave={async v => { const { error } = await db.auth.signInWithPassword({ email: v.email, password: v.password }); setMsg(error?.message ?? ''); return !error }}>
          <Input name="email" type="email" required /><Input name="password" type="password" required />
        </Form>
      ) : (<>
        <p>Signed in as {role || '…'} · <button className="underline" onClick={() => { setMsg(''); void db.auth.signOut() }}>Sign out</button></p>
        {role === 'pending' && <p>Your account has no access yet. Ask an administrator.</p>}
        {registrar && <Form title="Register or update a member" onSave={v => {
          const row = { full_name: v.full_name, phone: v.phone || null }
          return done(v.id ? db.from('members').update(row).eq('id', v.id) : db.from('members').insert(row))
        }}>
          <select className={box} name="id"><option value="">New member</option>{d.members?.map(m => <option key={m.id} value={m.id}>Update {m.full_name}</option>)}</select>
          <Input name="full_name" required /><Input name="phone" />
        </Form>}
        {money && <>
          <Form title="Record payment" onSave={async v => {
            const monthly = v.category === 'dues' || v.category === 'special'
            if (monthly && !v.month) { setMsg('Choose the month being paid for.'); return false }
            if (!confirm(`Record GH₵${v.amount} (${v.category})?`)) return false
            return done(db.from('contribution_transactions').insert({ member_id: v.member_id || null, category: v.category, amount: Number(v.amount), paid_on: v.paid_on, month_for: monthly ? `${v.month}-01` : null }))
          }}>
            <select className={box} name="member_id"><option value="">No member</option>{d.members?.filter(m => m.active).map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}</select>
            <Pick name="category" items={['tithe', 'dues', 'special', 'sunday_school', 'other']} />
            <Input name="amount" type="number" min="0.01" step="0.01" required />
            <label className="block">Date paid<Input name="paid_on" type="date" defaultValue={today()} required /></label>
            <label className="block">Month (dues and special)<Input name="month" type="month" /></label>
          </Form>
          <Form title="Record expense" onSave={v => done(db.from('expenses').insert({ ...v, amount: Number(v.amount) }))}>
            <Input name="spent_on" type="date" defaultValue={today()} required /><Input name="category" required /><Input name="description" required />
            <Input name="amount" type="number" min="0.01" step="0.01" required /><Pick name="payment_method" items={['cash', 'mobile_money', 'bank']} />
          </Form>
        </>}
        {role && role !== 'pending' && <>
          <section><h2 className="font-semibold">Members</h2><ul>{d.members?.map(m => <li key={m.id} className="border-b py-1">{m.full_name} {m.phone} {!m.active && '(inactive)'}
            {registrar && <button className="underline ml-2" onClick={() => void done(db.from('members').update({ active: !m.active }).eq('id', m.id))}>{m.active ? 'Deactivate' : 'Reactivate'}</button>}</li>)}</ul></section>
          <section><h2 className="font-semibold">Recent payments</h2><ul>{d.payments?.map(p => <li key={p.id} className="border-b py-1">{p.paid_on} · {name(p.member_id)} · {p.category} · GH₵{p.amount}
            {admin && !p.reverses_id && !reversed.has(p.id) && <button className="underline ml-2" onClick={() => reverse(p)}>Reverse</button>}</li>)}</ul></section>
          <section><h2 className="font-semibold">Recent expenses</h2><ul>{d.expenses?.map(x => <li key={x.id} className="border-b py-1">{x.spent_on} · {x.description} · GH₵{x.amount} · {x.status}
            {admin && x.status === 'pending' && x.recorded_by !== uid && ['approved', 'rejected'].map(status =>
              <button key={status} className="underline ml-2" onClick={() => void done(db.from('expenses').update({ status, approved_by: uid }).eq('id', x.id))}>{status === 'approved' ? 'Approve' : 'Reject'}</button>)}</li>)}</ul></section>
        </>}
        {admin && <>
          <section><h2 className="font-semibold">Dues rates</h2>{d.rates?.map(r => <div key={r.id}>GH₵{r.amount}: {r.effective_from ?? <input type="date" className={box} onBlur={e => {
            const date = e.target.value
            if (date && confirm(`Set GH₵${r.amount} from ${date}? This cannot be changed.`)) void done(db.from('dues_rates').update({ effective_from: date }).eq('id', r.id))
          }} />}</div>)}</section>
          <Form title="Create staff account" onSave={async v => {
            const { error } = await db.functions.invoke('create-staff', { body: v })
            setMsg(error ? 'Account not fully created. Check the email, password and function deployment.' : 'Account created.')
            await load(); return !error
          }}>
            <Input name="full_name" required /><Input name="email" type="email" required />
            <Input name="password" type="password" minLength={12} required /><Pick name="new_role" items={roles.slice(1)} />
          </Form>
          <section><h2 className="font-semibold">Staff roles (pending means no access)</h2>{d.staff?.map(s => <label key={s.id} className="block">{s.full_name} {s.email}
            <select className={box} value={s.role} disabled={s.id === uid} onChange={e => void done(db.from('user_profiles').update({ role: e.target.value }).eq('id', s.id))}>{roles.map(r => <option key={r}>{r}</option>)}</select></label>)}</section>
          <section><h2 className="font-semibold">Recent audit entries</h2>{d.audit?.map(a => <div key={a.id}>{a.at.slice(0, 16)} · {a.action} {a.table_name}</div>)}</section>
        </>}
        <Form title="Change my password" onSave={async v => { const { error } = await db.auth.updateUser({ password: v.password }); setMsg(error?.message ?? 'Password changed.'); return !error }}>
          <Input name="password" type="password" minLength={12} required />
        </Form>
      </>)}
    </main>
  )
}

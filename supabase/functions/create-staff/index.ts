import { createClient } from 'npm:@supabase/supabase-js@2'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' }
const reply = (status: number, error?: string) => Response.json({ error }, { status, headers: cors })
const env = (n: string) => Deno.env.get(n)!

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const caller = createClient(env('SUPABASE_URL'), env('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
  const { data: role } = await caller.rpc('my_role')
  if (role !== 'admin') return reply(403, 'Administrators only')
  const { email, password, full_name, new_role } = await req.json()
  if (!email || String(password).length < 12 || !['admin', 'treasurer', 'secretary', 'viewer'].includes(new_role))
    return reply(400, 'Email, a 12+ character password and a valid role are required')
  const service = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
  const { data, error } = await service.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) return reply(400, error.message)
  // Assigned as the caller, so RLS applies and the audit log names the admin
  const { error: e } = await caller.from('user_profiles').update({ role: new_role, full_name }).eq('id', data.user.id)
  return e ? reply(500, 'Account created with no access. Assign its role in the staff list.') : reply(200)
})

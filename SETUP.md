# Setup
The requirements are in INSTRUCTIONS.md. This app stays on Vite; vite.config.ts lets it read the NEXT_PUBLIC_ variables.

1. Supabase > SQL Editor: run supabase/migrations/20261228000000_foundation.sql once. It stops without changes if its objects already exist.
2. Supabase > Authentication: turn off public sign-ups, then add your user.
3. Make yourself admin (SQL Editor):
   update user_profiles set role='admin' where id=(select id from auth.users where email='YOU@EXAMPLE.COM');
4. Local: put the two variables in .env.local, then `npm install && npm run dev`.
5. Commit, push, and let Vercel deploy (framework preset: Vite).

## Not built yet
Profiles, editing/deactivating, registers, expense screens, reversals, user management, dashboard, reports, exports, import.
RLS has not been tested against a live database.

## Two screens
The original app still opens at the site address. The Supabase screens are at /#secure. Enter real member and financial data only there.
Never put a secret or service-role key in a variable starting NEXT_PUBLIC_ or VITE_: both are sent to the browser.

## Staff accounts
- Keep "Allow new users to sign up" off. Registering a church member never creates a login.
- Deploy: `supabase functions deploy create-staff`. Supabase supplies its keys to the function; never add the service-role key to Vercel.
- Create your own account in the dashboard and make yourself admin (step 3). Then add staff at /#secure.
- Give each person their temporary password privately and ask them to change it after signing in (the app does not force this).
- To remove access, set the role to pending. For a forgotten password, reset it in the Supabase dashboard.
- Turn on MFA for your Supabase dashboard account.

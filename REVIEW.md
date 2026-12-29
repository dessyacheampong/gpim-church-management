# Final migration review and test report
Status: not applied to any live project.

## Changes in this round
- Preflight check stops the migration and names existing objects; one transaction covers the rest.
- Rate dates must follow the order GH₵5, GH₵10, GH₵20, then newer rates. Seeded rates cannot be deleted.
- user_profiles stores the sign-in email so admins can identify staff.
- Role-based screens at /#secure, and a create-staff function that checks the caller is an admin.
- Existing RLS rules unchanged apart from the stricter rate deletion.

## Tested on a local Postgres with stand-in Supabase auth and roles
- 58 permission and rule checks: 0 failed.
- Rate order, including out-of-order attempts.
- Adding members creates no login.
- A pre-existing table stops the migration and keeps its data.
- A failure at the final statement leaves no new tables or types.
- The app type-checks and builds.

## Not tested
- The live Supabase API, sign-in and Edge Function runtime.
- create-staff has not been run or type-checked.
- The role screens have not been clicked through in a browser.

## Before approving live execution (on a separate test project)
1. Back up the live database anyway.
2. Run the migration, deploy create-staff, make your admin account.
3. Create one account per role; check each screen and try a forbidden action by direct API request.
4. Confirm public sign-up is refused.

## Known limits
- The original screen at the site address has no login and does not use these rules.
- Lists show the latest 50 payments and expenses and 20 audit entries; no reports yet.
- The screens set historical dates only; adding new future rates or special-contribution rates needs the SQL Editor.
- Service-role key and SQL Editor bypass RLS.

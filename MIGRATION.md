# Migration review: 20261228000000_foundation.sql
Not applied to any live project. It runs in one transaction. It first stops, naming them, if any table, view, type, function or auth trigger it creates already exists. Any later error also rolls everything back. It changes no existing rows.

## Tables
| Object | Purpose |
|---|---|
| user_profiles | One row and role per login. Migration adds a "pending" row for each existing user |
| members | Membership register; deactivate, never delete |
| contribution_transactions | All income; append-only |
| dues_rates | GH₵5 and GH₵10 with blank dates, GH₵20 from 1 Jan 2027 |
| special_contribution_rates | GH₵20 from 1 Jan 2027 |
| expenses | Expense register with approval |
| audit_logs | Old and new values, actor, database user, time |

## Other objects
| Object | Purpose |
|---|---|
| type app_role | pending, admin, treasurer, secretary, viewer |
| view weekly_tithes | Net tithe per member per Sunday, numbered 1 to 5; obeys RLS |
| my_role() | Caller's role, used by policies |
| dues_rate_on(date) | Rate for a month; blank when it cannot be known yet |
| check_transaction() + trigger | Validates reversals and duplicate months; sets the tithe Sunday |
| block_change() + append_only triggers | Stops update/delete on payments and audit logs |
| audit() + audit triggers | Logs insert, update and delete on the six other tables |
| check_rate_order() + rate_order triggers | Keeps rate dates in the order the rates applied |
| handle_new_user() + on_auth_user_created | Adds a pending profile; this trigger sits on auth.users |
| Indexes | Member/category/month, tithe Sunday, plus primary and unique keys |
| Policies and grants | Below. anon has no table access |

## Permissions
| Action | Admin | Treasurer | Secretary | Viewer |
|---|---|---|---|---|
| Read members and rates | Yes | Yes | Yes | Yes |
| Add or edit members | Yes | No | Yes | No |
| Read payments and expenses | Yes | Yes | Yes | Yes |
| Record payments, expenses | Yes | Yes | No | No |
| Reverse payments | Yes | No | No | No |
| Approve expenses (not own) | Yes | No | No | No |
| Set rates, roles; read audit | Yes | No | No | No |

Pending users see only their own profile. Admins cannot change their own role.

## Rules
- Reversal: full amount, same member, category, month, dates and method, reason required, once only. A reversal cannot be reversed.
- Dues and special contributions: one live entry per member per month. To correct or top up, an admin reverses it and the right total is entered again.
- Tithe Sunday: the Sunday on or before the payment date, unless supplied. So Saturday 2 Jan 2027 counts to 27 Dec 2026.
- Historical rates: an admin sets each blank date once. Until both are set, dues_rate_on returns blank for earlier months. Dates must run GH₵5, then GH₵10, then GH₵20; new rates must be later still. Seeded rates cannot be deleted. A wrong past date needs a new reviewed migration.

## Limits
- Tests use stand-ins for Supabase auth and its API roles; they are not a test of the live API.
- The service_role key and SQL Editor bypass RLS. Keep the key secret. A database owner can also disable triggers.
- Not included: receipts, category tables, financial periods, opening balances, adjustments.

## Check on a test Supabase project before live
Sign in as each role and repeat the table above with direct REST requests (publishable key plus that user's token). Also try with no token.

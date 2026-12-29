# GRACIOUS PALACE INTERNATIONAL MINISTRIES

# Church Membership and Financial Management System

## 1. Project Overview

Develop a secure, web-based Church Membership and Financial Management
System for **Gracious Palace International Ministries**.

The system will centralise church membership records, track financial
contributions, record expenses, and generate accurate financial reports.
It must be easy to use, responsive on desktop and mobile devices, and
suitable for the church's administrative and financial operations.

## 2. Existing Project Setup and Infrastructure

The following infrastructure has already been established:

  Component                Platform                   Status
  ------------------------ -------------------------- ---------------------
  Source code repository   GitHub                     Existing repository
  Application hosting      Vercel                     Connected
  Database and backend     Supabase                   Project created
  Supabase project         `gpim-church-management`   Healthy
  Supabase compute         Nano                       Active
  Environment variables    Vercel                     Added

### Application architecture

-   **GitHub** stores and manages the application's source code.
-   **Vercel** builds and hosts the application using the GitHub
    repository.
-   **Supabase** provides PostgreSQL database services, authentication
    and file storage where required.
-   The deployed application communicates with Supabase using the
    configured environment variables.

### Supabase environment variables

These exact environment variable names have already been added to
Vercel:

``` env
NEXT_PUBLIC_SUPABASE_URL=https://nmzogrnlffyyptkazlbx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_FULL_PUBLISHABLE_KEY
```

The placeholder above represents the complete publishable key already
configured in Vercel. Do not replace it with a different key or ask the
administrator to post it in chat.

**Implementation requirements:**

1.  Use these exact variable names throughout the application.
2.  Do not rename them or introduce alternative names without a clear
    technical reason and approval.
3.  Do not hardcode credentials in application source files.
4.  Do not commit `.env.local` or other files containing secrets to
    GitHub.
5.  Never expose a Supabase secret key or database password in frontend
    code.
6.  Confirm that the application reads the environment variables
    correctly.
7.  If an environment variable is missing, show a clear configuration
    error rather than silently failing.

The agent must inspect the existing GitHub repository before making
changes. Do not create a new repository, duplicate the application, or
replace existing working code unnecessarily.

## 3. Recommended Technology Stack

Use the following technologies, subject to inspection of the existing
repository:

-   **Frontend:** Next.js
-   **Programming language:** TypeScript
-   **Styling:** Tailwind CSS
-   **UI components:** Shadcn/UI where appropriate (optional)
-   **Database:** Supabase PostgreSQL
-   **Authentication:** Supabase Auth
-   **Hosting:** Vercel
-   **Version control:** GitHub
-   **Charts:** Recharts
-   **Reports:** Suitable PDF and Excel export libraries

Shadcn is optional, not a prerequisite. The application can use Tailwind
CSS and other suitable components if Shadcn is unavailable or not
configured. Do not change the existing framework or project structure
without first inspecting the repository and explaining why a change is
necessary.

## 4. Main Application Modules

### 4.1 Dashboard

Create an administrative dashboard displaying:

-   Total registered members.
-   Active and inactive members.
-   Total tithes received.
-   Total dues received.
-   Total special contributions.
-   Sunday school offerings.
-   Other contributions.
-   Total expenses.
-   Net financial movement.
-   Recent financial transactions.
-   Outstanding monthly dues.
-   Monthly and yearly financial summaries.

Include appropriate charts for contribution trends, income categories
and expenses.

### 4.2 Membership Management

Create a central membership register.

Each member should have:

-   Unique membership ID.
-   Full name.
-   Phone number.
-   Gender (optional).
-   Date joined.
-   Address (optional).
-   Membership status.
-   Additional notes.

Required functionality:

-   Register new members.
-   Edit member information.
-   Search and filter members.
-   View individual member profiles.
-   Activate or deactivate members.
-   View each member's complete contribution history.

Clicking a member's name should open their profile, showing their dues,
tithes, special contributions and other recorded payments.

### 4.3 Annual Dues Register

Create an annual dues register with:

-   Members displayed as rows.
-   January to December displayed as columns.
-   Each cell representing the member's payment status for that month.
-   Green cells for paid months.
-   Clear indicators for unpaid months.
-   Annual totals for each member.
-   Monthly collection totals.

The register should provide a visual contribution-grid experience
similar to GitHub's contribution calendar.

**Historical and current dues rates:**

  Period                                        Monthly dues
  ------------------------------------------- --------------
  Historical periods at the earlier rate                GH₵5
  Historical periods at the subsequent rate            GH₵10
  2027 onward                                          GH₵20

The system must support historical rates and allow authorised
administrators to configure rates for future periods.

Historical payments must retain their actual recorded values. Changing
the current dues rate must never alter previous financial records. Where
the exact effective dates of historical rates are not yet known, allow
an administrator to configure them rather than guessing.

### 4.4 Tithe Register

Tithes are variable contributions and must not be treated as fixed
monthly payments.

Create a tithe register that supports:

-   Member names.
-   Monthly grouping.
-   Four weekly payment slots per month.
-   An additional fifth Sunday slot when necessary.
-   Multiple transactions where a member makes more than one payment.
-   Individual transaction dates and amounts.
-   Monthly totals.
-   Annual totals.
-   Member-specific tithe history.

Do not assume that every member pays the same tithe amount.

### 4.5 Special Contributions Register

Special contributions are currently set at **GH₵20 per month**.

Create a register with:

-   Members as rows.
-   January to December as columns.
-   Payment status for each month.
-   Green indicators for paid months.
-   Monthly collection totals.
-   Annual totals.
-   Member-specific contribution history.

The amount must be configurable for future changes without modifying
historical transactions.

### 4.6 Sunday School Offerings

Record Sunday school offerings as weekly collections.

Capture:

-   Collection date.
-   Amount received.
-   Recorded by.
-   Notes.

By default, these should be recorded as general church collections
rather than assigned to individual members. Allow optional member-level
attribution if needed.

### 4.7 Other Contributions

Provide a flexible module for recording other church contributions,
including special donations and one-time offerings.

Capture:

-   Contribution category.
-   Contributor (optional).
-   Amount.
-   Date received.
-   Description.
-   Recorded by.

### 4.8 Expense Management

Create an expense register.

Capture:

-   Expense date.
-   Expense category.
-   Description.
-   Amount.
-   Payment method.
-   Recipient or supplier.
-   Recorded by.
-   Approval status.
-   Receipt or supporting document (optional).

Provide functionality to:

-   Add expenses.
-   Edit authorised records.
-   Search and filter expenses.
-   View expense history.
-   Generate expense reports.
-   Upload supporting receipts where appropriate.

### 4.9 Financial Reports

Generate financial reports for:

-   Weekly periods.
-   Monthly periods.
-   Quarterly periods.
-   Annual periods.
-   Custom date ranges.

Reports must separately identify:

-   Tithes.
-   Dues.
-   Special contributions.
-   Sunday school offerings.
-   Other contributions.
-   Total income.
-   Expenses.
-   Net financial movement.

Include opening balances, adjustments and recorded cash balances where
applicable. Do not confuse net financial movement with the actual
available cash balance.

Provide PDF and Excel export functionality.

## 5. Database Design

Use Supabase PostgreSQL as the persistent data store.

Design a properly relational database with appropriate primary keys,
foreign keys, indexes and constraints.

Suggested tables:

1.  `members`
2.  `contribution_categories`
3.  `contribution_transactions`
4.  `dues_rates`
5.  `special_contribution_rates`
6.  `expenses`
7.  `expense_categories`
8.  `financial_periods`
9.  `financial_adjustments`
10. `user_profiles`
11. `audit_logs`

A central contribution transaction table should record all incoming
payments.

Each transaction should contain relevant information such as:

-   Transaction ID.
-   Member ID (nullable for general collections).
-   Contribution category.
-   Amount.
-   Transaction date.
-   Month and year where applicable.
-   Week or Sunday reference where applicable.
-   Payment method.
-   Description.
-   Recorded by.
-   Creation timestamp.

The dues, tithe and special contribution registers should derive their
information from the central transaction records rather than maintaining
disconnected or duplicated payment data.

Historical rates must be stored with effective dates so previous
financial records remain accurate. Use suitable constraints to prevent
invalid amounts and inconsistent records.

## 6. Automated Supabase Database Setup

The AI agent is responsible for creating and configuring the required
database schema in the **existing Supabase project**:

-   Project name: `gpim-church-management`
-   Project URL: `https://nmzogrnlffyyptkazlbx.supabase.co`

The administrator should not have to manually create each table. The
agent should automate schema creation using version-controlled Supabase
SQL migrations.

### Required automated setup

1.  Inspect the existing Supabase project and repository before making
    changes.
2.  Establish an authorised connection to the existing Supabase project
    using a secure migration workflow.
3.  Create all required tables, relationships, indexes, constraints and
    appropriate database types.
4.  Create database functions and triggers where they are genuinely
    needed.
5.  Configure Row Level Security (RLS) policies for all tables
    containing application data.
6.  Configure authentication-related database structures where required.
7.  Add only necessary initial configuration data, such as contribution
    categories and agreed default rates.
8.  Store every schema change as a migration in the GitHub repository.
9.  Apply migrations to the intended Supabase environment and verify
    their success.
10. Ensure migrations can be applied consistently to development and
    production environments.

### Migration and safety requirements

-   Use the existing Supabase project; do not create a second project.
-   Do not drop tables, overwrite records, or modify existing production
    data without explicit approval.
-   Make migrations safe to review and, where practical, safe to rerun.
-   Do not rely on manually created production tables without recording
    the corresponding migration in the repository.
-   Do not place database passwords, Supabase secret keys or
    service-role keys in frontend code, GitHub commits, client-side
    environment variables or public logs.
-   Use an appropriately authorised migration method, such as the
    Supabase CLI linked to the project or a secure database connection.
-   The publishable key configured for the frontend is not sufficient
    authority to perform privileged schema migrations.
-   If the agent cannot access the database with its available tools, it
    must explain the one-time authorisation or SQL execution step
    required. It must not claim that tables or policies were created
    when they were not.
-   Ask for approval before any destructive operation or any action that
    could affect existing data.

### Database verification report

After database setup, provide a report showing:

-   Tables created or confirmed.
-   Relationships and constraints established.
-   Indexes created.
-   RLS policies configured and tested.
-   Database functions and triggers created.
-   Migration files added to GitHub.
-   Migration application status.
-   Any outstanding configuration or authorisation requirements.

The application must use the real Supabase database. Mock data may be
used for clearly labelled development previews, but must not be
presented as saved production data.

## 7. Authentication and Security

Implement secure authentication using Supabase Auth.

Provide role-based access, including:

-   Administrator.
-   Treasurer/Finance Officer.
-   Secretary.
-   Read-only viewer.

Permissions should control who can:

-   Register or modify members.
-   Record contributions.
-   Record expenses.
-   Approve financial records.
-   View financial reports.
-   Manage users and system settings.

Implement Supabase Row Level Security (RLS) policies on all relevant
tables.

Additional requirements:

-   Record important activities in audit logs.
-   Prevent unauthorised access to financial records.
-   Avoid silent deletion of financial transactions.
-   Use reversal or correction entries where appropriate.
-   Validate amounts and required fields.
-   Protect sensitive credentials.
-   Implement appropriate backup and recovery procedures.

Do not assume that hiding a button in the frontend provides database
security. Enforce permissions at the database level.

## 8. Application Interface

The application should have a clean, professional church administration
interface.

Main navigation:

-   Dashboard
-   Members
-   Dues
-   Tithes
-   Special Contributions
-   Sunday School
-   Other Contributions
-   Expenses
-   Financial Reports
-   User Management
-   Settings

The interface should:

-   Be responsive.
-   Have clear navigation.
-   Use readable tables.
-   Include search and filtering.
-   Provide clear payment status indicators.
-   Support confirmation prompts for important financial actions.
-   Display meaningful success and error messages.

## 9. Historical Data and Configuration

The application should support importing existing membership and
financial records.

Provide suitable CSV or Excel import templates.

Allow authorised administrators to configure:

-   Monthly dues rates.
-   Special contribution rates.
-   Contribution categories.
-   Expense categories.
-   Financial reporting periods.
-   User roles and permissions.

Do not overwrite historical transactions when settings change. Validate
imported records and provide an import summary, including rejected rows
and reasons.

## 10. Deployment and Development Workflow

Use the existing GitHub repository as the source of truth.

Expected workflow:

1.  Inspect the current repository and understand its structure.
2.  Review existing application code and identify missing functionality.
3.  Verify the Supabase connection using the exact configured
    environment variable names.
4.  Implement database migrations and Supabase integration.
5.  Configure and test Supabase authentication.
6.  Implement database security and RLS policies.
7.  Develop the application modules progressively.
8.  Test locally or through an appropriate preview environment.
9.  Commit and push changes to GitHub.
10. Allow Vercel to build and deploy the application.
11. Verify the production deployment and database connectivity.

The Vercel environment variables are already configured. If the agent
discovers they are missing from a deployment environment, it should
report this clearly rather than silently changing variable names.

Use Supabase migrations to manage database schema changes. Do not use
browser local storage or the Vercel filesystem as the primary store for
membership or financial data.

## 11. Development Instructions for the AI Agent

Work incrementally and preserve existing working functionality.

### Before making changes

-   Inspect the repository and its current branch.
-   Identify the existing framework and application structure.
-   Check whether Supabase integration already exists.
-   Check whether authentication is already implemented.
-   Check whether migrations or database tables already exist.
-   Identify missing dependencies and configuration.
-   Avoid duplicating existing functionality.

### During implementation

-   Use the exact environment variables:
    -   `NEXT_PUBLIC_SUPABASE_URL`
    -   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
-   Use the Supabase JavaScript client and appropriate SSR integration
    for Next.js, if Next.js is the existing framework.
-   Keep server-side and browser-side Supabase clients configured
    correctly.
-   Use migrations for database schema changes.
-   Implement and test RLS policies before exposing financial data.
-   Keep financial calculations consistent and auditable.
-   Do not use browser local storage or the Vercel filesystem as the
    primary database.
-   Do not use mock data as a substitute for real database integration
    in production.
-   Do not claim a feature is complete until it has been tested.

### After each major development phase

Provide a short report containing:

1.  What was implemented.
2.  Files created or modified.
3.  Database changes made.
4.  Migrations applied and their status.
5.  Tests performed and results.
6.  Outstanding issues or required administrator actions.
7.  The next recommended development step.

Do not attempt to implement the entire application in one uncontrolled
change. Build, test and validate each module progressively.

## 12. Project Phases

### Phase 1 -- Foundation

-   Inspect existing repository.
-   Verify Supabase connection.
-   Configure database structure through migrations.
-   Set up authentication and user roles.
-   Implement and test RLS.
-   Confirm the Vercel deployment can connect to Supabase.

### Phase 2 -- Membership

-   Member registration.
-   Member listing.
-   Member profiles.
-   Search and filtering.

### Phase 3 -- Contributions

-   Dues register.
-   Tithe register.
-   Special contributions.
-   Sunday school offerings.
-   Other contributions.

### Phase 4 -- Financial Management

-   Expense register.
-   Financial adjustments.
-   Income and expenditure calculations.

### Phase 5 -- Reporting

-   Dashboard.
-   Monthly and annual reports.
-   Charts.
-   PDF and Excel exports.

### Phase 6 -- Testing and Deployment

-   Security testing.
-   Data validation.
-   Financial calculation verification.
-   User acceptance testing.
-   Production deployment and backup verification.

## 13. Acceptance Criteria

The project will be considered ready when:

-   Administrators can securely log in.
-   Members can be registered and managed.
-   Individual member profiles display complete contribution histories.
-   Dues payments are tracked monthly.
-   Tithes can be recorded weekly with variable amounts.
-   Special contributions are tracked monthly.
-   Sunday school offerings and other collections can be recorded.
-   Expenses can be recorded and reported.
-   Financial reports produce accurate figures.
-   Historical rates and payments remain intact.
-   User permissions are enforced.
-   Database security policies are active and tested.
-   Required database objects are created in the existing Supabase
    project through version-controlled migrations.
-   The application works on desktop and mobile.
-   The application is deployed successfully through Vercel.
-   Data persists in Supabase across sessions and deployments.

## 14. Overall Objective

Deliver a reliable, secure and easy-to-use financial and membership
management platform for **Gracious Palace International Ministries**,
with accurate records, transparent financial reporting and a
maintainable architecture.

The AI agent must work with the existing GitHub repository, existing
Vercel project and existing Supabase project. It must verify the current
state before making changes, automate database setup through migrations
where authorised, and clearly report any action that requires
administrator approval.

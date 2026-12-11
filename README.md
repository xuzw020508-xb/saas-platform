# Northstar

Northstar is a multi-tenant CRM and order-finance SaaS built with Next.js 15, React 19, TypeScript, Supabase Auth, and PostgreSQL Row Level Security.

## Product capabilities

- Email/password authentication and automatic first-workspace provisioning.
- Organization membership and role-based access (owner, admin, marketing, sales manager, sales, finance, analyst).
- Customer records, source attribution, follow-up history, and customer profiles.
- Order creation, status management, and order-level cost capture.
- Payment, refund, and chargeback ledger with currency validation, refund-balance protection, and atomic audit logging.
- Finance summaries by currency, with no implicit foreign-exchange conversion.
- Team role management, organization settings, and audit history.

## Local development

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and provide the Supabase project URL and publishable/anon key.
4. Run `npm run dev`.

Available scripts: `npm run dev`, `npm run build`, `npm run start`, and `npm run lint`.

## Environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_APP_URL`

Never expose a Supabase service-role key in browser code or commit secrets.

## Database and migrations

The production database uses the organization-scoped CRM schema: `profiles`, `organizations`, `organization_members`, `customers`, `customer_touchpoints`, `orders`, `payment_transactions`, `order_costs`, and `audit_logs`. All business tables have Row Level Security enabled.

The former `supabase/schema.sql` starter file described an unrelated workspaces/projects/tasks model. It has been retired to prevent accidental execution against the production project; its original contents are archived as `supabase/legacy-workspace-schema.sql`.

Production migrations are currently recorded in the linked Supabase project's migration history. Before recreating the database in another project, export and review the complete current schema and migration history; do not apply the legacy archive.

## Deployment

The GitHub main branch is connected to the Vercel production project. Configure the three public environment variables above for the appropriate Vercel environments. Configure Supabase Auth Site URL and allowed redirect URLs to match the deployed application.

## Billing

Stripe/payment collection integration is not configured. The current finance ledger records manually entered transactions; selecting Stripe as a payment method is a classification label only and does not charge a card or connect a Stripe account.

## Operational notes

- Refunds and chargebacks are limited to the remaining settled payment amount for the same order and currency.
- Financial transactions and cost records are append-only for authenticated application users; corrections should be recorded as new ledger entries rather than editing historical rows.
- Financial writes and their audit records are committed atomically.
- Finance totals are bounded by the recent records loaded by the dashboard and do not perform currency conversion.
- Supabase currently reports leaked-password protection disabled and four existing SECURITY DEFINER helper functions exposed to authenticated users. Those helpers are used by current RLS and workspace provisioning flows; do not revoke their execution without a reviewed migration.

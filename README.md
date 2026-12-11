# Northstar SaaS Platform

A Next.js 15 App Router SaaS foundation with Supabase authentication and a workspace/project/task data model.

## Stack
- Next.js 15, React 19, TypeScript
- Supabase Auth + Postgres + Row Level Security
- Responsive landing page, signup/login, protected dashboard

## Local development
1. Install Node.js 20.9+.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and fill in the Supabase project URL and anon/publishable key.
4. In Supabase SQL Editor, run `supabase/schema.sql`.
5. Run `npm run dev`.

## Environment variables
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Supabase anon/publishable key
- `SUPABASE_SERVICE_ROLE_KEY`: server-only secret; never expose in browser code
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`: reserved for billing integration
- `NEXT_PUBLIC_APP_URL`: deployed app URL

## Deployment
Import this repository into Vercel, configure the environment variables for Preview and Production, then deploy. Configure the Supabase Auth site URL and redirect URLs to the deployed domain.

## Current scope
The initial foundation includes a public marketing page, Supabase email/password auth, a protected dashboard and SQL schema for workspaces, members, projects and tasks. Billing, invitations, full project/task CRUD, email delivery, audit logging and production hardening remain follow-on implementation work. No secrets are committed.

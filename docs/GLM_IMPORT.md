# GLM review — what is worth importing

Reviewed files in `/Users/jackobito/Desktop/campus-docs/glm`.

## Imported

- **Money must not be ambiguous.** The GLM notes propose storing integer paise. This codebase keeps PostgreSQL `numeric(10,2)`, which is exact at 2-decimal currency precision, and now additionally rejects zero/negative payment rows via `0005_integrity.sql`. If we ever move wallets/ledger invariants deeper into the app, store integer minor units end-to-end rather than mixing `number` floats with DB decimals.
- **Payment log is not optional.** Already implemented; retained and hardened.
- **Seed data must be complete enough to test flows.** `supabase/seed.sql` covers divisions, batches and subjects; `supabase/tests/test_seed.sql` creates auth fixtures and assignments.
- **Indexes and constraints matter before UI polish.** Added in migrations.
- **Secrets never belong in source control.** Added `scripts/check-secrets.sh` for release checks.

## Explicitly rejected

- Next.js + Drizzle + Neon + Cloudflare R2 + custom bcrypt/JWT auth. The selected architecture is Expo + React Native Web + Supabase; custom auth would duplicate password reset, rate limiting, session revocation and audit work poorly.
- `passwordHash`/bcrypt seed data and default passwords such as `password`.
- `payments.memberId` referencing `users`; the app references `print_job_members.id`, which keeps job/member integrity.
- `R2_PUBLIC_URL` or direct public file access. All student files stay private and use signed URLs.
- `BooleanEnum` / “boolean as enum” workaround; native boolean checks are correct.
- Inverted `relations()` examples and self-referential join mistakes.
- Shadcn/Radix/Recharts as mandatory additions; no unrequested UI dependency or chart package is introduced.
- `npm run db:seed` with hard-coded weak credentials; seed uses demo/fake data and no real passwords.
- `npx drizzle-kit push` as the deployment path; Supabase migrations are ordered and tested with `scripts/test-rls.sh` instead.

## Still unresolved

- Snap2Doc API availability and credentials.
- Real college domain and email SMTP/OTP configuration.
- College approval for privacy notice before real student data.

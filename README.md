# Campus App

One Expo + React Native codebase for web, Android and iPhone. Web is the first pilot platform; native builds reuse the same screens and Supabase backend.

## Stack
- **App:** Expo SDK 58, Expo Router, TypeScript strict, React Native Web, NativeWind/Tailwind, Zustand
- **Backend:** Supabase (PostgreSQL, Auth email OTP, Storage, Realtime, Edge Functions)
- **Testing:** Vitest; local PostgreSQL RLS harness via `scripts/test-rls.sh`
- **Print:** Snap2Doc behind manual fallback until API credentials exist
- **Payments:** UPI deep link or cash; no payment gateway in v1

## What is implemented
- College-email OTP sign-in with allowlisted domains (`allowed_email_domains`; `example.edu` placeholder until configured)
- Onboarding to division/batch; admin-only role and audience management
- Timetable Today/Week view with division/batch visibility and staff posting permissions
- Announcements and in-app notifications
- Notes boards with upload, approval queue, search, tags and signed-file access
- Group printing with equal/per-page split, UPI/cash, partial payments, leader/collector/CR confirmation and audit log
- Doubts with lecturer answers; anonymous feedback (no identifiers stored)
- Demo mode for local review without a Supabase project

## Quick start
```bash
npm install
cp .env.example .env.local
npm run web        # or: npm start
```
For a zero-backend review, keep `EXPO_PUBLIC_DEMO_MODE=true` and use the demo accounts on the login screen:

| Button | Person | Role | What you can try |
| --- | --- | --- | --- |
| Continue as Aarav | Aarav Shah | Student | View timetable, upload notes, join a print job, pay UPI/cash |
| Continue as Neha | Neha Kulkarni | CR | Approve notes, lead print jobs, post announcements |
| Continue as Dr. Arjun | Dr. Arjun Rao | Lecturer | Post timetable changes, answer doubts |
| Continue as Kavita | Ms. Kavita Iyer | Practical lecturer | Practical batch notes and print approvals |
| Continue as Priya | Priya Menon | Admin | Manage divisions, batches, audiences and roles |

Demo state is stored in the browser under `campus-app-demo-state-v2`; clear site data to reset it.

## Design system
Tokens come from `DESIGN.md` (installed with `npx getdesign@latest add mobbin`) and are mapped to React Native in `constants/theme.ts`:

- Gallery-white canvas, near-black ink, hairline card separation, no drop shadows
- One electric-blue accent for decisions; status green/amber/red only for payment and approval state
- Stadium-pill controls, 24px content cards, 16px inputs and media tiles
- Light and dark themes; dark flips ink and canvas while keeping the same radii and spacing
- Responsive: bottom tabs below 768px, fixed sidebar and 1120px max content width at and above 768px

## Configure Supabase (pilot)
1. Create a dev Supabase project.
2. Run migrations in order from `supabase/migrations/0001_schema.sql` through `0004_storage.sql`.
3. Run `supabase/seed.sql` for divisions/batches/subjects.
4. In Auth settings, enable email OTP and add your web URL to Redirect URLs (and `campusapp://` for native dev builds).
5. Replace `example.edu` in `public.allowed_email_domains` with the real college domain:
   ```sql
   insert into public.allowed_email_domains(domain, enabled)
   values ('your-college.edu', true)
   on conflict (domain) do update set enabled = true;
   delete from public.allowed_email_domains where domain = 'example.edu';
   ```
6. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`; keep demo mode off.
7. Never put `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, or Snap2Doc keys in `EXPO_PUBLIC_*` variables.

## Verify
```bash
npm run typecheck
npm test
scripts/test-rls.sh   # needs local PostgreSQL; uses a temporary cluster
scripts/check-secrets.sh
npm run build:web     # static export for Vercel/Netlify
```

## Docs
- `docs/DISCOVERY.md` — meetings/search results and requirements
- `docs/AUDIT.md` — spec findings and fixes
- `docs/DESIGN_BRIEF.md` — reference direction and tokens
- `docs/ARCHITECTURE.md` / `docs/NAVIGATION.md` / `docs/ROADMAP.md` / `docs/DEPLOYMENT.md`
- `docs/GLM_IMPORT.md` — what was accepted/rejected from GLM notes
- `supabase/migrations/` — schema, RLS, RPCs, storage policies

## Status checklist
- [x] Phase 1 Auth, roles, divisions, batches
- [x] Phase 2 Timetable and alerts
- [x] Phase 3 Documents and approvals
- [x] Phase 4 Group print and payments
- [x] Phase 5 Doubts, anonymous feedback, polish
- [ ] Phase 6 Store release (needs college approval, real domain, device QA, accounts)

## Known limits (pilot)
- `example.edu` is a placeholder; the real college domain must be seeded into `public.allowed_email_domains`
- Auth, Storage and Realtime are written and tested only against the local migration/RLS harness, not a hosted project
- Snap2Doc print integration falls back to a manual, prefilled path until the API credentials exist
- Printing files are not deleted on a schedule yet; closed jobs and proofs stay in Storage
- No payment gateway: UPI deep links and cash are recorded manually with CR/collector confirmation
- Native push notifications are not wired; notifications are in-app only

## Deploy (web)
```bash
npm run build:web      # static export to dist/
npx vercel --prod      # or drag dist/ into Netlify
```
Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the host's environment and turn demo mode off for a real pilot.

## Repository
Public mirror of the Campus App pilot: Expo Router screens in `app/`, shared UI in `components/`, Supabase schema/RLS/RPCs in `supabase/`, design tokens in `constants/` and `DESIGN.md`.

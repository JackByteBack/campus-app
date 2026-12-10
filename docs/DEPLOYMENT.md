# Deployment

## Web pilot
```bash
npm run build:web
```
Deploy `dist/` to Vercel or Netlify. Set:
- `EXPO_PUBLIC_SUPABASE_URL`
- `EXPO_PUBLIC_SUPABASE_ANON_KEY`
- `EXPO_PUBLIC_DEMO_MODE=false` (or unset)

Never set service-role keys in the site. Configure your domain in Supabase Auth redirect URLs.

## Android / iPhone
```bash
npm i -g eas-cli
eas login
eas build --platform android --profile production
eas submit --platform android
eas build --platform ios --profile production
eas submit --platform ios
```
Requires Google Play and Apple Developer accounts. Use internal testing/TestFlight first.

## Backend
- Create separate dev and production Supabase projects.
- Run migrations in filename order, then `supabase/seed.sql`.
- Replace `example.edu` in `allowed_email_domains` with the real college domain.
- Enable email OTP; configure college SMTP if required.
- Buckets `documents`, `print-files`, `proofs` are created as private by migration.
- Set Auth rate limits and email templates; add error monitoring (e.g. Sentry free tier) before pilot.

## Backups and restore
- Before creating the production project, document restore ownership.
- During pilot, run weekly `pg_dump` and store it encrypted outside the laptop.
- Before campus-wide rollout, upgrade to a Supabase plan with point-in-time recovery or implement scheduled logical backups and test one restore into a staging project.

## Before release checklist
- [ ] Real college email domain allowlisted; `example.edu` removed
- [ ] College approval and linkable privacy notice (`/privacy`) published
- [ ] RLS/policy checks pass (`scripts/test-rls.sh`)
- [ ] Pilot with ~30 real students completed; fake test data only before approval
- [ ] Signed URLs verified; expired links fail
- [ ] Closed print files/proofs deletion job scheduled
- [ ] Tested on a low-end Android phone and a small iPhone
- [ ] App icon, splash, screenshots, store listings
- [ ] Error monitoring and admin audit log review process

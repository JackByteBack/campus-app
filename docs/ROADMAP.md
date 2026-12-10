# Build roadmap

## Phase 0: Setup ✅
Expo/TypeScript project, Supabase migrations, theme, env example, RLS harness, docs.

## Phase 1: Auth and structure ✅
College OTP, allowlisted domain, profiles, roles, onboarding, admin screens for divisions/batches/subjects/users.

## Phase 2: Timetable and alerts ✅
Slots, division/batch visibility, lecturer post flow, announcement notifications, realtime-capable in-app bell.

## Phase 3: Documents ✅
Upload, boards, tags, pending→approved flow, Notes board search/filter.

## Phase 4: Print and payments ✅
Print requests, equal/per-page split, UPI/cash, partial payments, collector dashboard, audit log, Snap2Doc manual fallback.

## Phase 5: Doubts and feedback ✅
Doubt posts with lecturer answers, anonymous feedback, admin summary count, polish and accessibility labels.

## Phase 6: Test and release 🟡
- [ ] Configure real college domain and SMTP/OTP in dev Supabase
- [ ] College privacy approval; publish `/privacy`
- [ ] Pilot with ~30 students; measure posting accuracy, approval turnaround, print collection completion
- [ ] Fix pilot issues; verify low-end Android and iPhone
- [ ] Enable scheduled deletion for closed print files/proofs
- [ ] Store listings and release

## Rule
Do not start the next phase until the current one works with real users. Reorder Phase 5 only if the survey’s “most important ONE” answers demand it.

## Risks
- Snap2Doc API unknown — manual fallback shipped; enable API only after credentials and sandbox testing.
- Privacy/college approval — blocker for real student data, not for demo review.
- Store review and Apple account timing — start early.

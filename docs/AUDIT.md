# Campus App — spec audit and fixes

Status: implemented in this repository. Verified by `npm run typecheck`, `npm test`, and `scripts/test-rls.sh` on a local PostgreSQL harness with a mocked Supabase Auth schema.

## Findings

1. **RLS was incomplete**
   - Starter policies covered only some tables; divisions, batches, subjects, assignments, boards, tags, payment log, push tokens and audit log had no effective policy design.
   - Fix: `supabase/migrations/0002_policies.sql` enables RLS on every application table, adds minimal public profile view, and routes money-moving/state-changing actions through security-definer RPCs.

2. **Password/JWT design in the brain files was not appropriate for the chosen stack**
   - Rejected custom bcrypt/JWT auth. Implemented Supabase email OTP/magic link, with a college-domain allowlist table checked by `handle_new_user` before a profile is created.
   - No passwords, password hashes or JWT secrets are stored in the client.

3. **Notification flow was only a diagram**
   - Fix: SQL triggers create in-app notifications for announcements and timetable changes. Realtime can push them to open clients; native push remains a deployment follow-up and is not faked in web builds.

4. **Payment confirmation was too broad / underspecified**
   - Fix: members submit their own payment via `submit_payment`; confirmation/rejection only via `confirm_payment`, which rejects self-confirmation and allows leader, collector, same-division CR or admin to act as designed. Every action writes `payment_log`.
   - Partial payments are supported by summing confirmed rows and checking against the member's owed amount.

5. **Schema integrity and indexing were missing**
   - Fix: unique constraints, foreign keys, checks, indexes and `updated_at` triggers in `0001_schema.sql`; batch/division consistency triggers for profiles, slots and announcements.

6. **Document boards, tags and search were absent despite being in scope**
   - Fix: `boards`, `tags`, `document_tags`, and a generated `search_vector` on document titles with a GIN index.

7. **Private file access was undefined**
   - Fix: private buckets `documents`, `print-files`, `proofs`; 5–10 MB limits and MIME allowlists; storage policies require division path prefixes and signed URLs. Client uploads use `${division_id}/...` paths and never expose bucket names in public links.

8. **Profile privacy leaked or blocked legitimate use**
   - Fix: direct `profiles` select is self/admin only. `public_profiles` exposes only id, name, role, division and batch for same-division discovery. Collector UPI is exposed only through `job_collector_upi` for users who can view that print job.

9. **Announcement lecturers could target anyone**
   - Fix: `can_post_to_audience` allows admins, theory lecturers for division-wide theory posts, and practical lecturers only for their assigned practical batches. Tested in `scripts/test-rls.sh`.

10. **Anonymous feedback risked identifiers**
    - Fix: `feedback` has no user id, IP, cookie or device column. Students cannot read feedback; admins can. College approval/privacy notice is still required before collecting real submissions.

11. **Auditability required more than payment_log**
    - Fix: generic `audit_log` for admin-sensitive actions and profile/onboarding/review changes. Read access is admin-only. `log_audit` is not executable by ordinary clients.

12. **Operational safeguards were documented but not implemented**
    - Fix: backup/exit-plan notes in `docs/DEPLOYMENT.md`, privacy notice at `/privacy`, weak-network copy, accessible controls, keyboard-friendly web controls, and fake seed data only.

## Known limits / still required before real students

- Configure the real college domain in `allowed_email_domains` (currently `example.edu` placeholder).
- Create a Supabase dev project and run migrations + seed; this workstation has no Supabase service/Docker, so hosted Auth/Storage/Realtime were not integration-tested.
- Replace `example.edu` with the real domain and get college approval for the privacy notice.
- Set Supabase Auth OTP rate limits and email template in the dashboard; add custom SMTP if the college requires it.
- Enable scheduled deletion of closed print files/proofs (`pg_cron` or Edge Function) before production; SQL tracks `closed_at`/`files_deleted_at` but no scheduler is deployed by this repo.
- Formal malware scanning is not included. Approval before publication is the gate; add ClamAV/VirusTotal only if the college requires it and accepts sending files to that service.
- Native push (Expo Push / Web Push) is not enabled in the web pilot. In-app realtime notifications are implemented; push wiring should be done with pilot device testing.
- Verify on low-end Android and a small iPhone before store release.

## Verification

- `npm run typecheck` ✅
- `npm test` ✅ (7 tests)
- `scripts/test-rls.sh` ✅ (creates temporary PostgreSQL cluster; RLS checks pass)
- `npm run build:web` — see README/DEPLOYMENT for release export.

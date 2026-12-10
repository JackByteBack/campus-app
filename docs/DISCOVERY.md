# Campus App — discovery notes

## Meetings searched

Wispr Flow was searched with these keywords only: `campus`, `college`, `class`, `timetable`, `notes`, `print`, `pilot`.

Result: **no matching meetings were found**. No meeting content was read, quoted or committed. Discovery therefore uses the repository briefs only, and this document should be updated after the pilot interviews.

## Requirements used for the build

- Web-first pilot for TCET BCA students; same Expo codebase should later serve Android/iPhone.
- College email identity only; no password auth.
- Division/batch hierarchy: Department → Year → Division → Batch.
- Theory slots are division-wide; practical slots are batch-specific.
- Announcements and timetable changes must reach the right audience only.
- Documents require CR/lecturer approval before they are visible to the audience.
- Group printing supports equal and per-page splits, UPI/cash, partial payments and leader/collector confirmation.
- Anonymous feedback must not store identifiers.
- Weak-network classrooms: cache important reads and show stale state rather than failing hard.

## Pilot risks

- Real college email domain and Supabase Auth SMTP are not configured in this repo.
- Privacy policy/college approval is required before collecting real student data.
- Snap2Doc API availability is unknown; the app uses a manual fallback link until credentials exist.
- A 30-user pilot should run one phase at a time; do not roll out all features to everyone on day one.

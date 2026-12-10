# Architecture

## Layers
```
CLIENTS         Android app | iPhone app | Web browser   (one Expo codebase)
                       |
API / AUTH      Supabase Auth email OTP + PostgREST + Row Level Security
                       |
SERVICES        Timetable | Announcements | Documents | Print+Pay | Doubts | Feedback
                       |
DATA            PostgreSQL | Private Storage buckets | Snap2Doc (manual fallback)
```

## Key data flows

### Timetable / announcement notification
1. Lecturer posts a change or announcement for a division/batch.
2. RLS checks that the poster has an assignment matching the audience.
3. A trigger inserts in-app `notifications` rows for matching profiles.
4. Open clients receive them through Supabase Realtime; native push is a later pilot step.

### Document upload and approval
1. Student picks a file; it is uploaded to private `documents/{division}/{user}/{file}`.
2. Row is saved as `pending`; only uploader and approvers can see it.
3. CR/lecturer approves/rejects through `review_document`; self-approval is rejected.
4. Approved files appear in Notes boards for the audience; signed URLs expire in 5 minutes.

### Group print and payment
1. Leader creates a print job and member split (equal or per-page).
2. Snap2Doc is optional: use the manual fallback link until API credentials exist.
3. Leader confirms price; collector marks picked up; job closes after collection.
4. Members submit UPI/cash payments; only leader, collector, same-division CR or admin can confirm/reject.
5. Every submission/confirmation/rejection writes `payment_log`; `audit_log` records admin-sensitive actions.

## Security rules
- RLS is enabled on every application table; storage is private with division-prefixed paths.
- Anonymous feedback has no user id, IP, cookie or device identifier stored.
- College domain allowlist runs before profile creation (`handle_new_user`).
- Members never confirm their own payments; confirmation is server-side via RPCs.
- Print files/proofs are tracked for deletion after close; scheduled deletion must be enabled before production.

## Offline and performance
- Zustand persists the demo dataset; remote clients should reconnect and refresh.
- Timetable screens show cached data with weak-network guidance.
- Documents are paginated by search/filter client-side for pilot scale; add server-side pagination when boards grow.

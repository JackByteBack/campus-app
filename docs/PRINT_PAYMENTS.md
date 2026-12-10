# Group print and payments

## Roles in a request
- **Leader:** creates the request, chooses split mode, sees the payment dashboard.
- **Collector:** the one student who picks up prints and can confirm cash.
- **Members:** pay their share.

## Print status
draft > sent_to_shop > confirmed (price set) > ready > collected > closed

## Cost split
- **Equal:** total / members
- **Per student:** each member's pages x rate
Leader approves the shop's final price before printing starts.

## Payment methods
- **UPI:** open upi://pay?pa=<collector_upi>&pn=<name>&am=<amount>&cu=INR&tn=<note>, then member adds transaction ID or screenshot.
- **Cash:** member picks Cash, collector taps Received.

## Payment status
pending > awaiting_check (UPI proof added) | cash_promised > confirmed | rejected

## Leader dashboard
- Summary: "Rs 840 of Rs 1,200 collected, 7 of 10 paid"
- Per member: badge, method, Confirm, Reject, Mark cash received, Remind
- Filter: Pending only. Button: Remind all pending.
- Partial payments supported.

## Snap2Doc integration
Edge Function snap2doc-order:
```
POST {SNAP2DOC_URL}/api/print-orders
{ file_url, copies, color, pickup_name, campus_job_id }
```
Snap2Doc calls back `POST /functions/v1/snap2doc-webhook` with { campus_job_id, status, price }.
Until Snap2Doc has this endpoint, use the fallback: open Snap2Doc with prefilled details and upload manually.
Store the shared secret in Supabase secrets, never in the app.

## Safeguards
- Only leader/CR creates requests; members cannot confirm themselves.
- Audit log in payment_log (who, when, how much).
- Delete files and proofs after closing.

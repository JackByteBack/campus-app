# Navigation

## Principle
One route tree, two layouts. Phones use the bottom tab bar; wide screens use a fixed left sidebar (web/tablet ≥900 px). Deep links map to Expo Router paths and web URLs.

## Student
Tabs: Home | Today | Notes | Print | Profile

## Lecturer / Practical lecturer
Sidebar adds Approvals and Post update. Practical lecturers can post only assigned practical batches; theory lecturers post division-wide theory updates.

## Class Rep
Student navigation plus Approvals and payment/print controls for their division.

## Admin / HOD
Sidebar adds Administration for divisions, batches, subjects and users. Reports/feedback summary are in Admin; raw feedback bodies remain admin-only.

## Web layout
```
+----------+---------------------------+
| Sidebar  |  Page content (max 1120)  |
| Home     |  cards / tables / forms   |
| Timetable|                           |
| Notes    |                           |
| Print    |                           |
+----------+---------------------------+
```

## Screen flow
```
Login → Onboarding → Home
Home → Card → Detail
Home → Quick actions → Upload | Doubt | Print | Feedback
Print → New request → Status → Payments (leader/CR) / Pay (member)
Staff → Post update → choose target → send
Staff → Approvals → Approve / Reject
Admin → Administration → Users / Divisions / Batches / Subjects
```

## Deep links
- `campusapp://print/<id>` and `/print/<id>` on web
- Notification taps open the target route when a link is present

## Rules
- Role guard in the root layout redirects unauthenticated users to login and onboarded users to Home.
- RoleGate/conditional sidebar hides unavailable staff/admin links; RLS enforces the same in the database.
- Back returns to previous context; it never routes through login after sign-in.

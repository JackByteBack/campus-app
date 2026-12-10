# Folder structure

```
campus-app/
├── app/                         Expo Router (file = screen = URL)
│   ├── (auth)/login.tsx         college OTP + demo accounts
│   ├── (auth)/onboarding.tsx    division/batch/UPI setup
│   ├── (tabs)/                  Home, Timetable, Notes, Print, Profile
│   ├── notes/upload.tsx         upload flow
│   ├── notes/[id].tsx           document detail/review
│   ├── print/new.tsx            group print creation
│   ├── print/[id].tsx           status, member shares, payment entry
│   ├── payments/[id].tsx        leader/CR collection dashboard
│   ├── doubts/index.tsx         ask/answer
│   ├── feedback/new.tsx         anonymous feedback
│   ├── staff/approvals.tsx      approval queue
│   ├── staff/post.tsx           announcements / timetable changes
│   ├── admin/index.tsx          users, divisions, batches, subjects
│   ├── privacy.tsx              pilot privacy notice
│   └── +not-found.tsx
├── components/                  Screen, WebSidebar, NotificationBell, UI primitives, Button, Field
├── constants/theme.ts           colors, spacing, radius (light/dark)
├── lib/                         supabase client, demo data, permissions, split/UPI helpers, types
├── store/campus-store.ts        Zustand + AsyncStorage persistence; demo mode and Supabase refresh
├── supabase/
│   ├── migrations/              schema → RLS/policies → RPCs/triggers → storage
│   ├── seed.sql                 division/batch/subject seed
│   └── tests/                   local auth mock + RLS harness
├── scripts/test-rls.sh          temporary PostgreSQL cluster policy checks
├── tests/app-logic.test.ts      Vitest unit tests
└── docs/                        discovery, audit, design, operations
```

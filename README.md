# AI Cut Coach

AI Cut Coach is a mobile-first Progressive Web App for bodybuilding nutrition, cut management, lean bulking, and data-driven coaching. Version 1 is built to work without AI API costs by using local nutrition calculations, trend analysis, and a rule-based coaching engine. The OpenAI integration surface is intentionally prepared but currently backed by a mock weekly analysis service.

## 1. Architecture overview

- `src/app`: Next.js 14 App Router entrypoints, route groups, auth callback, and PWA metadata.
- `src/features`: Feature-first modules for dashboard, food, progress, training, cardio, reports, settings, auth, and weekly check-in.
- `src/components`: Shared UI primitives and layout components.
- `src/lib`: Shared domain types, Zod schemas, nutrition math, analytics, rules engine, mock AI service, repository layer, Supabase clients, and mock data.
- `supabase/migrations`: PostgreSQL schema, indexes, triggers, RLS, and Storage policies.

### Runtime modes

- Demo mode: Active when Supabase env vars are missing. The app renders realistic mock data from `src/lib/mocks/mock-data.ts` and uses an in-memory repository for form submissions.
- Supabase mode: Active when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present. The repository switches to live Supabase reads and writes with RLS-ready queries.

## 2. Full project structure

```text
.
├── public/
│   └── sw.js
├── src/
│   ├── app/
│   │   ├── (app)/
│   │   │   ├── actions.ts
│   │   │   ├── cardio/page.tsx
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── food/
│   │   │   │   ├── add/page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── layout.tsx
│   │   │   ├── progress/page.tsx
│   │   │   ├── reports/page.tsx
│   │   │   ├── settings/page.tsx
│   │   │   ├── training/page.tsx
│   │   │   └── weekly-check-in/page.tsx
│   │   ├── auth/callback/route.ts
│   │   ├── offline/page.tsx
│   │   ├── sign-in/page.tsx
│   │   ├── apple-icon.tsx
│   │   ├── globals.css
│   │   ├── icon.tsx
│   │   ├── layout.tsx
│   │   ├── manifest.ts
│   │   └── page.tsx
│   ├── components/
│   │   ├── charts/weight-calorie-chart.tsx
│   │   ├── layout/
│   │   └── ui/
│   ├── features/
│   │   ├── auth/components/sign-in-form.tsx
│   │   ├── cardio/components/cardio-log-form.tsx
│   │   ├── dashboard/components/dashboard-overview.tsx
│   │   ├── food/components/
│   │   ├── progress/components/
│   │   ├── reports/components/reports-overview.tsx
│   │   ├── settings/components/
│   │   ├── training/components/
│   │   └── weekly-check-in/components/weekly-check-in-panel.tsx
│   ├── lib/
│   │   ├── ai/mock-weekly-analysis.ts
│   │   ├── analytics/progress.ts
│   │   ├── constants/
│   │   ├── env.ts
│   │   ├── mocks/mock-data.ts
│   │   ├── nutrition/calculations.ts
│   │   ├── rules/engine.ts
│   │   ├── schemas/forms.ts
│   │   ├── services/repository.ts
│   │   ├── supabase/
│   │   ├── types/domain.ts
│   │   └── utils.ts
│   └── middleware.ts
├── supabase/
│   └── migrations/
│       ├── 20260610141000_initial_schema.sql
│       └── 20260610141500_storage_policies.sql
├── components.json
├── next.config.mjs
├── package.json
├── postcss.config.js
├── tailwind.config.ts
└── tsconfig.json
```

## 3. Supabase SQL schema and migrations

- Main schema: [supabase/migrations/20260610141000_initial_schema.sql](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/supabase/migrations/20260610141000_initial_schema.sql)
- Storage policies: [supabase/migrations/20260610141500_storage_policies.sql](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/supabase/migrations/20260610141500_storage_policies.sql)

Covered tables:

- `profiles`
- `daily_checkins`
- `food_entries`
- `body_logs`
- `progress_photos`
- `training_logs`
- `cardio_logs`
- `ai_weekly_reports`

Included database concerns:

- UUID PKs and FK relationships
- Update triggers
- performance indexes on user/date access paths
- row-level security policies for all user-owned tables
- Supabase Storage bucket and object policies for progress photos

## 4. TypeScript types

Core domain types live in [src/lib/types/domain.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/types/domain.ts).

Highlights:

- strongly typed profile, food, body, training, cardio, and weekly-report models
- reusable macro and analytics summaries
- shared coaching severity and insight types
- chart point and exercise set models for UI/reporting

## 5. Utility libraries

- Nutrition formulas: [src/lib/nutrition/calculations.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/nutrition/calculations.ts)
- Progress analytics: [src/lib/analytics/progress.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/analytics/progress.ts)
- Shared helpers: [src/lib/utils.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/utils.ts)
- Validation schemas: [src/lib/schemas/forms.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/schemas/forms.ts)

Implemented calculations:

- Mifflin-St Jeor BMR
- Katch-McArdle BMR when body fat is known
- TDEE via activity multipliers
- cut, maintenance, and lean-bulk calorie targets
- protein and fat heuristics by bodyweight and goal
- carbs from remaining calories
- 7-day and 14-day moving averages
- deficit/surplus estimates
- predicted weekly scale movement
- goal progress tracking

## 6. Rules engine

Rules engine: [src/lib/rules/engine.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/rules/engine.ts)

Included rules:

1. High-calorie breakfast over 45% of daily calories
2. More than 70% of calories used before 14:00
3. Protein below 40% of target by dinner time
4. Calories above 110% of target
5. Weekly loss faster than 1.25% of bodyweight
6. Weekly loss slower than 0.25% during a cut
7. Protein target below 1.8 g/kg during a cut

## 7. Supabase services

Repository abstraction: [src/lib/services/repository.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/services/repository.ts)

Supporting files:

- browser client: [src/lib/supabase/client.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/supabase/client.ts)
- server client: [src/lib/supabase/server.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/supabase/server.ts)
- middleware session refresh: [src/lib/supabase/middleware.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/supabase/middleware.ts)

The repository is intentionally the seam for future scaling:

- current demo mode keeps forms functional without backend setup
- Supabase mode already respects auth-based ownership and RLS expectations
- the UI never directly depends on Supabase table calls

## 8. Auth flow

- Sign-in page: [src/app/sign-in/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/sign-in/page.tsx)
- Sign-in form: [src/features/auth/components/sign-in-form.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/auth/components/sign-in-form.tsx)
- Auth callback: [src/app/auth/callback/route.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/auth/callback/route.ts)
- Middleware: [src/middleware.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/middleware.ts)

Flow:

1. User enters email on `/sign-in`
2. Supabase sends magic link / OTP email
3. Callback exchanges code for session
4. Middleware refreshes auth cookies for App Router requests
5. Repository reads and writes through the authenticated server client

## 9. Pages

- Dashboard: [src/app/(app)/dashboard/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/dashboard/page.tsx)
- Food Log: [src/app/(app)/food/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/food/page.tsx)
- Add Food: [src/app/(app)/food/add/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/food/add/page.tsx)
- Body Progress: [src/app/(app)/progress/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/progress/page.tsx)
- Training Log: [src/app/(app)/training/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/training/page.tsx)
- Cardio Log: [src/app/(app)/cardio/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/cardio/page.tsx)
- Reports: [src/app/(app)/reports/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/reports/page.tsx)
- Weekly AI Check-In: [src/app/(app)/weekly-check-in/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/weekly-check-in/page.tsx)
- Settings / Profile: [src/app/(app)/settings/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/(app)/settings/page.tsx)

## 10. Components

Key feature components:

- dashboard overview: [src/features/dashboard/components/dashboard-overview.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/dashboard/components/dashboard-overview.tsx)
- quick add food form: [src/features/food/components/food-entry-form.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/food/components/food-entry-form.tsx)
- body log form: [src/features/progress/components/body-log-form.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/progress/components/body-log-form.tsx)
- training form: [src/features/training/components/training-log-form.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/training/components/training-log-form.tsx)
- cardio form: [src/features/cardio/components/cardio-log-form.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/cardio/components/cardio-log-form.tsx)
- reports overview and chart: [src/features/reports/components/reports-overview.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/reports/components/reports-overview.tsx), [src/components/charts/weight-calorie-chart.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/components/charts/weight-calorie-chart.tsx)
- weekly check-in panel: [src/features/weekly-check-in/components/weekly-check-in-panel.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/features/weekly-check-in/components/weekly-check-in-panel.tsx)

## 11. PWA configuration

Relevant files:

- manifest: [src/app/manifest.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/manifest.ts)
- service worker: [public/sw.js](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/public/sw.js)
- registration: [src/components/layout/pwa-register.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/components/layout/pwa-register.tsx)
- icon routes: [src/app/icon.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/icon.tsx), [src/app/apple-icon.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/apple-icon.tsx)
- offline fallback: [src/app/offline/page.tsx](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/app/offline/page.tsx)

Included behavior:

- installable manifest
- iPhone home screen metadata
- service worker registration
- shell caching for primary app routes
- offline fallback route

## 12. Mock data

Source: [src/lib/mocks/mock-data.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/mocks/mock-data.ts)

Included datasets:

- profile
- current and historical food entries
- 15 bodyweight logs
- progress photos
- training sessions
- cardio sessions
- daily check-in sample
- weekly AI report sample

## 13. Weekly AI mock service

Mock AI service: [src/lib/ai/mock-weekly-analysis.ts](/Users/daveyamerica/Documents/Codex/2026-06-10/build-a-production-ready-mvp-pwa/src/lib/ai/mock-weekly-analysis.ts)

Current output contract:

- `estimatedBodyFatRange`
- `cutOrBulkRecommendation`
- `calorieAdjustment`
- `proteinRecommendation`
- `trainingNotes`
- `cardioNotes`
- `riskWarnings`
- `next7DayPlan`

This can be replaced later by a real OpenAI provider without changing page contracts or the repository call site.

## 14. Setup

### Prerequisites

- Node.js 20+
- npm or pnpm
- Supabase project for production mode

### Environment variables

Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Install and run

```bash
npm install
npm run dev
```

### Apply Supabase migrations

```bash
supabase db push
```

## 15. Recommended V2 improvements

1. Replace the mock weekly analysis service with a real OpenAI orchestration layer and prompt/version tracking.
2. Add authenticated photo upload UI and signed URL delivery for progress photos.
3. Introduce a saved foods library, meal templates, and barcode scanning.
4. Add push notifications for weigh-ins, missed protein targets, and weekly check-ins.
5. Expand training into exercise history, PR tracking, and recovery scoring.
6. Add richer check-ins for stress, digestion, sleep, and menstrual-cycle context where relevant.
7. Generate typed Supabase database types automatically to remove manual row mapping.
8. Add optimistic UI plus TanStack Query or server-state caching once live persistence is the default.

## Notes

- The workspace started empty, so this repository includes the full app skeleton and feature implementation in one pass.
- I could not run `npm install`, `next build`, or `tsc --noEmit` in this environment because dependencies are not installed yet and `tsc` is not available globally.

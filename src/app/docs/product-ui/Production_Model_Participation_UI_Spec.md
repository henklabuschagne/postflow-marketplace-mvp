# PostFlow Production Model & Participation UI Alignment Spec

## Purpose

This package aligns the visible UI with the product goal:

> A marketplace where movies, series, and video projects are created, staffed with talent, managed end-to-end, and where contributors can earn cash and/or participation points linked to project earnings.

## Guardrail

This package intentionally does **not** rewrite or replace the working project/deliverable engine.

Do not change:

- project store mutation logic
- deliverable workflow logic
- version control logic
- approval state logic
- schedule engine
- asset engine
- existing route guards
- existing project/detail load mechanics

## Scope implemented

### 1. Read-only participation mock data

Added:

- `src/app/lib/participationMockData.ts`

This file provides read-only UI summaries keyed by existing `projectId` values.

It does not replace the project store and does not control any real calculations.

### 2. Reusable production/participation UI cards

Added:

- `src/app/components/participation/ParticipationModelCards.tsx`

Components include:

- `ProductionLifecycleStrip`
- `ProjectCommercialModelCard`
- `ProjectParticipationMiniCard`
- `MarketplaceCompensationSummary`
- `RoleParticipationBadge`
- `TalentParticipationSummary`

### 3. Project overview clarity

Changed:

- `src/app/components/project/ProjectOverviewDashboard.tsx`

Added read-only UI around the existing project overview:

- production lifecycle strip
- commercial model card
- participation points summary
- explanation that this is read-only and does not alter the working project engine

### 4. Marketplace clarity

Changed:

- `src/app/components/commercial/CommercialComponents.tsx`
- `src/app/pages/MarketplacePage.tsx`

Added:

- compensation/participation labels on project cards
- compensation model panel in the project detail modal
- role-level explanation of fixed/deferred/rev-share/hybrid role terms

### 5. Talent profile clarity

Changed:

- `src/app/pages/TalentProfilePage.tsx`

Added:

- participation profile summary
- Participation tab
- copy explaining that points should vest through approved milestones/deliverables

### 6. Landing page narrative

Changed:

- `src/app/pages/LandingPage.tsx`

Added:

- end-to-end production journey section
- clearer marketplace-to-delivery-to-payout product narrative

## Files changed

```txt
src/app/lib/participationMockData.ts
src/app/components/participation/ParticipationModelCards.tsx
src/app/components/project/ProjectOverviewDashboard.tsx
src/app/components/commercial/CommercialComponents.tsx
src/app/pages/MarketplacePage.tsx
src/app/pages/TalentProfilePage.tsx
src/app/pages/LandingPage.tsx
src/app/docs/product-ui/Production_Model_Participation_UI_Spec.md
```

## Risk level

Low to medium.

Why low:

- Adds read-only UI panels.
- Uses existing `projectId` relationships.
- Does not change project/deliverable workflow functions.
- Does not change how deliverables, versions, approvals, schedules, or assets are saved.

Possible risks:

- Visual density on project overview may need spacing polish.
- Some project commercial values are mock values and must later be replaced by real API fields.

## Future API boundary

When real backend support exists, replace the read-only mock lookups in:

- `participationMockData.ts`

with service/API-backed reads.

Do not scatter participation calculations across individual pages.

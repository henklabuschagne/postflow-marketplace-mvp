# MVP Mock Reset and QA Panel

## Purpose

This package adds a development/admin-only QA panel for MVP mock-mode testing.

The app now has multiple end-to-end mock bridges that persist state in browser localStorage. During testing, stale localStorage can make results confusing. This panel makes that state visible and resettable without touching the production/project/deliverable engines.

## Visibility

The panel is visible only when all are true:

- Vite development mode is active (`import.meta.env.DEV`).
- The route is not `/app/review`.
- The current user role is `SuperAdmin` or `Admin`.

It is hidden from Producer, Talent, Viewer, and Client roles.

## What it shows

The panel shows persisted MVP mock-state groups:

- Production creation
- Marketplace
- Application staffing
- Client review
- Participation points
- Commercial actions
- Demo auth/profile

For each key it shows:

- active/empty state
- approximate byte size
- record count where JSON can be counted
- a short preview

## Reset options

### Clear MVP bridge state only

Clears only the newer MVP bridge/local action keys. It keeps current appStore state and the current login session.

### Full mock reset + reload

Clears MVP bridge keys, then calls the existing `appStore.resetAllData()` function. This resets the appStore persisted state and reloads the app.

## Files changed

- `src/app/lib/mockMvpStateService.ts`
- `src/app/components/admin/MockMvpQaPanel.tsx`
- `src/app/components/layouts/ProtectedLayout.tsx`

## Files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`

## Import/export safety

This package does not modify shared role or project exports. It only imports from `appStore` and the new `mockMvpStateService`.

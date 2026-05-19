# PostFlow MVP Full Combined Package v2

Generated: 2026-05-19T13:29:09

## Source of truth

Base package used:

- `Postflow Marketplace(2).zip`

The package excludes `node_modules`, `package-lock.json`, `__MACOSX`, and `.DS_Store` files. Run a fresh install locally.

## Applied overlays, in order

- `postflow-mvp-tenant-aware-production-creation-changed-files.zip` (7 files)
- `postflow-mvp-commercial-action-history-changed-files.zip` (6 files)
- `postflow-mvp-mock-reset-and-qa-panel-changed-files.zip` (6 files)
- `postflow-mvp-staffed-applicant-demo-login-changed-files.zip` (5 files)
- `postflow-mvp-settings-persistence-polish-changed-files.zip` (5 files)
- `postflow-mvp-client-review-core-state-sync-changed-files.zip` (6 files)
- `postflow-mvp-participation-award-from-approval-changed-files.zip` (5 files)
- `postflow-mvp-new-production-marketplace-listing-bridge-changed-files.zip` (8 files)
- `direct roleRouting.ts export fix` (1 files)

## Preserved stabilisation fixes

This package also includes the clean root-level:

- `package.json`
- `vite.config.ts`

The final `src/app/lib/roleRouting.ts` includes the participation visibility exports required by `ProjectParticipationTab.tsx`:

- `PARTICIPATION_FULL_REGISTER_ROLES`
- `PARTICIPATION_OWN_RECORD_ROLES`
- `PARTICIPATION_VISIBLE_ROLES`

## Apply locally

Copy the contents of this ZIP into your app root, replacing matching files. Then run:

```bash
rm -rf node_modules package-lock.json node_modules/.vite
npm cache verify
npm install
npm run build
npm run dev
```

## MVP flows included

- Tenant-aware production creation with starter deliverable persistence
- New production to marketplace listing bridge
- Marketplace application to staffing flow
- Staffed applicant demo login creation
- Client review bridge and core state sync
- Participation award bridge and approval-triggered awards
- Commercial action history for Deal Room and Investor Dashboard
- Settings persistence polish
- Mock reset / QA panel
- Role routing and participation visibility corrections

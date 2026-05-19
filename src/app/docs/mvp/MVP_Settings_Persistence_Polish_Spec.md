# MVP Settings Persistence Polish

## Purpose

This package converts the remaining high-visibility Settings page mock actions from toast-only behaviour into browser-local persisted MVP behaviour.

## Scope

This is a settings-only mock persistence polish. It does not touch routing, role policy, project/deliverable engines, application staffing, client review, or participation award flows.

## Persistence model

Seed/mock UI state remains the baseline. User changes are stored in localStorage using scoped keys per user where relevant.

New keys:

- `postflow:mvp:settings-personal:v1:<userId>`
- `postflow:mvp:settings-sessions:v1:<userId>`
- `postflow:mvp:settings-integrations:v1:<userId>`
- `postflow:mvp:settings-storage:v1:<userId>`
- `postflow:mvp:settings-billing:v1:<userId>`

Existing profile persistence remains in:

- `postflow:mvp:profile-overrides:v1`

## Behaviour added

### Profile / personal preferences

- Display name and avatar still use the existing mock auth profile override flow.
- Bio, job title, default project view, timezone, date format, and language now persist locally.

### Security

- Mock password update validates completed fields and records a last-updated timestamp.
- Demo login still uses `demo123` until connected to a real auth backend.
- Session revoke now removes mock sessions from the active list and persists the revoked state.

### Integrations

- Integration connect/disconnect state persists locally.
- The Integrations tab shows connected status and last action/configuration time.

### Storage

- Storage connect/disconnect state persists locally.
- Usage cards reflect connected mock storage state.

### Billing

- Change Plan updates local mock billing plan state.
- Update Payment changes the mock payment method.
- Invoice Download records a billing action history entry.
- Billing Settings records a mock action history entry.
- Billing history is visible after refresh.

## Role visibility preserved

- Talent, Viewer, and Client: personal settings only.
- Producer: personal settings plus workflow/AI operational settings.
- Admin: full tenant settings.

## Files changed

- `src/app/lib/settingsPersistenceService.ts`
- `src/app/components/settings/SettingsPage.tsx`

## Files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`
- project/deliverable engines

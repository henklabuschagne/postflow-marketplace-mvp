# MVP Demo Auth and Profile Persistence

## Purpose

This package makes the demo/MVP authentication flow predictable and persistent in mock mode.

It does not change project management, deliverable workflows, staffing, client review bridges, participation award bridges, role routing, or project hierarchy data.

## Problems fixed

1. Login no longer silently falls back to the default Producer user when the email is unknown.
2. Demo accounts are predictable: seeded demo users use `demo123`.
3. Signup creates a browser-local mock Admin account instead of only showing a toast.
4. Profile Settings allows safe mock editing of display name and avatar URL.
5. Profile changes persist in localStorage and update the current session immediately.
6. Logout now navigates back to `/login` after clearing the mock session.
7. Login redirect now uses the role-aware default route when no protected route was requested.

## Mock persistence keys

- `postflow:mvp:profile-overrides:v1`
- `postflow:mvp:registered-users:v1`
- Existing session key: `postflow_user`

## Safe editable profile fields

Only these fields are editable in mock mode:

- Display name
- Avatar URL

These remain read-only to keep RBAC and demo access predictable:

- Email
- Role
- Organization ID

## Seeded demo credentials

All seeded demo accounts use:

- Password: `demo123`

Unknown emails now fail clearly instead of logging the user in as the wrong demo user.

## Files changed

- `src/app/lib/demoAuthPersistence.ts`
- `src/app/lib/mockUsers.ts`
- `src/app/lib/mockServices.ts`
- `src/app/contexts/AuthContext.tsx`
- `src/app/components/ProfileSettings.tsx`
- `src/app/components/auth/LoginForm.tsx`
- `src/app/components/auth/SignUpForm.tsx`
- `src/app/components/layouts/GlobalTopBar.tsx`

## Files intentionally not touched

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`
- Project/deliverable workflow components

## Test checklist

1. Log in with `admin@postflow.com` / `demo123`.
2. Confirm redirect goes to the Admin default route.
3. Open profile menu, choose Profile Settings, change display name, save.
4. Refresh browser and confirm the name is still changed.
5. Click Sign Out and confirm the app navigates to `/login`.
6. Try an unknown email and confirm it fails instead of logging in as Producer.
7. Create a signup account and confirm it logs in as a mock Admin.
8. Refresh and confirm the signup-created user stays logged in.

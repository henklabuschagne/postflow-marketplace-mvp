# MVP Production Creation and Role Policy Fix

## Purpose

This package starts converting PostFlow from a screen-based mockup into an end-to-end mock MVP, while preserving the working project and deliverable engine.

The specific MVP gap fixed here is:

- Admin/Producer could see a New Project/New Production action, but the `/app/projects` route did not wire the create dialog.
- Role mutation policy still included talent roles in one central route policy file.
- The development API panel was visible to Producer.
- Project Settings could still be exposed through broad project-owner style permissions.
- Created mock projects were session-only and did not survive a browser refresh.

## Mock persistence approach

The seed mock data remains the baseline.

User-created and edited projects are stored in localStorage through the project mock data module:

- `postflow:mvp:user-projects:v1`
- `postflow:mvp:project-overrides:v1`
- `postflow:mvp:deleted-project-ids:v1`

This allows demo users to create a production and refresh the browser without losing that created production.

This is intentionally not a backend replacement. It is a mock MVP persistence layer.

## Changes included

### `/app/projects` create production flow

`ProjectsPage.tsx` now owns the `CreateProjectDialog` state and passes `onCreateProject` into `ProjectsDashboard`.

After create:

1. The project is added through the existing `useAppStore` action.
2. A mock notification is added by the existing dialog.
3. The app navigates to `/app/projects/:projectId`.

### Production wording

User-facing copy now says Production where appropriate, while keeping the internal project model untouched.

### Role mutation policy

`PROJECT_MUTATION_ROLES` now only includes:

- Admin
- Producer

Talent roles are no longer included in the central project mutation role group.

### Project settings visibility

Project Settings is tenant-admin only.

Producer can still operate the project through deliverables, team, schedule, assets, and participation views, but does not see the destructive/admin settings tab.

### Participation visibility

Viewer/client style users do not get the Participation Points tab by default from the project workspace.

Admin/Producer see the full register. Talent sees scoped own-record data through the existing component logic.

### Dev panel visibility

The Dev API panel now appears only when:

- `import.meta.env.DEV` is true
- the route is not `/app/review`
- the role is SuperAdmin or Admin

## What was not changed

This package does not rewrite:

- project store architecture
- deliverable workflow engine
- version control
- approvals
- schedule engine
- asset engine
- marketplace application flow
- participation awarding flow
- client review bridge

## Next MVP packages

Recommended next order:

1. `postflow-mvp-application-to-staffing-flow`
2. `postflow-mvp-client-review-state-bridge`
3. `postflow-mvp-participation-award-flow`
4. `postflow-mvp-demo-auth-and-profile-persistence`

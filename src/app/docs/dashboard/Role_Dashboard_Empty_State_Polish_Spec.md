# Role Dashboard and Empty State Polish Spec

## Purpose

This package improves the UI clarity of role dashboards and empty states without changing the project or deliverable engines.

The goal is to make each role understand:

- what this dashboard is for
- what data is scoped to their role
- why some lists may be empty
- what they should do next
- that project and deliverable management remains governed by the existing permissions and workflow logic

## Safe-change boundary

This package does not change:

- project store logic
- deliverable workflow logic
- approval engine logic
- schedule engine logic
- asset engine logic
- version control logic
- route guard logic
- project/deliverable data models

The changes are UI/content/mock-data only.

## Files changed

- `src/app/lib/userDashboardMockData.ts`
- `src/app/pages/DashboardPage.tsx`
- `src/app/components/common/RoleEmptyState.tsx`
- `src/app/components/dashboard/ProjectsDashboard.tsx`
- `src/app/components/notifications/NotificationsPage.tsx`
- `src/app/components/activity/ActivityFeedPage.tsx`
- `src/app/components/approvals/ApprovalsPage.tsx`

## Dashboard changes

The dashboard now has a role-context panel that explains the purpose of the current user's view.

Examples:

- Admin sees organisation command context: open roles, participation pool, delivery risk.
- Producer sees production operating context: review queue, workload, schedule risk.
- Talent sees department-specific context: editing, color, VFX, sound, or music focus.
- Viewer sees read-only shared production context.
- SuperAdmin has a platform-only dashboard fallback if accessed directly.

## Empty state changes

Weak generic empty states have been replaced with role-aware guidance in:

- Projects
- Notifications
- Activity
- Approvals
- Dashboard active work
- Dashboard financial/activity panels

The empty states explain:

- whether the user has no access yet
- whether filters are hiding data
- whether the role is read-only
- what kind of data will appear once work starts

## Why this matters

The app goal is not just a generic marketplace or task board. It is a production marketplace with role-scoped project work and participation economics.

Better dashboard context and empty states help users understand the product without needing external explanation.

## Rollback note

This package can be rolled back by restoring the changed files listed above. It does not add migrations, modify stores, or alter core workflow mechanics.

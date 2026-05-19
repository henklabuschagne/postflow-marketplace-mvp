# PostFlow Routing and RBAC Refactor Spec

## Purpose

This spec prevents routing drift while separating platform ownership, tenant ownership, project operations, talent contribution, invited viewing, and external client review.

The guiding rule is:

> Menu visibility is not authorization. Every protected app route must be guarded by role policy.

## Role Definitions

| Role group | Roles | Scope | Notes |
|---|---|---|---|
| Platform | SuperAdmin | Platform-wide | Owns and monitors the PostFlow platform. Does not operate as a tenant/project user unless a future impersonation feature is built. |
| Tenant Admin | Admin | Own tenant/business | Owns the tenant, projects, team, settings, approvals, analytics, commercial views. |
| Project Manager | Producer | Own tenant/project assignments | Leads production/project work. Can manage projects, teams, approvals, activity, deal room. Does not own billing/platform settings. |
| Talent | Editor, Colorist, VFX Artist, Sound Designer, Music Composer | Assigned projects/workflows | Works inside assigned projects and workflow areas. |
| Viewer | Viewer | Invited project access | Read-only, scoped to shared/assigned projects. |
| External Review | Client | Client review portal | Uses a dedicated review route instead of normal project-management routes. |
| Investor | Investor | Investment/commercial | Optional route support exists for investor dashboard. |

## Route Policy

| Route | Allowed roles | Decision |
|---|---|---|
| `/app` | Authenticated users | Redirects by role. |
| `/app/platform` | SuperAdmin | Platform administration page. |
| `/app/admin` | Legacy only | Redirects SuperAdmin to `/app/platform`; all other roles to their default route. |
| `/app/dashboard` | Admin, Producer, Talent | Tenant/project dashboard. Client and Viewer do not land here. |
| `/app/projects` | Admin, Producer, Talent, Viewer | Project list, scoped by permission engine. |
| `/app/projects/:projectId` | Admin, Producer, Talent, Viewer | Project/deliverable list, scoped by permission engine. |
| `/app/projects/:projectId/deliverables/:deliverableId` | Admin, Producer, Talent, Viewer | Deliverable workspace, scoped by permission engine. |
| `/app/teams` | Admin, Producer | Team management. |
| `/app/settings` | Admin, Producer, Talent, Viewer, Client | Tenant/profile/preferences settings. SuperAdmin uses platform settings inside platform admin. |
| `/app/approvals` | Admin, Producer, Talent, Viewer | Approval queue, with viewer read-only behavior handled in page-level permission engine. |
| `/app/activity` | Admin, Producer, Talent, Viewer | Activity feed, scoped by permission engine. |
| `/app/notifications` | Admin, Producer, Talent, Viewer, Client | User-scoped notifications. |
| `/app/deal-room` | Admin, Producer | Commercial deal room. |
| `/app/investor-dashboard` | Admin, Investor | Investment dashboard. |
| `/app/analytics` | Admin, Producer | Tenant/project analytics. |
| `/app/review` | Client | Dedicated client review portal. |

## Login / Denied Route Redirects

| Role | Default route |
|---|---|
| SuperAdmin | `/app/platform` |
| Admin | `/app/dashboard` |
| Producer | `/app/projects` |
| Talent roles | `/app/projects` |
| Viewer | `/app/projects` |
| Client | `/app/review` |
| Investor | `/app/investor-dashboard` |

When a user manually opens a denied URL, `RoleRoute` redirects them to their default route instead of allowing the page to render.

## Implementation Rules

1. All role groups and default redirects must be maintained in `src/app/lib/roleRouting.ts`.
2. Every protected route must be wrapped with `RoleRoute` unless it only redirects.
3. SuperAdmin must not be treated as Admin inside tenant/project pages.
4. Client must not be globally hijacked by `ProtectedLayout`; Client gets a dedicated `/app/review` route.
5. Old `/app/admin` must not be used as a tenant admin route. It remains a compatibility redirect only.
6. Menu items must be built from the same route model to avoid hidden-link/direct-URL mismatch.
7. Page-level permission engines still control scoped data inside the route. Route access is only the first gate.

## Impact / Regression Checklist

Before merging any routing change, test these flows:

- SuperAdmin login lands on `/app/platform`.
- SuperAdmin manually opening `/app/projects`, `/app/dashboard`, `/app/settings`, `/app/teams`, `/app/review` redirects back to `/app/platform`.
- Admin login lands on `/app/dashboard` and can open projects, teams, settings, approvals, activity, analytics, deal room, investor dashboard.
- Admin manually opening `/app/platform` redirects back to `/app/dashboard`.
- Producer login lands on `/app/projects` and can open projects, teams, approvals, activity, deal room, settings.
- Producer manually opening `/app/platform` or `/app/investor-dashboard` is redirected.
- Talent login lands on `/app/projects`; talent can access assigned project routes, approvals, activity, notifications, and settings.
- Viewer login lands on `/app/projects`; viewer can access assigned project routes, approvals, activity, notifications, settings, and cannot open dashboard/team/deal-room/platform.
- Client login lands on `/app/review`; client cannot open project-management routes.
- Notification, approval, and activity drill-down links include `/app/...` and do not route to missing public paths.
- Preferences menu opens `/app/settings` when no legacy `onViewChange` handler is supplied.

## Files Changed

- `src/app/lib/roleRouting.ts`
- `src/app/components/auth/RoleRoute.tsx`
- `src/app/pages/ClientReviewPage.tsx`
- `src/app/routes.tsx`
- `src/app/components/layouts/ProtectedLayout.tsx`
- `src/app/components/layouts/GlobalTopBar.tsx`
- `src/app/components/layouts/MainSidebar.tsx`
- `src/app/pages/ProjectsPage.tsx`
- `src/app/pages/DashboardPage.tsx`
- `src/app/pages/NotificationsPage.tsx`
- `src/app/pages/ApprovalsPage.tsx`
- `src/app/pages/ActivityPage.tsx`

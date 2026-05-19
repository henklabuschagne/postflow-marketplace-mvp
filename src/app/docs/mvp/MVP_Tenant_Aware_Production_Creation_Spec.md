# MVP Tenant-Aware Production Creation

## Purpose

This batch fixes the first core MVP creation gap without rewriting the project/deliverable engine.

A signed-in Admin/Producer can now create a production under their own mock tenant/organization instead of always using `org-1`.

## What changed

### Tenant-aware production creation

`CreateProjectDialog` now uses the authenticated user's `organizationId`.

Before:

```ts
organizationId: 'org-1'
```

After:

```ts
organizationId: user.organizationId
```

This is important for browser-local signup accounts, because those accounts receive generated tenant IDs such as `mock-org-...`.

### Starter deliverable option

The create dialog now has a default-on mock setup option:

- Film/Feature creates `Assembly Cut`
- TV/Series creates `Pilot Episode`
- Music/Visual Album creates `Opening Track`

The starter deliverable lets the new production immediately exercise the existing deliverable workspace, review, asset, approval, and participation UI.

### Tenant-scoped project list

`ProjectsDashboard` now scopes projects before applying filters:

- SuperAdmin: no normal production workspace projects
- Admin/Producer: projects in the same organization only
- Talent/Viewer/Client-like users: assigned project IDs only

This prevents signup-created tenants from seeing seeded `org-1` productions as if they owned them.

### Mock deliverable persistence

Project persistence already existed. This batch adds matching mock persistence for user-created deliverables.

New localStorage keys:

```txt
postflow:mvp:user-deliverables:v1
postflow:mvp:deliverable-overrides:v1
postflow:mvp:deleted-deliverable-ids:v1
```

This keeps starter deliverables available after browser refresh without changing the real project/deliverable engine.

## Scope boundaries

This batch does not change:

- Project route guards
- Deliverable workflow engine
- Version control
- Approvals engine
- Schedule engine
- Asset engine
- Marketplace listing creation
- Deal Room creation
- Client review creation

## Manual QA

1. Sign up as a new Admin.
2. Go to `/app/projects`.
3. Confirm seeded `org-1` productions are not shown as owned productions.
4. Click `New Production`.
5. Confirm the dialog shows the current mock tenant ID.
6. Create a production with starter deliverable enabled.
7. Confirm navigation opens the new production.
8. Confirm the production has one starter deliverable.
9. Refresh the browser.
10. Confirm the production and starter deliverable remain visible.

# Project & Deliverable UI Guardrails Spec

## Scope

This change is intentionally limited to UI, navigation, and visibility guardrails around the existing project and deliverable management area.

It does **not** rewrite or replace:

- project store logic
- deliverable store logic
- version/comment/approval engines
- workflow tabs
- scheduling engines
- asset management engines
- existing mutation handlers

## Implemented guardrails

### 1. Page-level project access check

`DeliverablesPage` and `DeliverableDetailPage` now use the existing RBAC helper:

```ts
hasProjectAccess(projectId)
```

If a user manually enters a project URL for a project they are not assigned to, the page shows a safe access-denied state and links back to `/app/projects`.

### 2. Project-level tab visibility

`ProjectLevelLayout` now filters tabs by role context:

- `Deliverables` and `Overview` remain broadly visible to users with project access.
- `Schedule` and `Assets` are visible to Admin/Producer and production talent.
- `Team` is only visible to Admin/Producer for now.
- `Settings` is only visible when the existing permission engine says the user can edit/archive/delete the project.

This avoids showing normal users tenant/project-owner areas.

### 3. Safer deliverable actions

`DeliverablesListView` now hides:

- `New Deliverable` unless `ctx.actions.canCreateDeliverable` is true.
- Edit deliverable affordances unless `ctx.actions.canEditDeliverable` is true.

The existing create/edit dialogs and handlers are kept unchanged for allowed users.

### 4. Safer project team actions

`ProjectTeam` now hides:

- Invite member actions unless `ctx.actions.canInviteMembers` is true.
- Remove member actions unless `ctx.actions.canRemoveMembers` is true.

The existing invite/remove handlers are still used for allowed users.

### 5. Safer project settings actions

`ProjectSettings` now safeguards edit/archive/delete/access-management actions using the existing permission context.

Settings is also hidden at the tab level for normal users, but the component has its own fallback message as a defensive guard.

### 6. Context/read-only cues

Project and deliverable layouts now show clearer context headers:

- Back navigation
- Project/deliverable name
- Status badges
- Role/access badges
- Read-only badge where applicable

This makes deep links from approvals/activity easier to understand without changing the underlying workflow engine.

## Role behaviour after this change

| Area | Admin | Producer | Talent | Viewer |
|---|---:|---:|---:|---:|
| Project overview | Yes | Yes | Yes | Yes/read-only |
| Deliverables list | Yes | Yes | Yes | Yes/read-only |
| Create deliverable | Yes | Yes | No | No |
| Edit deliverable | Yes | Yes | No | No |
| Project schedule tab | Yes | Yes | Yes/limited | Hidden |
| Project assets tab | Yes | Yes | Yes/limited | Hidden |
| Project team tab | Yes | Yes | Hidden | Hidden |
| Project settings tab | Yes | Yes | Hidden | Hidden |

## Rollback

All changes are contained in the listed files. To roll back, restore those files from the previous package/source.

## Next safe pass

The next safe pass would be to add read-only `Production Model` and `Participation Points` cards to project overview using mock data only. That should be a separate package and should not alter deliverable workflows.

# Project 2 and Project 3 Mock Depth Expansion Spec

## Goal

Expand the existing mock store so Night Runner (`project-2`) and Summer Breeze (`project-3`) have comparable demo depth to Dark Waters (`project-1`), while keeping different use-case scenarios per project.

This change is intentionally data-only. It does not alter routing, RBAC, UI behaviour, services, hooks, or feature logic.

## Consensus / impact decision

The correct place for this change is the mock store because the application already has project and deliverable IDs wired through the app. The missing depth is caused by uneven mock records, not by missing feature code.

The change therefore adds records keyed to existing IDs:

- `project-2` — Night Runner
- `project-3` — Summer Breeze - Visual Album
- `del-5` to `del-8` — Night Runner deliverables
- `del-9` to `del-12` — Summer Breeze deliverables

No app features were changed.

## Files changed

- `src/app/lib/versionControlMockData.ts`
- `src/app/lib/productionMockData.ts`
- `src/app/lib/scheduleMockData.ts`

## Project scenarios

### Project 2 — Night Runner

Use case: feature film with multiple format deliveries.

Expanded areas:

- Theatrical Cut
- IMAX Version
- Streaming Version
- Airline Version
- Feature-film production hierarchy
- Sequence/shot tracking
- Schedule tasks and milestones
- Review sessions
- Action items
- Approvals
- Version assets, versions, comments, markers, and timeline change regions

### Project 3 — Summer Breeze

Use case: music visual album with track-based review and delivery.

Expanded areas:

- Golden Hour
- Coastline
- Neon Lights
- Midnight Drive
- Visual-album production hierarchy
- Sequence/shot tracking
- Schedule tasks and milestones
- Review sessions
- Action items
- Approvals
- Version assets, versions, comments, markers, and timeline change regions

## Guardrails

- No route changes.
- No permission changes.
- No new components.
- No service contract changes.
- No mock project IDs changed.
- No deliverable IDs changed.
- Added data uses existing type shapes and existing app store imports.

## Validation checklist

After copying the files, test these flows:

1. Log in as a talent assigned to Night Runner.
2. Open `project-2`.
3. Confirm schedules, approvals, versions, comments, markers, and production shots have believable data.
4. Log in as a talent assigned to Summer Breeze.
5. Open `project-3`.
6. Confirm the visual-album workflow feels different from Night Runner but has comparable depth.
7. Confirm SuperAdmin/Admin routing behaviour remains unchanged from the previous RBAC package.

## Build note

Run the normal build after copying the files:

```bash
npm install
npm run build
```

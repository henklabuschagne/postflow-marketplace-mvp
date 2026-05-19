# MVP Application to Staffing Flow

## Purpose

This package turns the marketplace application pipeline into a working mock-mode MVP flow:

1. Talent applies for an open marketplace role.
2. Producer/Admin reviews the application in the mock pipeline.
3. Producer/Admin moves the application through shortlist, interview, offer, or decline.
4. Producer/Admin staffs an offer-stage candidate into the mapped internal production workspace.
5. The staffed candidate appears in the project team through the existing app store team system.
6. Existing demo users also receive project access through the project mock membership list.

## Scope

This package is intentionally limited to mock-mode application/staffing flow.

It does not rewrite or change:

- project engine
- deliverable workflow engine
- version control
- approval logic
- schedule logic
- asset logic
- participation point calculations
- routing guards

## Mock persistence model

Marketplace application review/staffing state is persisted separately from the seeded public marketplace data:

```txt
postflow:mvp:marketplace-staffing:v1
```

Project access added through staffing is persisted separately from the seeded project mock data:

```txt
postflow:mvp:project-team-access:v1
```

The actual project team record is still created through the existing app store `addTeamMember` flow, so it continues to work with existing Team UI and activity logging.

## Commercial project to internal production mapping

The marketplace uses public commercial project IDs like `c-proj-1`.
The internal production workspace uses app project IDs like `project-1`.

For MVP mock mode, the bridge maps public marketplace titles into the existing internal mock production workspaces:

| Marketplace Project | Internal Workspace |
|---|---|
| `c-proj-1`, `c-proj-2` | `project-1` |
| `c-proj-3`, `c-proj-4`, `c-proj-7` | `project-2` |
| `c-proj-5`, `c-proj-6`, `c-proj-8` | `project-3` |

This avoids creating new project engine behaviour while still making the MVP flow feel connected.

## Role/user access behaviour

When a staffed marketplace applicant matches one of the existing mock users by email, name, or role, the bridge adds that user to the internal project's mock team membership list. This means the user can later log in and see the assigned production where RBAC depends on project membership.

If the applicant does not match a known demo user, they are still added to the visible project team, but they do not receive login-level project access because there is no corresponding mock auth user yet.

## Files changed

```txt
src/app/lib/marketplaceStaffingMockService.ts
src/app/lib/projectHierarchyMockData.ts
src/app/components/commercial/MarketplaceApplicationFlow.tsx
src/app/docs/mvp/MVP_Application_To_Staffing_Flow_Spec.md
```

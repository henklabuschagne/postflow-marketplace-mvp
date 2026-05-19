# MVP Staffed Applicant Demo Login

## Purpose

When a marketplace applicant is staffed onto a production, the mock MVP should be able to continue the journey as that person.

Before this change, unknown marketplace applicants could be added to the production team, but they could not log in because they were not created as mock auth users.

## Flow

1. Producer/Admin reviews marketplace application.
2. Application reaches offer/staffing stage.
3. Producer/Admin clicks Staff to Production.
4. The staffing bridge checks whether the applicant is already a seeded demo user.
5. If not, the bridge creates a browser-local mock login user.
6. The user is added to project team access for the mapped production.
7. The applicant can log in with their application email and `demo123`.
8. The applicant sees the assigned production through existing RBAC/project membership checks.

## Storage

This uses the existing mock auth key:

- `postflow:mvp:registered-users:v1`

and the existing project-access bridge:

- `postflow:mvp:project-team-access:v1`

No new engine or backend simulation was added.

## Role mapping

Applicant role titles are mapped to the nearest current talent role:

- Color roles -> `Colorist`
- VFX / compositing roles -> `VFX Artist`
- Sound / mix / ADR / Foley roles -> `Sound Designer`
- Music / composer / score roles -> `Music Composer`
- Editing / editorial roles -> `Editor`
- Unknown production roles -> `Editor` as a safe generic talent role for the mock MVP

## Scope guardrails

This package does not change:

- `roleRouting.ts`
- `projectHierarchyMockData.ts`
- `appStore.ts`
- `ProjectLevelLayout.tsx`
- `ProjectParticipationTab.tsx`
- project engine
- deliverable workflow logic
- approval engine
- schedule engine
- asset engine

## QA

1. Use a marketplace application with an email that is not a seeded demo user.
2. Move the application to Offer.
3. Staff the applicant to production.
4. Confirm the success message includes mock login details.
5. Log out.
6. Log in as the applicant email with `demo123`.
7. Confirm the staffed production is visible to the new talent user.

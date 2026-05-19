# MVP Public / Commercial Action Polish Spec

## Purpose

This package fixes three MVP UI/action alignment issues found after the final combined build stabilisation package:

1. The producer application pipeline appeared on the public Marketplace page.
2. The Browse Talent button on the Marketplace hero used a white/outline style that could hide the label until hover.
3. Commercial buttons in Deal Room and Investor Dashboard had no visible mock-mode action path.

## Changes

### Marketplace

- Removed the producer-facing `MarketplaceApplicationPipeline` from the public Marketplace page and project modal.
- Kept the public applicant flow and public application form intact.
- Added a small explanatory note in the project modal stating that producers review applications inside the signed-in Deal Room.
- Fixed the Browse Talent hero button styling so the text remains visible.

### Deal Room

- Added the producer application pipeline to the Offer tab, where producer/admin review belongs.
- Wired `Statement History` to a mock statement dialog.
- Wired `Issue New Offer` to a mock offer dialog.
- Mock statement exports and mock offer drafts persist to localStorage:
  - `postflow:mvp:deal-room-statements:v1`
  - `postflow:mvp:deal-room-offers:v1`

### Investor Dashboard

- Wired `Portfolio Report` to a mock report dialog.
- Wired `New Investment` to a mock funding commitment dialog.
- Wired `View Audit` table actions to a mock audit dialog.
- Wired `Distribute Now` to a visible mock action toast.
- Replaced remaining equity wording in the changed areas with safer funding/participation wording.
- Mock actions persist to localStorage:
  - `postflow:mvp:portfolio-reports:v1`
  - `postflow:mvp:investor-commitments:v1`

## What this package does not change

This package does not change:

- project engine
- deliverable engine
- role routing
- participation visibility exports
- project hierarchy mock data
- app store mutation logic
- marketplace staffing bridge service
- client review bridge service

## Test Plan

1. Open `/marketplace`.
2. Confirm Browse Talent button text is visible before hover.
3. Confirm the public Marketplace no longer shows the full Producer Review Preview pipeline.
4. Open a project modal and confirm the applicant-facing flow still works.
5. Open `/app/deal-room` as Admin/Producer.
6. Confirm Application Pipeline appears under Offer.
7. Click Statement History and export a mock statement.
8. Click Issue New Offer and create a mock offer.
9. Open `/app/investor-dashboard`.
10. Click Portfolio Report, New Investment, View Audit, and Distribute Now.
11. Confirm each action gives visible feedback and does not break navigation.

# MVP New Production Marketplace Listing Bridge

## Purpose

This batch connects the **New Production** flow to the public Marketplace in mock mode.

The intended MVP flow is:

1. Admin/Producer creates a production.
2. The production can create a starter deliverable through the existing project engine.
3. The production can optionally publish a public Marketplace listing with one open role.
4. Talent can apply to that generated listing through the existing Marketplace application flow.
5. Producer/Admin can review the application and staff the applicant back into the original production workspace.

## Persistence

Generated marketplace listings are stored separately from the project engine:

`postflow:mvp:production-marketplace-listings:v1`

This keeps the seeded project/deliverable engine untouched and lets the public Marketplace read user-created listings.

## Files changed

- `src/app/lib/newProductionMarketplaceBridgeService.ts`
- `src/app/components/project/CreateProjectDialog.tsx`
- `src/app/lib/publicMarketplaceService.ts`
- `src/app/lib/marketplaceStaffingMockService.ts`
- `src/app/lib/mockMvpStateService.ts`

## Behaviour

### CreateProjectDialog

Adds a default-on option:

- Publish marketplace listing

When enabled, the user can set:

- first open role
- compensation model
- marketplace terms summary
- location
- production window

After the production is created, the listing is persisted to localStorage and becomes visible on Marketplace, Discovery, Landing featured projects, and stats through `publicMarketplaceService`.

### Public Marketplace

`publicMarketplaceService` now merges:

- seeded commercial projects
- generated production listings

Generated listings behave like normal marketplace projects for search, filtering, applications, and discovery.

### Application-to-staffing bridge

`marketplaceStaffingMockService` now resolves generated marketplace listing IDs back to the internal workspace project ID through the new bridge service.

This means applications to newly-created listings can still be moved through the producer pipeline and staffed into the correct production.

### QA panel

The mock state QA panel now knows about the new marketplace listing storage key so Admin/SuperAdmin can clear it during testing.

## Boundaries

This batch does not change:

- project engine
- deliverable engine
- approval engine
- schedule engine
- asset engine
- participation engine
- role routing
- project hierarchy seed data
- appStore mutation architecture

## Manual test

1. Log in as Admin or Producer.
2. Go to `/app/projects`.
3. Click New Production.
4. Keep starter deliverable enabled.
5. Keep Publish marketplace listing enabled.
6. Enter production name and role terms.
7. Create production.
8. Go to `/marketplace`.
9. Confirm the new production appears as a marketplace listing.
10. Apply to the generated role.
11. Log in as Admin/Producer.
12. Go to Deal Room / Offer application review.
13. Move the application to Offer.
14. Staff to Production.
15. Confirm the applicant appears in the original production team and can receive mock login access if needed.

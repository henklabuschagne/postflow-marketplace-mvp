# Marketplace Application Flow Polish Spec

## Purpose

This package improves the public marketplace application flow so the UI explains how a role moves from an open opportunity into producer review and eventual Deal Room terms.

It is intentionally limited to public marketplace UI, mock state, and content clarity.

## Scope

Included:

- role commercial terms visibility
- cash / points / hybrid application preference
- applicant availability capture
- applicant portfolio/reel capture
- mock application review pipeline
- seeded producer review states
- project-specific application preview inside marketplace detail modal
- global marketplace application pipeline preview

Excluded:

- project engine changes
- deliverable workflow changes
- routing changes
- approval engine changes
- real backend/API changes
- real file upload/storage
- real producer decision mutations

## Files changed

- `src/app/lib/publicMarketplaceService.ts`
- `src/app/components/commercial/CommercialModals.tsx`
- `src/app/components/commercial/MarketplaceApplicationFlow.tsx`
- `src/app/pages/MarketplacePage.tsx`

## Design rules

### 1. Keep applications mock-backed

Applications are stored in browser localStorage under the existing public marketplace mock state. This keeps the flow demonstrable without pretending a backend exists.

### 2. Make compensation choices visible

The application form now captures whether the applicant accepts listed terms or wants to negotiate fixed fee, participation points, or hybrid compensation.

### 3. Make producer review visible but non-mutating

The producer-facing pipeline is read-only mock state for now. It shows submitted, shortlisted, interview, offer, and declined states, but it does not yet allow real producer decisions.

### 4. Do not touch project/deliverable systems

This package must not change existing project management, deliverable management, versions, approvals, schedules, assets, or workflow state.

## Future API boundary

The future real API should replace methods in `publicMarketplaceService` first:

- `submitMarketplaceApplication`
- `listMarketplaceApplications`
- `getApplicationPipelineSummary`

The public pages should not need a rewrite when that happens.

## Test checklist

1. Open `/marketplace`.
2. Confirm the application flow explainer is visible.
3. Open a project detail modal.
4. Confirm open roles show commercial terms.
5. Click Apply.
6. Submit name, email, compensation preference, proposed fee/points, availability, cover letter, and portfolio URL.
7. Confirm success state appears.
8. Reopen the marketplace and confirm the application appears in the pipeline.
9. Confirm no project or deliverable pages changed because of this package.

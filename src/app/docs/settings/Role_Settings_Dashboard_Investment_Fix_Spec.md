# Role Settings, Dashboard Mock Data, and Investment ROI Fix Spec

## Purpose

This change stabilises four issues found after the app started running locally:

1. The Investments page had a `ROI Projections` tab trigger, but no matching tab content.
2. Talent/viewer/client users could see tenant-level settings that should only belong to tenant/admin users.
3. The top-right profile menu was clipped by the top bar overflow rule, making profile/logout actions appear broken.
4. The dashboard used one hardcoded mock financial dataset for multiple roles, making talent users look like they all had the same money, deals, and projects.

## Non-goals

This change does not alter routing, backend contracts, RBAC route guards, project permissions, authentication logic, or real API integration.

## Settings visibility policy

### Visible to all app users

- Profile
- Notifications
- Appearance
- Security

These are personal account settings and are safe for Admin, Producer, Talent, Viewer, and Client roles.

### Tenant Admin only

- Integrations
- Storage
- Billing
- API Tokens
- Webhooks
- Org Security

These configure the tenant/business environment, billing, or developer/security surface area and should not be visible to normal talent, viewers, or clients.

### Tenant Admin and Producer

- Workflows
- AI

These are operational settings. Producer can see them because the Producer role manages project execution, but Producer should not receive billing, token, webhook, org-security, storage, or integration administration.

### Normal users hidden settings

For Talent, Viewer, and Client roles, hide:

- Integrations
- Storage
- Billing
- Workflows
- API Tokens
- Webhooks
- Org Security
- AI administration

A small personal-settings notice is shown so the UI explains why tenant-level settings are not present.

## Dashboard mock data policy

The dashboard now reads from `src/app/lib/userDashboardMockData.ts`.

Each demo user can have a distinct commercial/dashboard scenario:

- Admin: organisation-wide revenue, contracts, margin, payables, and organisation payments.
- Producer: managed production value, milestones, and producer alerts.
- Editor: editing-specific earnings and assignments.
- Colorist: grading/HDR-specific earnings and assignments.
- VFX Artist: shot/package-specific earnings and assignments.
- Sound Designer: ADR/foley/mix-specific earnings and assignments.
- Music Composer: composition/publishing-specific earnings and assignments.

This keeps the mock app realistic without changing app features.

## Investment ROI tab policy

The `ROI Projections` tab now has content:

- Conservative/base/upside ROI cards.
- Six-month projection chart.
- Recoupment waterfall forecast.
- Forecast assumptions.

The content is mock-only and does not claim backend persistence.

## Profile menu fix

The top bar was using `overflow-hidden`, which can clip absolutely positioned dropdown content. The top bar now uses `overflow-visible`, while the scrollable nav section remains horizontally contained.


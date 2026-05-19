# PostFlow Responsive Width Stabilisation Spec

## Goal

Make every routed page use the full available parent/container width without causing document-level horizontal scrolling.

This pass does not redesign features, change business logic, wire APIs, or hide data. It standardises page width behaviour and converts overflow-prone areas into local scroll regions only where the UI genuinely needs horizontal movement, such as tab bars or timeline/table style components.

## Design rules

1. The document/body/root must never horizontally scroll.
2. The routed app shell must be `w-full`, `max-w-full`, `min-w-0`, and `overflow-x-hidden`.
3. Pages should fill the routed container, not sit inside accidental narrow wrappers.
4. Cards, filters, nav bars, tabs, and grids must be allowed to shrink by using `min-w-0` context.
5. Horizontal scrolling is only allowed inside explicit local containers, for example tab strips or large tables.
6. Public pages and authenticated pages should use the same layout principles, but public pages can keep full-bleed hero visuals.
7. Do not solve layout issues by adding arbitrary fixed widths.
8. Do not globally force tables or Gantt/timeline internals to wrap; those components should own local scroll behaviour.

## New shared layout primitive

`src/app/components/layouts/PageShell.tsx`

The `PageShell` component is the standard routed page wrapper. It provides:

- full width
- no max-width cap
- `min-w-0` shrinking context
- safe responsive padding
- document-level horizontal overflow protection

Use it for any new route-level page.

## Global CSS rules

`src/styles/globals.css` now includes PostFlow responsive width rules:

- `html`, `body`, and `#root` are locked to 100% width.
- document-level horizontal overflow is hidden.
- `.pf-page-shell` gives descendants a safe `min-width: 0` context.
- `.pf-local-x-scroll` is available for explicit local horizontal scroll zones.

## Pages/components updated

### App shell

- `ProtectedLayout.tsx`
- `PublicLayout.tsx`
- `GlobalTopBar.tsx`
- `PublicTopBar.tsx`

These now protect the route viewport from overflow and reduce the chance that navigation items push the whole app wider than the screen.

### Route pages

- `DashboardPage.tsx`
- `ProjectsPage.tsx`
- `MarketplacePage.tsx`
- `DiscoveryPage.tsx`
- `TalentNetworkPage.tsx`
- `TalentProfilePage.tsx`
- `InvestorDashboardPage.tsx`

These now use `PageShell` where appropriate.

### Delegated page components

- `ActivityFeedPage.tsx`
- `ApprovalsPage.tsx`
- `NotificationsPage.tsx`
- `SettingsPage.tsx`
- `TeamsPage.tsx`
- `AnalyticsPage.tsx`
- `DeliverablesListView.tsx`
- `ProjectDetailLayout.tsx`
- `ClientReviewPortal.tsx`

These now have safer width constraints, responsive padding, and local horizontal handling.

## Intentional non-changes

The following were not converted into fully responsive implementations in this pass because they require deeper feature-level design checks:

- Gantt/timeline internals
- large table/detail layouts
- schedule right-side panels
- messaging windows
- deeply nested workflow widgets

Those should be reviewed in the next pass per feature area, not globally patched.

## Acceptance criteria

A page passes this width review when:

1. No document-level horizontal scrollbar appears at mobile, tablet, laptop, or wide desktop widths.
2. The page fills the available routed container width.
3. Cards and grids wrap instead of forcing viewport overflow.
4. Search/filter bars stack cleanly on smaller widths.
5. Tab strips scroll locally if they cannot fit.
6. Full-bleed public hero sections do not leak outside the viewport.
7. Project/workflow pages keep complex components usable without breaking the app shell.

## Regression test checklist

After copying these files, run:

```bash
npm install
npm run build
```

Then manually check these routes at 390px, 768px, 1024px, 1440px, and ultrawide:

- `/`
- `/marketplace`
- `/discovery`
- `/talent`
- `/talent/:talentId`
- `/app/dashboard`
- `/app/projects`
- `/app/projects/:projectId`
- `/app/projects/:projectId/deliverables/:deliverableId`
- `/app/notifications`
- `/app/approvals`
- `/app/activity`
- `/app/settings`
- `/app/teams`
- `/app/platform`
- `/app/review`

Use the browser console check below on every route:

```js
document.documentElement.scrollWidth > document.documentElement.clientWidth
```

It should return `false` for normal pages. If it returns `true`, inspect the widest element before changing global CSS:

```js
[...document.querySelectorAll('*')]
  .map(el => ({ el, width: el.scrollWidth, client: el.clientWidth }))
  .filter(x => x.width > x.client + 1)
  .sort((a, b) => b.width - a.width)
  .slice(0, 20)
```

## Next recommended width pass

Review the deepest interactive components individually:

1. Schedule/Gantt views
2. Messaging hub/chat window
3. Project workspace stream
4. Version control and asset management tables
5. Admin/platform tables and logs

Do these one feature area at a time so the layout system remains predictable.

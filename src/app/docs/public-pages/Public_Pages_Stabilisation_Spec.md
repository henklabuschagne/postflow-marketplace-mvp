# Public Pages Stabilisation Spec

## Scope

This change covers only the public commercial-facing pages:

- Landing page
- Marketplace page
- Discovery page
- Talent Network page
- Talent Profile page
- Shared commercial cards/modals used by those pages
- Public layout/footer links

The goal is not to complete the full marketplace backend. The goal is to stabilise navigation, stop fake write actions from pretending to work, and create a service boundary so real marketplace/talent/discovery APIs can be wired one feature at a time.

## Consensus Decisions

### 1. Navigation should be real or visibly unavailable

Buttons that can safely route to existing pages should route to those pages.

Examples:

- `Post a Project` routes to `/signup`
- `Browse Talent` routes to `/talent`
- `Explore Lineup` routes to `/marketplace`
- `Claim Your Credits` routes to `/signup`
- `See All` routes to `/marketplace`

Buttons that do not have a real route or backend action yet must be disabled and carry a clear tooltip/label.

Examples:

- Trailer playback
- Marketplace advanced filters
- Marketplace view switching
- Talent location filter
- Talent advanced filters
- Book talent
- Share profile
- External portfolio link
- Showreel playback
- Write review
- Bookmark title
- Community list detail pages

### 2. Public write actions must not fake success

The previous prototype used local delay + success toast patterns for actions such as applying for a role or sending a talent inquiry. Those are unsafe because they imply data was submitted.

Current policy:

- Application forms may remain visible as future API contracts.
- Submit buttons are disabled until the relevant backend endpoint exists.
- Dialogs explain that the form is not connected yet.
- No fake application, booking, or deal-room records should be created.

The central flag is:

```ts
PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED = false
```

This flag lives in:

```txt
src/app/lib/publicMarketplaceService.ts
```

Do not enable this flag until real API methods exist and route-level/user-level authorization is confirmed.

### 3. Public pages should not import mock data directly

Marketplace, discovery, talent list, and talent profile pages now consume:

```ts
publicMarketplaceService
```

The service is still backed by the existing mock data today, but it creates a controlled seam for future API wiring.

When replacing the mock implementation, keep the page contracts stable:

```ts
listMarketplaceProjects(filters)
listDiscoveryProjects()
listTalent(filters)
getTalentProfile(talentId)
```

### 4. Filtering may be client-side until API exists

The marketplace and talent search/filter behaviours are now real client-side filters against the service-backed data.

Implemented now:

- Marketplace search checks title, synopsis, format, stage, budget, genres, open role titles, departments, compensation mode, and role requirements.
- Marketplace genre badges apply and clear a real filter.
- Marketplace studio dropdown applies a demo filter instead of a broken placeholder.
- Talent search checks name, role, department, bio, skills, verified credits, and credit years.
- Talent department tabs apply real client-side filtering.

Future API wiring should move these filters server-side or service-side without changing page components.

## Files Changed

```txt
src/app/lib/publicMarketplaceService.ts
src/app/components/common/UnavailableAction.tsx
src/app/components/layouts/PublicLayout.tsx
src/app/pages/MarketplacePage.tsx
src/app/pages/DiscoveryPage.tsx
src/app/pages/TalentNetworkPage.tsx
src/app/pages/TalentProfilePage.tsx
src/app/components/commercial/CommercialComponents.tsx
src/app/components/commercial/CommercialModals.tsx
src/app/components/commercial/TalentComparisonView.tsx
```

## Next Safe Backend Wiring Order

### Phase 1 — Read-only public data

Start with read-only APIs. These are low-risk because they do not mutate data.

1. Marketplace project listing
2. Marketplace project detail
3. Talent listing
4. Talent profile detail
5. Discovery/trending/featured lists

Recommended service methods to replace first:

```ts
publicMarketplaceService.listMarketplaceProjects
publicMarketplaceService.listTalent
publicMarketplaceService.getTalentProfile
publicMarketplaceService.listDiscoveryProjects
```

### Phase 2 — Write-intent actions behind authentication

Only after read APIs are stable:

1. Apply for role
2. Hire/inquire talent
3. Create deal room
4. Bookmark project/title
5. Save community list
6. Write producer review
7. Share profile/link generation

Before enabling these, confirm:

- User must be authenticated where required.
- Tenant/project context is resolved correctly.
- API validates permissions server-side.
- UI cannot create fake success if API fails.
- The write action returns a real persisted ID or clear failure.

### Phase 3 — Media actions

Trailer and showreel playback should wait until the media source contract is final.

Confirm first:

- Public vs private media access
- Signed URL/token requirements
- Watermarking rules
- Playback analytics requirements
- Client/talent/project visibility rules

## Known Items Still Intentionally Pending

The following are deliberately not wired in this change:

- Real marketplace API calls
- Real talent API calls
- Authentication-aware public CTA routing
- Trailer playback
- Showreel playback
- Terms page
- Privacy page
- Contact page
- Actual submit/apply/hire/deal-room creation
- Bookmark persistence
- Review submission
- Community list detail pages

These were left disabled or marked as pending to avoid introducing chaos or false functionality.

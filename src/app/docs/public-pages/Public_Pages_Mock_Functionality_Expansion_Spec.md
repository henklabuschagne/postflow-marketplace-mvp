# Public Pages Mock Functionality Expansion Spec

## Scope

This change expands the public-facing areas only:

- Main landing page
- Marketplace
- Discovery
- Talent network
- Talent profile
- Commercial public components/modals used by those pages

The change intentionally does not alter:

- Authentication
- RBAC
- Protected app routing
- Tenant/project access rules
- Internal project workspace features
- Backend/API contracts

## Implementation principle

The public pages should now feel interactive while still being safe. All writes are mock writes through `publicMarketplaceService` and are stored locally in browser `localStorage` under a public mock state key.

This means the demo can show realistic behaviour without pretending that a real backend API exists.

## Data boundary

All public marketplace/discovery/talent data is read through:

```txt
src/app/lib/publicMarketplaceService.ts
```

Expanded base mock data lives in:

```txt
src/app/lib/commercialMockData.ts
```

Type additions live in:

```txt
src/app/types/commercial.types.ts
```

## Mock functionality enabled

### Marketplace

Enabled:

- Studio filtering
- Search filtering
- Genre filtering
- Stage filtering
- Budget filtering
- Grid/list display toggle
- Project detail modal
- Open-role application form
- Mock application submission into local mock store
- Mock resume upload feedback

### Discovery

Enabled:

- Mock trailer playback modal
- Mock trailer-play tracking
- Community lists from service data
- Watchlist/bookmark toggle into local mock store
- Trending titles from expanded mock projects

### Talent network

Enabled:

- Search by name, skill, role, credit, location, or rate
- Department tabs
- Location filter
- Availability filter
- Candidate compare list
- Mock deal-room handoff through talent inquiry modal

### Talent profile

Enabled:

- Book talent / inquiry modal
- Mock inquiry submission into local mock store
- Share profile link
- External portfolio button
- Mock showreel playback modal
- Producer review form
- Mock review submission into local mock store
- Profile metrics from expanded talent data

### Landing page

Enabled:

- Public stats from the same marketplace service
- Featured hiring productions from marketplace data
- Dynamic featured talent callout

## Mock-store contract

The public mock store currently tracks:

- Applications
- Talent inquiries
- Bookmarked projects
- Trailer plays
- Shared talent profiles
- Submitted talent reviews

These are not synced to the backend. When real APIs are added, replace the implementation inside `publicMarketplaceService` and keep page-level flow unchanged.

## Follow-up when real APIs exist

Replace these methods first:

```txt
listMarketplaceProjects
listDiscoveryProjects
listTalent
getTalentProfile
submitMarketplaceApplication
createTalentInquiry
submitTalentReview
toggleProjectBookmark
recordTrailerPlayback
shareTalentProfile
```

Do not wire API calls directly inside page components.

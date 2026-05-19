# PostFlow Migration Plan — Production-Grade Architecture

**Status:** Phases 0–9 COMPLETE | Phase 0.5 DEFERRED | Next: Phase 10

---

## Overview

A strict 10-phase migration plan for PostFlow, a zero-knowledge encrypted post-production collaboration platform. Each phase follows the 5-layer architecture pattern:

1. **Types** — TypeScript interfaces/types in `/types/*.types.ts`
2. **Store** — State + CRUD + computed getters in `/lib/appStore.ts`
3. **API** — Mock API module in `/lib/api/*.ts` using `mockApiCall`/`successResponse`/`errorResponse`
4. **Hook** — Reactive reads + async actions in `/hooks/useAppStore.ts`
5. **UI** — Components in `/components/**/*.tsx` wired via `useAppStore()` hook

The architecture spec lives at `/docs/FRONTEND_MOCK_API_ARCHITECTURE.md`. The product feature spec lives at `/docs/PostFlow-Documentation.md`. The database/pipeline design reference lives at `/docs/designs.md`.

---

## Phase 0: Core Architecture Migration — COMPLETE

Migrated the entire application from scattered state management to the centralized store + mock API architecture.

### Phase 0 Deliverables
- **AppStore** (`/lib/appStore.ts`) — Event-emitter pattern with `_persist()`/`_hydrateFromStorage()` covering 18+ domains (projects, deliverables, approvals, notifications, preferences, activity, team, schedule, assets, comments, messages, fileVersions, timelineComments, externalStorageLinks, userAvailability, changeRequests, invitations, customTeams, featureFlags, timelineData, versionControlAssets, versions)
- **Mock API Layer** (`/lib/api/*.ts`) — Domain-specific modules (projects, deliverables, approvals, notifications, activity, preferences, teams, schedule, assets, comments, messaging, versionControl, fileVersions, userAvailability, changeRequests, customTeams, featureFlags, versions) using `mockApiCall`/`successResponse`/`errorResponse` from `/lib/api/config.ts`
- **API Barrel** (`/lib/api/index.ts`) — Namespaced `api` object for tree-shaking-friendly imports
- **Hook Layer** (`/hooks/useAppStore.ts`) — Reactive subscriptions with `reads` (sync getters) and `actions` (async API-backed mutations), slice-based re-renders
- **Utility Hooks** (`/hooks/useApi.ts`) — `useApiCall` and `useApiMutation` generic hooks
- **Component Migration** — All components migrated to `useAppStore()` pattern; only `DevApiPanel.tsx` retains direct `appStore` access
- **Auth Context** (`/contexts/AuthContext.tsx`) — Mock user management with role switching
- **Permissions Engine** (`/lib/permissionsEngine.ts`) — RBAC with 9 roles, workflow-level access control

### Phase 0.6: Permissions Filters — COMPLETE
- Role-based filtering across all domain views
- `usePermissions` and `useRBAC` hooks
- Producer treated as `isOrgAdmin: true`
- `PermissionsContext` has no `role` field — use `user?.role` from `useAuth()` or `ctx.isOrgAdmin` from `useRBAC()`

### Phase 0.5: DevApiPanel Testing Infrastructure — DEFERRED
- Additional DevApiPanel controls for testing store operations
- Deferred to avoid blocking feature work

---

## Phase 1: Production Hierarchy — COMPLETE

Added episode/sequence/shot hierarchy for TV, film, and VFX-heavy productions.

**designs.md reference:** Part 1 (Production Tracking Schema — Episodes, Sequences, Shots tables)

### Phase 1 Deliverables
- **Types** (`/types/production.types.ts`) — `Episode`, `Sequence`, `Shot`, `ShotStatus`, hierarchy interfaces
- **Store** — `_episodes`, `_sequences`, `_shots` state arrays with CRUD methods, persistence/hydration
- **API** (`/lib/api/episodes.ts`, `/lib/api/sequences.ts`, `/lib/api/shots.ts`) — Full CRUD endpoints
- **Hook** — `episodes`, `sequences`, `shots` reactive slices + read/action methods
- **Mock Data** (`/lib/productionMockData.ts`) — Sample episodes, sequences, shots for `project-1`
- **UI Components:**
  - `EpisodesList.tsx` — Episode management with status badges
  - `SequencesList.tsx` — Sequence management per episode
  - `ShotsList.tsx` — Shot list with status, priority, assignment
  - `ShotDetailPanel.tsx` — Shot detail view with version history
  - `ShotManagement.tsx` — Orchestrator component with hierarchy navigation
  - `ShotProgressDashboard.tsx` — Visual progress tracking
  - `BulkShotImport.tsx` — CSV/text bulk import
  - `FrameAnnotationCanvas.tsx` — Frame-level annotation drawing
  - `MentionCommentInput.tsx` — @mention-enabled comment input

---

## Phase 2: Version Dependency Graph — COMPLETE

Tracks how editorial changes ripple through VFX, color, audio, subtitles, and delivery — automatically detecting and cascading outdated status.

**designs.md reference:** Version Dependency Graph (sections 1–19) + Shot Lineage Graph

### Phase 2 Deliverables
- **Types** (`/types/dependency.types.ts`) — `VersionDependency`, `VersionDependencyGraph`, `VersionDependencyNode`, `VersionDependencyEdge`, `InvalidationResult`, `ImpactPreview`, `CreateDependencyRequest`, `DependencyType` (source, video, audio, vfx, subtitle, reference)
- **Store** — `_versionDependencies` state, dependency CRUD, `getVersionDependencyGraph()`, `getInvalidationResult()`, `getImpactPreview()`, `markDependentsOutdated()` (recursive cascade), `getOutdatedVersions()`, `getSmartRebuildOrder()`
- **API** (`/lib/api/versionDependencies.ts`) — Dependency CRUD, graph query, invalidation, impact preview, rebuild suggestions
- **Hook** — `versionDependencies` reactive slice + full read/action coverage
- **UI Components:**
  - `DependencyGraphView.tsx` — Visual node-edge graph (interactive DAG)
  - `DependencyEditor.tsx` — Add/remove dependencies with type selection
  - `OutdatedBanner.tsx` — Warning banner for outdated versions
  - `RebuildSuggestions.tsx` — Smart rebuild order suggestions
  - `VersionImpactWarning.tsx` — Pre-upload impact preview

---

## Phase 3: Configurable Workflow State Machine — COMPLETE

Replaced hardcoded workflow statuses with a template-driven state machine supporting custom states, transitions, and per-deliverable template overrides.

**designs.md reference:** Event Architecture / Workflow Synchronization

### Phase 3 Deliverables
- **Types** (`/types/workflowTemplate.types.ts`) — `WorkflowTemplate`, `WorkflowStateDefinition`, `WorkflowTransitionRule`, `WorkflowStateGroup`, `DeliverableTemplateAssignment`
- **Store** — `_workflowTemplates`, `_deliverableTemplateAssignments` state, CRUD methods, `getEffectiveTemplate()` for deliverable-aware lookups
- **Workflow Status Store** (`/lib/workflowStatusStore.ts`) — `getValidTransitions()`, `getStatusLabel()`, `getStatusColor()`, `getStatusDotColor()` — all accept optional `deliverableId` for template-aware lookups
- **Workflow Bridge** (`/lib/workflowBridge.ts`) — Cross-domain side effects: status change → schedule sync, activity feed, notifications, approval invalidation
- **API** (`/lib/api/workflowTemplates.ts`) — Template CRUD, state/transition management, deliverable assignment
- **Hook** — Template reads/actions in `useAppStore`
- **UI Components:**
  - `WorkflowStateGraphEditor.tsx` — Visual state machine editor with drag-and-drop
  - `WorkflowTemplatesPage.tsx` — Template management admin page
  - Workflow comparison helpers: `WORKFLOW_NAME_TO_TAB`, `WORKFLOW_NAME_TO_KEY` for case-insensitive alias handling

---

## Phase 4: Comment System Enhancements — COMPLETE

Advanced commenting features for professional review workflows.

**designs.md reference:** Part 2 (Timeline Comment Architecture — carry-forward, heatmap, filters, status, annotations)

### Phase 4 Deliverables
- **Types** (`/types/comment.types.ts`) — `UnifiedComment`, `CommentGroup`, `CommentHeatmapBucket`, `CommentCarryForwardResult`, `DuplicateCommentGroup`, comment priority/visibility enums
- **Store** — Unified comment methods, heatmap generation, carry-forward algorithm, duplicate detection, priority/visibility filtering
- **API** (`/lib/api/comments.ts`) — Comment CRUD with priority, visibility, carry-forward, heatmap queries
- **Hook** — Comment reads/actions in `useAppStore`
- **UI Components:**
  - `CommentCarryForwardDialog.tsx` — Review/approve carried-forward comments between versions
  - `CommentHeatmap.tsx` — Visual density heatmap on timeline
  - `CommentPriorityBadge.tsx` — Priority indicator (Critical, High, Normal, Low)
  - `CommentVisibilityBadge.tsx` — Visibility scope indicator (Public, Internal, Department, Private)
  - `CommentVisibilityPicker.tsx` — Visibility selection UI
  - `ClientFeedbackGatePanel.tsx` — Client feedback triage before sharing internally
  - `FeedbackTriagePanel.tsx` — Department-level feedback routing
  - `OfflineNotesImporter.tsx` — Import handwritten/PDF notes as comments

### Phase 4 Deferred Items
- [x] Wire `CommentCarryForwardDialog` trigger into the version creation flow — deferred to `pendingCarryForwardRef` pattern, activates after LinkFilesToVersionDialog closes (onClose or onFilesLinked)
- [x] Wire `CommentHeatmap` `onClick` to scroll to the relevant comment — `handleHeatmapClick` in `WorkflowComments.tsx` finds first comment in bucket range, expands displayedCount if needed, scrolls via `data-comment-id` attribute, applies 2s highlight

---

## Phase 5: Approval & Locking System — COMPLETE

Multi-level approval chains, version/workflow locking, picture lock enforcement, and approval-version binding integrity.

**designs.md reference:** Part 1 (Approvals table, Review types) + Dependency Locking (section 16)

### Phase 5 Deliverables
- **Types** (`/types/approval.types.ts`) — `ApprovalChainReviewer`, `ApprovalLevel`, `WorkflowLock` + Phase 5 fields on `StoreApproval` (`approvalChain`, `currentLevel`, `versionId`, `versionChecksum`, `checksumValid`)
- **Store** — `lockVersion()`, `unlockVersion()`, `getLockedVersions()`, `lockWorkflow()`, `unlockWorkflow()`, `isWorkflowLocked()`, `getWorkflowLock()`, `getLockedWorkflows()`, `submitChainReviewerDecision()`, `getApprovalChainProgress()`, `createChainApproval()`, `validateApprovalBinding()`, `invalidateApprovalsForVersion()` + `_workflowLocks` state with persistence/hydration
- **API** (`/lib/api/approvals.ts`) — 11 Phase 5 endpoints
- **Hook** — 6 Phase 5 reads + 11 Phase 5 actions + `workflowLocks` reactive slice
- **UI Components:**
  - `ApprovalChainView.tsx` — Multi-level approval chain visualization
  - `VersionLockBanner.tsx` — Version lock status banner with unlock button
  - `WorkflowLockBanner.tsx` — Workflow lock status banner
  - `PictureLockDialog.tsx` — Auto-triggered when Editing reaches terminal state
  - `ApprovalBindingWarning.tsx` — Warning when approval-version binding is invalid

### Phase 5 UI Integration
- **UnifiedDashboard.tsx** — `WorkflowLockBanner` above pipeline, lock badge per locked workflow row, `PictureLockDialog` auto-triggered on terminal Editing state, admin override flow for locked workflows, `deliverableWorkflowLocks` reactive memo
- **VersionControlView.tsx** — `WorkflowLockBanner` + `VersionLockBanner` above version content, admin unlock buttons
- **EnhancedTimeline.tsx** — Lock icon on locked workflow tabs, "Picture Lock"/"Locked" badge in version info bar
- **workflowBridge** — `checkPictureLockTrigger` auto-fires on editing terminal
- **ApprovalsPage** — Chain view toggle + binding warning inline

`MOCK_DATA_VERSION` bumped to 19.

---

## Phase 6: Reporting & Analytics — COMPLETE

Production metrics, team performance, workflow throughput, and approval analytics. All data computed from existing store domains (Phases 0–5).

**designs.md reference:** Final Production Architecture (Analytics worker), Event Store (analytics benefit)
**PostFlow-Documentation.md reference:** Section 5.17 (Analytics)

### Phase 6 Deliverables

- **Types** (`/types/analytics.types.ts`) — `ProjectAnalyticsMetric`, `OrgAnalytics`, `TeamAnalytics`, `TeamMemberAnalytics`, `WorkflowAnalytics`, `WorkflowStatusDuration`, `AnalyticsTimeSeries`, `AnalyticsTimeSeriesPoint`, `AnalyticsFilter`, `AnalyticsDateRange`, `AnalyticsTimeRange`, `WeeklyActivityPoint`, `WorkflowDistributionEntry`, `StatusBreakdownEntry`, `ReviewTrendPoint`, `AttentionItem`
- **Store** (`/lib/appStore.ts`) — Computed getters (no new state arrays — analytics are derived):
  - `getProjectAnalyticsMetric(projectId)` — deliverable/version/approval/comment aggregates
  - `getOrgAnalytics(orgId)` — org-wide rollup with weekly activity, workflow distribution, deliverable status breakdown, review trend, attention items
  - `getTeamAnalytics(projectId)` — per-member contribution stats with weekly activity trends
  - `getWorkflowAnalytics(deliverableId)` — per-workflow status durations, bottleneck detection, approval rates
  - Internal helpers: `_computeWeeklyActivity()`, `_computeWorkflowDistribution()`, `_computeDeliverableStatusBreakdown()`, `_computeReviewTrend()`, `_computeAttentionItems()`
- **API** — Two modules:
  - `/lib/api/analytics.ts` — `getProjectAnalytics`, `getOrgAnalytics`, `getTeamAnalytics`, `getWorkflowAnalytics`, `getAllProjectAnalytics`
  - `/lib/api/platformAnalytics.ts` — `getPlatformAnalytics`, `getOrganizationsBilling` (SuperAdmin, static mock data — platform-level metrics are a separate backend concern)
- **Hook** (`/hooks/useAppStore.ts`) — 4 sync reads (`getProjectAnalyticsMetric`, `getOrgAnalytics`, `getTeamAnalytics`, `getWorkflowAnalytics`) + 5 async actions (`getProjectAnalytics`, `getOrgAnalytics`, `getTeamAnalytics`, `getWorkflowAnalytics`, `getAllProjectAnalytics`)
- **UI Migration:**
  - `AnalyticsPage.tsx` — Fully migrated from hardcoded mock arrays to async `api.analytics.getOrgAnalytics()` fetch → loading state → reactive data-driven charts (Recharts). Expanded project detail now shows comment resolution rate.
  - `PlatformAnalytics.tsx` — Migrated from inline constants to async `api.platformAnalytics.getPlatformAnalytics()` + `getOrganizationsBilling()` fetch with loading state.
- **API Barrel** (`/lib/api/index.ts`) — Added `analytics` and `platformAnalytics` namespaces

---

## Phase 7: Client Review Portal & Share Links — COMPLETE

External-facing review interface for clients with secure share link access, client-side commenting, and approval workflows.

**designs.md reference:** Part 1 (Reviews table — client review type), Part 2 (Real-Time Collaboration, Comment Visibility)
**PostFlow-Documentation.md reference:** Sections 5.14 (Client Review Portal) + 5.15 (Share Links)

### Phase 7 Deliverables

- **Types** (`/types/shareLink.types.ts`) — Extended with `ClientReviewSession`, `ShareLinkAnalytics`, `ShareLinkViewer`
- **Store** (`/lib/appStore.ts`) — `_shareLinks`, `_shareLinkAccessLog`, `_clientReviewSessions` state arrays with persistence/hydration; CRUD: `createShareLink()`, `updateShareLink()`, `revokeShareLink()`, `getShareLinkById()`, `getShareLinkByToken()`, `getShareLinksForVersion()`, `getShareLinksForProject()`, `validateShareAccess()`, `trackShareLinkAccess()`, `getShareLinkAnalytics()`, `upsertClientReviewSession()`, `getReviewSessionsForLink()`; private helper `_generateToken()`
- **API** (`/lib/api/shareLinks.ts`) — 12 endpoints: CRUD, access validation, tracking, analytics, client review sessions, QR code generation
- **API Barrel** (`/lib/api/index.ts`) — Added `shareLinks` namespace
- **Hook** (`/hooks/useAppStore.ts`) — `shareLinks` reactive slice + 5 sync reads (`getShareLinksForVersion`, `getShareLinksForProject`, `getShareLinkById`, `getShareLinkAnalytics`, `getReviewSessionsForLink`) + 11 async actions (`createShareLink`, `updateShareLink`, `revokeShareLink`, `fetchShareLinksForVersion`, `fetchShareLinksForProject`, `validateShareAccess`, `trackShareLinkAccess`, `fetchShareLinkAnalytics`, `upsertClientReviewSession`, `fetchReviewSessions`, `generateShareLinkQRCode`)
- **UI Migration:**
  - `ShareLinkDialog.tsx` — Fully migrated from `/lib/utils/shareLinkService.ts` to store+API pattern via `useAppStore('shareLinks')`; `reads.getShareLinksForVersion()` for loading, `actions.createShareLink()` / `actions.revokeShareLink()` for mutations, `reads.getShareLinkAnalytics()` for inline analytics, inline `navigator.clipboard` for copy, inline QR code URL for QR display
  - `ClientReviewPortal.tsx` — Added `shareLinkId` prop, wired approval buttons (`Approve`/`Request Changes`) through `actions.upsertClientReviewSession()`, download button uses direct toast instead of dynamic import
  - `VersionControlView.tsx` — Added share link indicator badge per version in list view showing count of active share links

`MOCK_DATA_VERSION` bumped to 20.

### Phase 7 Audit — PASSED (7 bugs fixed)

1. **BUG (Store):** `trackShareLinkAccess` incremented `link.viewCount` for ALL actions (comment, download) — fixed to only increment for `action === 'view'`
2. **BUG (Store):** `trackShareLinkAccess` → `addNotification` passed invalid fields (`id`, `timestamp`, `read`) that conflict with `Omit<AppNotification, 'id' | 'timestamp' | 'isRead'>`, and was missing required `isImportant` — fixed to match `addNotification` contract
3. **BUG (Store):** `upsertClientReviewSession` matched on `s.reviewerEmail === reviewerEmail` which caused all sessions with `undefined` email to share a single session — fixed to also match on `reviewerName` as fallback when email is absent
4. **BUG (Store):** `upsertClientReviewSession` did not apply `update.decision`/`decisionNote`/`decisionAt` when creating a NEW session (only applied on update path) — fixed to set decision fields on initial creation
5. **BUG (Store):** `getShareLinkAnalytics` never populated `ShareLinkViewer.decision` from `_clientReviewSessions` — fixed to cross-reference sessions by `shareLinkId + reviewerEmail`
6. **BUG (UI):** `VersionControlView` called `reads.getShareLinksForVersion(version.id)` twice per version per render (once for `> 0` check, once for `.length` display) — fixed with single-call IIFE pattern
7. **BUG (UI):** `ShareLinkDialog` error handling used unsafe `(result.error as any).message` cast — fixed with proper `!result.success && result.error` type narrowing

**Dead code noted:** `/lib/utils/shareLinkService.ts` is no longer imported by any component (fully superseded by store+API) — can be removed in a future cleanup pass.

---

## Phase 8: Export & Delivery Pipeline — COMPLETE

Export system for comments, approvals, tasks, and timeline markers in multiple formats. Delivery package tracking for OTT outputs.

**designs.md reference:** Delivery Package Generator (sections 1–3), Multi-Asset Deliverables (section 14), QC Layer
**PostFlow-Documentation.md reference:** Section 5.16 (Export System)

### Phase 8 Scope

#### 8.1 Types — DONE
- Extended `/types/export.types.ts` with `ExportJob`, `ExportJobStatus`
- `DeliveryPackage`, `DeliveryPackageStatus`, `DeliveryAsset`, `DeliveryAssetType`
- `DeliveryManifest`, `DeliverySpec` (netflix/apple/amazon/disney/generic)
- `QCCheck`, `QCCheckStatus`, `QCReport`
- `CreateDeliveryPackageRequest`, `AddDeliveryAssetRequest`

#### 8.2 Store — DONE
- `_exportJobs: ExportJob[]` + `_deliveryPackages: DeliveryPackage[]` state
- StoreEvent entries: `'exportJobs'` | `'deliveryPackages'`
- `createExportJob()` — runs sync export via `exportToEDL`/`exportToCSV`/`exportToPDF`, tracks job result
- `getExportJobs(projectId?)`, `getExportJob(jobId)`, `deleteExportJob(jobId)`
- `createDeliveryPackage()`, `updateDeliveryPackage()`, `getDeliveryPackage()`, `getDeliveryPackagesForProject()`, `getDeliveryPackagesForDeliverable()`, `deleteDeliveryPackage()`
- `addDeliveryAsset()`, `removeDeliveryAsset()`
- `validateDeliveryPackage()` — runs 6–7 QC checks (video, audio, subtitles, spec-specific, version refs, min assets)
- `generateDeliveryManifest()` — builds spec-specific metadata JSON
- STORAGE_KEYS + _persist/_hydrate for both domains
- MOCK_DATA_VERSION bumped to 21

#### 8.3 API — DONE
- `/lib/api/exports.ts` — `createExportJob`, `getExportJobs`, `getExportJob`, `deleteExportJob`
- `/lib/api/delivery.ts` — `createDeliveryPackage`, `updateDeliveryPackage`, `getDeliveryPackage`, `getDeliveryPackagesForProject`, `getDeliveryPackagesForDeliverable`, `deleteDeliveryPackage`, `addDeliveryAsset`, `removeDeliveryAsset`, `validateDeliveryPackage`, `generateManifest`
- API barrel `/lib/api/index.ts` updated with `exports` and `delivery` namespaces

#### 8.4 Hook — DONE
- `exportJobs` and `deliveryPackages` reactive state slices
- Sync reads: `getExportJob`, `getExportJobs`, `getDeliveryPackage`, `getDeliveryPackagesForProject`, `getDeliveryPackagesForDeliverable`
- Async actions: `createExportJob`, `fetchExportJobs`, `fetchExportJob`, `deleteExportJob`, `createDeliveryPackage`, `updateDeliveryPackage`, `fetchDeliveryPackage`, `fetchDeliveryPackagesForProject`, `fetchDeliveryPackagesForDeliverable`, `deleteDeliveryPackage`, `addDeliveryAsset`, `removeDeliveryAsset`, `validateDeliveryPackage`, `generateDeliveryManifest`

#### 8.5 UI Integration — DONE
- **Migrated `ExportDialog.tsx`** — removed direct `exportService.ts` import; now routes through `actions.createExportJob()` → API → store
- **`DeliveryTrackingView.tsx`** — new component with delivery package list, status badges, expandable cards, QC report display, manifest preview, create/add-asset dialogs
- **QC validation UI** — inline QC report with per-check pass/fail/warning icons, category badges, detail text
- **Delivery Package Builder** — integrated into `DeliveryTrackingView` via `CreatePackageDialog` (spec selection) and `AddAssetDialog` (asset type, name, file path)

#### Dead code noted
- `/lib/utils/exportService.ts` is still imported by the store (for the sync export functions) but is no longer imported directly by any UI component. Its `exportItems` async wrapper and `downloadExportFile` are still used by the store's `createExportJob`.

---

## Phase 9: Event Architecture & Audit Trail — COMPLETE

Structured event store for all domain actions, full audit trail, and real-time collaboration readiness (WebSocket-ready architecture).

**designs.md reference:** Event Architecture (full section — Event Bus, Event Store, Event Consumers, Event Retry), Activity Log (table 17), Real-Time Collaboration
**PostFlow-Documentation.md reference:** Section 5.12 (Activity Feed — extend with structured events)

### Phase 9 Scope

#### 9.1 Types — COMPLETE
- `DomainEvent` — `id`, `eventType`, `payload`, `userId`, `userName`, `entityType`, `entityId`, `timestamp`, `projectId?`, `deliverableId?`, `beforeState?`, `afterState?`, `severity?`, `isSystemGenerated?`, `correlationId?`
- `EventType` — 50+ event types across 9 categories: Media, Workflow, Review, Approval, Project, Dependency, Lock, Delivery/Export, Share, System, Schedule
- `AuditEntry` — Computed view of DomainEvent with `actionLabel`, `detail`, `category`, `hasDiff`
- `AuditCategory` — 13 categories: Auth, Approval, Asset, Team, Project, System, Integration, Comment, Share, Security, Workflow, Delivery, Export
- `EventFilter` — Query params: `eventTypes`, `entityType`, `entityId`, `userId`, `projectId`, `deliverableId`, `dateFrom`, `dateTo`, `severity`, `correlationId`, `limit`, `offset`
- `EventSubscription` — Live subscriber with `eventTypes`, entity/project filters, callback
- `CreateSubscriptionRequest` — Request DTO for creating subscriptions
- `EventStats` — Aggregate stats: totals, by-type/entity/user breakdowns, 24h/7d counts, burst detection
- `UserPresence` — `userId`, `userName`, `status`, `currentView?`, `currentEntityId?`, `lastSeen`, `isTyping?`
- `EVENT_TYPE_META` — Static map of all EventType → { label, category, icon }

#### 9.2 Store — COMPLETE
- `_eventLog: DomainEvent[]` — append-only event store with localStorage persistence (last 500 events)
- `_eventSubscriptions: Map<string, EventSubscription>` — live event subscribers
- `_presence: UserPresence[]` — transient presence state (not persisted)
- `emitDomainEvent()` — core event emitter: records event, notifies subscribers, optionally creates ActivityEntry for backward compat
- `getEventLog(filter?)` — filtered query with date range, entity, user, severity, correlation, offset/limit
- `getAuditTrail(entityType, entityId)` — full entity history
- `getActivityTimeline(projectId, limit?)` — project-scoped event stream
- `getEventStats()` — analytics: totals, breakdowns, burst detection
- `subscribeToEvents(request)` / `unsubscribeFromEvents(id)` — WebSocket-ready subscriber pattern
- `updatePresence(presence)` / `cleanStalePresence()` — presence management
- `seedHistoricalEvents()` — auto-seeds from existing approvals, versions, comments, activity on first run
- Helper maps: `_eventTypeToActivityType()`, `_activityTypeToEventType()`, `_activityTypeToEntityType()`

#### 9.3 API — COMPLETE
- `/lib/api/events.ts` — 10 endpoints: getEventLog, getEvent, getAuditTrail, getActivityTimeline, getEventStats, subscribeToEvents, unsubscribeFromEvents, getPresence, updatePresence
- Added to API barrel (`/lib/api/index.ts`) as `api.events`

#### 9.4 Hook — COMPLETE
- `eventLog` and `presence` reactive slices added to `StoreSlice` type and `useAppStore`
- Reads: `getEventLog`, `getAuditTrail`, `getActivityTimeline`, `getEventStats`
- Actions: `fetchEvents`, `fetchEventStats`, `fetchAuditTrail`, `fetchActivityTimeline`, `subscribeToEvents`, `unsubscribeFromEvents`, `updatePresence`

#### 9.5 UI — COMPLETE
- **`AuditLogsPage.tsx`** — Fully rewritten: store-backed event log table with search, category filter, expandable rows showing payload JSON and before/after state diffs, severity badges, CSV export, pagination

#### Existing UI (enhanced):
- `/components/admin/AuditLogsPage.tsx` — Replaced hardcoded data with reactive `eventLog` store slice

---

## Key Conventions (All Phases)

These rules apply throughout the migration:

1. **`projectId` in `ProjectDetailLayout.tsx` is actually the deliverable ID** — named this way for routing convenience
2. **Mock data uses `'project-1'`** (not `'proj-1'`) as the canonical project ID
3. **Workflow comparisons must be case-insensitive** with alias handling via `WORKFLOW_NAME_TO_TAB` / `WORKFLOW_NAME_TO_KEY`
4. **Producers are `isOrgAdmin: true`** in the permissions engine
5. **API modules must use `mockApiCall`/`errorResponse`/`successResponse`** from `/lib/api/config.ts` — `createApiError` does not exist
6. **`AppNotification` has no `metadata` field** — extra context goes in the `message` string
7. **`storeActions` rename in `UnifiedDashboard.tsx`** avoids shadowing with a local `actions: DeliverableAction[]` variable
8. **Status chain functions accept optional `deliverableId`** — `getValidTransitions`, `getStatusLabel`, `getStatusColor`, `getStatusDotColor` in `workflowStatusStore.ts` for template-aware lookups
9. **`PermissionsContext` has no `role` field** — use `user?.role` from `useAuth()` or `ctx.isOrgAdmin` from `useRBAC()`
10. **Only `DevApiPanel.tsx` retains direct `appStore` access** — all other components use `useAppStore()` hook
11. **Components never import the data store directly** — all reads via reactive hook, all writes via async API layer

---

## designs.md Coverage Map

| designs.md Section | Phase | Status |
|---|---|---|
| Part 1: Production Tracking Schema (Users, Teams, Projects) | Phase 0 | COMPLETE |
| Part 1: Episodes, Sequences, Shots | Phase 1 | COMPLETE |
| Part 1: Versions, Tasks, Media Files | Phase 0 | COMPLETE |
| Part 1: Reviews, Approvals | Phase 5 | COMPLETE |
| Part 1: Comments, Timeline Markers, Attachments | Phase 4 | COMPLETE |
| Part 1: Activity Log | Phase 9 | COMPLETE — event log seeded from existing activity, audit logs UI rewritten |
| Part 2: Timeline Comment Architecture | Phase 4 | COMPLETE |
| Part 2: Comment Carry-Forward | Phase 4 | COMPLETE (dialog deferred from wiring) |
| Part 2: Comment Heatmap | Phase 4 | COMPLETE (onClick scroll deferred) |
| Part 2: Real-Time Collaboration | Phase 9 | PARTIAL — UserPresence types, presence store, subscription pattern ready; UI indicators deferred |
| Media Processing Pipeline | N/A | Backend concern — frontend mock uses placeholder player |
| Event Architecture / Workflow Sync | Phase 3 + 9 | COMPLETE — workflowBridge (P3) handles cross-domain sync; structured event store + audit trail (P9) |
| Version Dependency Graph | Phase 2 | COMPLETE |
| Shot Lineage Graph | Phase 2 | PARTIALLY COVERED (version-level deps; shot-level lineage implicit) |
| Delivery Package Generator | Phase 8 | COMPLETE |
| Studio Pipeline Blueprint (end-to-end) | All | ONGOING — aspirational architecture |

---

## PostFlow-Documentation.md Feature Coverage

| Feature (Section) | Phase | Status |
|---|---|---|
| 5.1 Project Management | Phase 0 | COMPLETE |
| 5.2 Deliverable Management | Phase 0 | COMPLETE |
| 5.3 Workflow Pipeline | Phase 3 | COMPLETE |
| 5.4 Timeline Review | Phase 0 | COMPLETE |
| 5.5 Annotations | Phase 0 | COMPLETE |
| 5.6 Version Control | Phase 0 + 2 | COMPLETE |
| 5.7 Scheduling | Phase 0 | COMPLETE |
| 5.8 Team Management | Phase 0 | COMPLETE |
| 5.9 Messaging | Phase 0 | COMPLETE |
| 5.10 Approvals | Phase 5 | COMPLETE |
| 5.11 Notifications | Phase 0 | COMPLETE |
| 5.12 Activity Feed | Phase 0 + 9 | COMPLETE — basic activity (P0) + structured domain events with audit trail (P9) |
| 5.13 Search & Command Palette | Phase 0 | COMPLETE |
| 5.14 Client Review Portal | Phase 7 | COMPLETE |
| 5.15 Share Links | Phase 7 | COMPLETE |
| 5.16 Export System | Phase 8 | COMPLETE |
| 5.17 Analytics | Phase 6 | COMPLETE |
| 5.18 Keyboard Shortcuts | Phase 0 | COMPLETE |
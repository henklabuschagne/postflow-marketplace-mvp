# PostFlow - Complete System Documentation

**Zero-Knowledge Encrypted Post-Production Collaboration Platform**

Version: MVP Mockup (Frontend-First Architecture)
Last Updated: March 9, 2026
MOCK_DATA_VERSION: 23

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [System Architecture](#2-system-architecture)
3. [Data Architecture & State Management](#3-data-architecture--state-management)
4. [Complete Feature List (Phases 0-9)](#4-complete-feature-list-phases-0-9)
5. [Roles & Permissions](#5-roles--permissions)
6. [Cross-Domain Integration Systems](#6-cross-domain-integration-systems)
7. [Type System Reference](#7-type-system-reference)
8. [Navigation & Routing](#8-navigation--routing)
9. [Settings, Configuration & Business Model](#9-settings-configuration--business-model)
10. [Backend Architecture](#10-backend-architecture)
11. [Third-Party Integrations](#11-third-party-integrations)
12. [Key Technical Conventions](#12-key-technical-conventions)
13. [File & Directory Structure](#13-file--directory-structure)
14. [Test Case Matrix](#14-test-case-matrix)

---

## 1. Product Overview

PostFlow is a zero-knowledge encrypted collaboration platform purpose-built for the post-production industry (film, television, music, and advertising). It enables producers, editors, colorists, VFX artists, sound designers, composers, and clients to collaborate on deliverables through structured workflows, timeline-based reviews, approval pipelines, real-time messaging, and scheduling -- all within a role-based permission model.

### Target Users

| User Type | Use Case |
|---|---|
| **Post-Production Houses** | Managing editorial, VFX, color, sound, and delivery workflows across film and TV projects |
| **Independent Producers** | Overseeing multi-deliverable projects with distributed freelance teams |
| **Music Studios** | Album and track-level mixing, mastering, and approval workflows |
| **Advertising Agencies** | Commercial cut reviews with multi-stakeholder client feedback |
| **VFX Studios** | Shot-level review pipelines with vendor collaboration |

### Core Value Propositions

- **Zero-knowledge encryption** -- content is encrypted end-to-end; the platform never has access to unencrypted media
- **Workflow-native** -- 10 post-production workflows (Editing, Color Grading, VFX, Sound Design, ADR, Foley, Music Scoring, Subtitles, QC, Delivery) are first-class citizens with dedicated workspace tabs
- **External storage streaming** -- media streams directly from Google Drive, Dropbox, or S3; PostFlow stores metadata and collaboration data, not media files
- **Per-project billing** -- pay only for active projects; pause or archive to reduce costs

---

## 2. System Architecture

### High-Level Architecture

```
+--------------------------------------------------+
|                  React Components                 |
|  (read reactive state, call async actions only)   |
+--------------------------------------------------+
          |  reads (sync)       |  writes (async)
          v                     v
+-------------------+  +------------------------+
|   useAppStore()   |  |   Mock API Layer       |
|   hook            |  |   /lib/api/*.ts        |
|   (reactive       |  |   (async functions     |
|    subscriptions) |  |    with simulated      |
|                   |  |    latency + errors)   |
+-------------------+  +------------------------+
          |                     |
          v                     v
+--------------------------------------------------+
|            Centralized Data Store                 |
|            /lib/appStore.ts                       |
|  (in-memory state + pub/sub + business logic)    |
+--------------------------------------------------+
```

### The Golden Rule

> Components NEVER import or call the data store directly. All reads go through a reactive hook (`useAppStore`). All writes go through the async API layer. The only exception is `DevApiPanel.tsx`, which retains direct `appStore` access for debugging.

### Frontend Tech Stack

| Technology | Purpose |
|---|---|
| **React 18** | Component framework |
| **TypeScript** | Type safety across the entire codebase |
| **Tailwind CSS v4** | Utility-first styling |
| **shadcn/ui** | Component library (Card, Button, Badge, Dialog, Tabs, etc.) |
| **Lucide React** | Icon system |
| **Recharts** | Analytics charts and graphs |
| **Sonner** | Toast notifications |
| **date-fns** | Date formatting and manipulation |

### Planned Backend Tech Stack

| Technology | Purpose |
|---|---|
| **.NET 8 (ASP.NET Core)** | REST API backend |
| **PostgreSQL** | Primary database |
| **Stripe** | Payment processing |
| **Google Drive API / OAuth 2.0** | External storage integration |
| **SignalR** | Real-time WebSocket communication |

### Layer Definitions

| Layer | File Location | Responsibility |
|---|---|---|
| **Centralized Data Store** | `/lib/appStore.ts` | In-memory state, CRUD operations, pub/sub, cross-domain side effects, mock seed data |
| **Mock API Layer** | `/lib/api/*.ts` | Async wrappers with simulated latency (100-400ms), `ApiResult<T>` response envelopes, input validation |
| **Hook Layer** | `/hooks/useAppStore.ts`, `/hooks/useApi.ts` | Reactive subscriptions, sync read helpers, async action methods |
| **Components** | `/components/**/*.tsx` | UI rendering; reads via hook, writes via `actions.*` or `api.*` |
| **Cross-Domain Bridges** | `/lib/workflowBridge.ts`, `/lib/messagingActions.ts`, `/lib/bridgeInit.ts` | Side-effect propagation between domains (workflow, schedule, messaging, notifications, activity) |
| **Permissions Engine** | `/lib/permissions.ts`, `/lib/permissionsEngine.ts` | RBAC enforcement, data filtering, action guards |

### API Response Envelope

All API functions return a discriminated union:

```typescript
type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };
```

### Persistence Strategy

- `localStorage` is used for persistence across page reloads
- A `MOCK_DATA_VERSION` cache-busting mechanism (currently version **23**) clears stale localStorage when the mock data schema changes
- `_persist()` serializes state to localStorage after mutations
- `_hydrateFromStorage()` restores state on app initialization
- Keys cleared include: all appStore domain keys, `workflowStatusStore`, and user session data

---

## 3. Data Architecture & State Management

### AppStore Domains (25+)

The centralized data store (`/lib/appStore.ts`) manages the following state domains, each with its own pub/sub subscription slice:

| Domain | Slice Name | Phase | Description |
|---|---|---|---|
| Projects | `projects` | 0 | Multi-org project hierarchy |
| Deliverables | `deliverables` | 0 | Video/audio deliverables within projects |
| Approvals | `approvals` | 0+5 | Approval pipeline items (StoreApproval) |
| Notifications | `notifications` | 0 | System-wide and project-scoped notifications |
| Activity | `activity` | 0 | Activity feed entries |
| Preferences | `preferences` | 0 | User preferences (theme, notifications, etc.) |
| Team Members | `teamMembers` | 0 | Per-project team membership |
| Schedule Tasks | `schedule` | 0 | Gantt/calendar/list tasks and milestones |
| Messages | `messaging` | 0 | Chat messages and conversations |
| Chats | `chats` | 0 | Chat room definitions |
| Comments | `comments` | 0+4 | Workflow-scoped comments with threads, polls, annotations |
| File Versions | `fileVersions` | 0 | Workspace file version history |
| Timeline Comments | `timelineComments` | 0 | Timecode-based review comments |
| External Storage Links | `externalStorageLinks` | 0 | Linked storage provider connections |
| User Availability | `userAvailability` | 0 | Team member availability for scheduling |
| Change Requests | `changeRequests` | 0 | Schedule change request workflow |
| Feature Flags | `featureFlags` | 0 | Platform-level feature toggles |
| Asset Folders/Tags | `assets` | 0 | Digital asset management folders and tags |
| Custom Teams | `customTeams` | 0 | Organization-wide team management |
| Invitations | `invitations` | 0 | Pending team member invitations |
| Version Control Assets | `versionControl` | 0 | Version tree and asset versioning |
| Timeline Data | `timeline` | 0 | Timeline playback mock data |
| Episodes | `episodes` | 1 | TV episode hierarchy |
| Sequences | `sequences` | 1 | Episode sequence containers |
| Shots | `shots` | 1 | Individual VFX/editorial shots |
| Version Dependencies | `versionDependencies` | 2 | Cross-workflow dependency graph |
| Workflow Templates | `workflowTemplates` | 3 | Configurable state machine templates |
| Workflow Locks | `workflowLocks` | 5 | Version/workflow lock state |
| Share Links | `shareLinks` | 7 | Secure share link tokens |
| Client Review Sessions | `clientReviewSessions` | 7 | External reviewer sessions |
| Export Jobs | `exportJobs` | 8 | Export job tracking (EDL/CSV/PDF) |
| Delivery Packages | `deliveryPackages` | 8 | Delivery package assembly and QC |
| Event Log | `eventLog` | 9 | Append-only domain event store |
| Presence | `presence` | 9 | Real-time user presence (transient) |

### API Modules (26 domains)

`/lib/api/` contains one module per domain:

| Module | File | Phase | Endpoint Count |
|---|---|---|---|
| Activity | `activity.ts` | 0 | 3 |
| Approvals | `approvals.ts` | 0+5 | 16+ |
| Assets | `assets.ts` | 0 | 6 |
| Change Requests | `changeRequests.ts` | 0 | 4 |
| Comments | `comments.ts` | 0+4 | 8+ |
| Custom Teams | `customTeams.ts` | 0 | 5 |
| Deliverables | `deliverables.ts` | 0 | 5 |
| Feature Flags | `featureFlags.ts` | 0 | 3 |
| File Versions | `fileVersions.ts` | 0 | 4 |
| Messaging | `messaging.ts` | 0 | 8 |
| Notifications | `notifications.ts` | 0 | 5 |
| Preferences | `preferences.ts` | 0 | 3 |
| Projects | `projects.ts` | 0 | 5 |
| Schedule | `schedule.ts` | 0 | 8 |
| Teams | `teams.ts` | 0 | 5 |
| User Availability | `userAvailability.ts` | 0 | 3 |
| Version Control | `versionControl.ts` | 0 | 6 |
| Versions | `versions.ts` | 0 | 5 |
| Episodes | `episodes.ts` | 1 | 5 |
| Sequences | `sequences.ts` | 1 | 5 |
| Shots | `shots.ts` | 1 | 6 |
| Version Dependencies | `versionDependencies.ts` | 2 | 7 |
| Workflow Templates | `workflowTemplates.ts` | 3 | 6 |
| Analytics | `analytics.ts` | 6 | 5 |
| Platform Analytics | `platformAnalytics.ts` | 6 | 2 |
| Share Links | `shareLinks.ts` | 7 | 12 |
| Exports | `exports.ts` | 8 | 4 |
| Delivery | `delivery.ts` | 8 | 10 |
| Events | `events.ts` | 9 | 10 |

Shared infrastructure:
- `/lib/api/config.ts` -- `mockApiCall`, `successResponse`, `errorResponse` helpers
- `/lib/api/types.ts` -- `ApiResult<T>`, `ApiError`, pagination types
- `/lib/api/index.ts` -- barrel export as `api.*` namespace

### Hook Layer (`/hooks/useAppStore.ts`)

The hook separates concerns:
- **`reads`** (sync) -- Direct state getters that trigger re-renders when underlying data changes
- **`actions`** (async) -- API-backed mutation methods that route through the mock API layer

```typescript
const { reads, actions } = useAppStore('projects', 'deliverables');

// Sync read (reactive)
const projects = reads.getProjects();

// Async write (via API layer)
await actions.createProject(data);
```

Slice-based subscriptions minimize unnecessary re-renders. Components subscribe only to the domains they need.

---

## 4. Complete Feature List (Phases 0-9)

### Phase 0: Core Architecture Migration (COMPLETE)

#### 4.1 Project Management

- **Multi-organization support** -- users belong to organizations; SuperAdmins manage multiple orgs
- **Project CRUD** -- create, edit, archive, delete projects with metadata (genre, format, resolution, frame rate)
- **Project hierarchy** -- Projects contain Deliverables, which contain Workflows
- **Project overview dashboard** -- stats, team, schedule health, recent activity
- **Project settings** -- name, description, team, workflows, metadata
- **Project team management** -- invite members, assign roles, set workflow access

#### 4.2 Deliverable Management

- **Deliverable CRUD** -- create, edit, delete deliverables within projects
- **Deliverable metadata** -- duration, FPS, resolution, aspect ratio, delivery date, episode number
- **Grid and list views** -- switchable layouts for browsing deliverables
- **Deliverable-level navigation** -- each deliverable has its own set of tabs (Workspace, Versions, Assets, Messages, Dashboard, Schedule, Shots, Delivery)

#### 4.3 Workflow System (10 Workflows)

Each deliverable has up to 10 independent workflows:

| Category | Workflows | Tab Components |
|---|---|---|
| **Picture** | Editing, Color Grading, VFX, Subtitles | `EditingTab.tsx`, `ColorGradingTab.tsx`, `VFXTab.tsx`, `SubtitlesTab.tsx` |
| **Sound** | ADR, Foley, Sound Design, Music Scoring | `ADRTab.tsx`, `FoleyTab.tsx`, `SoundDesignTab.tsx`, `MusicTab.tsx` |
| **Universal** | QC, Delivery | `QCTab.tsx`, `DeliveryTab.tsx` |

Each workflow has:
- **Status tracking** -- Not Started, In Progress, In Review, Approved, Blocked (extendable via templates in Phase 3)
- **Valid state transitions** enforced by a state machine (`workflowStatusStore.ts`)
- **Dedicated workspace tab** with workflow-specific comments (`WorkflowComments.tsx`)
- **Timeline player** with timecode-based review (`TimelinePlayer.tsx`)
- **Annotation overlay** for frame-by-frame markup (`AnnotationOverlay.tsx`) -- freehand, arrow, rectangle, circle, text tools with color picker, stroke width, undo/redo
- **Color-coded visual identity** consistent across schedule, dashboard, and pipeline views

#### 4.4 Timeline & Review

- **Video/audio player** with playback controls (play/pause, skip, volume, speed)
- **Timecode-based commenting** -- comments pinned to specific timecodes
- **Frame-accurate annotations** -- canvas-based drawing overlay with 5 tools
- **Comment threads** -- nested replies with resolution tracking
- **Comment polls** -- inline voting within comments
- **Comment-to-task conversion** -- producer can convert comments into schedule tasks
- **Version comparison** -- side-by-side visual comparison of different versions
- **Enhanced Timeline** (`EnhancedTimeline.tsx`) -- workflow tabs, version info bar, lock indicators

#### 4.5 Version Control

- **Version tree visualization** (`VersionTreeVisualization.tsx`) -- branching version history as interactive tree
- **Version CRUD** -- create, upload, delete versions
- **Version status tracking** -- Draft, In Review, Approved, Rejected, Archived, Outdated
- **Version comparison** (`VersionComparisonView.tsx`, `VisualVersionComparison.tsx`) -- side-by-side diff views
- **File linking** (`LinkFilesToVersionDialog.tsx`) -- associate external storage files with versions
- **Version details panel** (`VersionDetailsPanel.tsx`) -- metadata, linked files, comments, approval status
- **Branch types** -- main, editors-cut, directors-cut, producers-cut, client-cut, custom
- **Processing status** -- uploaded, processing, ready, failed

#### 4.6 Asset Management

- **Folder hierarchy** -- nested folder structure per project/deliverable
- **Asset upload** (`AssetUploadDialog.tsx`) -- drag-and-drop file upload with metadata
- **Asset tagging** (`CreateTagDialog.tsx`) -- custom color-coded tags for organization
- **Asset preview** (`AssetPreviewDialog.tsx`) -- inline preview for images, video, audio, documents
- **Folder CRUD** (`CreateFolderDialog.tsx`) -- create, rename, delete folders
- **Asset search** -- search by name, tag, type, or folder

#### 4.7 Messaging & Chat

- **Project-scoped channels** -- chat rooms linked to specific projects
- **Direct messages** -- 1:1 and group conversations
- **Slash commands** -- `/task`, `/approval`, `/deadline`, `/comment`, `/action`, `/edit`
- **@mention autocomplete** (`MentionAutocomplete.tsx`) -- mention team members with user search
- **#reference autocomplete** (`ReferenceAutocomplete.tsx`) -- reference deliverables, tasks, or approvals
- **Action cards** (`MessageActionCard.tsx`) -- rich message cards showing created tasks/approvals with action buttons
- **Reference cards** (`MessageReferenceCard.tsx`) -- inline previews of referenced entities
- **Chat settings** (`ChatSettingsDialog.tsx`) -- mute, notification preferences, member management
- **Message reactions** -- emoji reactions on messages
- **Message editing/deletion** -- edit or soft-delete sent messages
- **Slash command confirmation** (`SlashCommandConfirmDialog.tsx`) -- preview before executing commands

#### 4.8 Scheduling

- **Three views** -- Gantt chart (`GanttChartView.tsx`), Calendar (`CalendarView.tsx`), List (`ListView.tsx`)
- **Task CRUD** (`CreateTaskDialog.tsx`, `TaskDetailsDialog.tsx`) -- create, edit, delete tasks with full metadata
- **Milestone management** (`CreateMilestoneDialog.tsx`) -- create milestones with completion tracking
- **Task dependencies** -- define task relationships
- **User availability** (`UserAvailabilityDialog.tsx`) -- team members set availability windows
- **Change requests** (`ScheduleChangeRequestDialog.tsx`) -- non-admin users request schedule changes
- **Schedule notifications** (`ScheduleNotificationSettings.tsx`) -- configurable deadline alerts
- **Workflow-to-schedule bridge** -- workflow status changes auto-create/update schedule tasks
- **Overdue detection** -- automatic detection and toast alerts for overdue tasks
- **Schedule health indicator** -- On Track / At Risk / Delayed status
- **Schedule export** -- download schedule data
- **Workflow advance dialog** (`WorkflowAdvanceDialog.tsx`) -- completing a schedule task offers to advance linked workflow status
- **Schedule integration panel** (`ScheduleIntegrationPanel.tsx`) -- external calendar sync
- **Deep-link navigation** -- notification clicks navigate to specific tasks

#### 4.9 Unified Dashboard (`UnifiedDashboard.tsx`)

- **Action items panel** -- prioritized list of pending actions (approvals, reviews, overdue tasks, blockers)
- **Approval pipeline section** -- role-filtered pending approvals with review buttons
- **Recent activity feed** -- timeline of project events with navigation
- **Workflow pipeline** -- per-workflow status overview with task/comment counts, lock badges
- **Schedule overview** -- stats grid (total/in-progress/completed/blocked), upcoming tasks, health indicator
- **Comments section** -- recent unresolved comments with navigation
- **Dynamic action cards** -- context-aware action buttons (navigate to workspace, schedule, or messages)
- **Chat-originated item tracking** -- secondary "Messages" button for items created via slash commands
- **`storeActions` rename** -- avoids shadowing with local `actions: DeliverableAction[]` variable

#### 4.10 Notifications

- **Notification bell** (`NotificationBell.tsx`) -- real-time badge count in the top bar
- **Notification types** -- comment, mention, approval, version, deadline, task, status-change, system
- **Read/unread tracking** -- mark individual or all as read
- **Important flagging** -- star important notifications
- **Notification preferences** -- granular control over email and in-app notification types
- **Notification page** (`NotificationsPage.tsx`) -- full paginated notification history with filtering
- **`addNotification` signature** -- `Omit<AppNotification, 'id' | 'timestamp' | 'isRead'>` -- callers must NOT pass `id`, `timestamp`, or `isRead` (auto-generated), and MUST include the required `isImportant` field

#### 4.11 Activity Feed

- **Global activity feed** (`ActivityFeedPage.tsx`) -- all project activity in chronological order
- **Activity types** -- version upload, approval decision, status change, comment, deliverable created, project created, team change
- **Project scoping** -- activity filtered by user's accessible projects
- **User attribution** -- every entry shows who performed the action

#### 4.12 Search & Command Palette

- **Command palette** (`CommandPalette.tsx`) -- Cmd+K / Ctrl+K universal search
- **Category-based results** -- search, navigation, and action categories
- **Keyboard navigation** -- arrow keys, enter to execute

#### 4.13 Authentication

- **Mock auth service** -- email/password login with demo accounts
- **Login form** (`LoginForm.tsx`) -- quick-login buttons for each demo role
- **Sign-up form** (`SignUpForm.tsx`) -- registration flow
- **Auth context** (`AuthContext.tsx`) -- React context for current user state
- **Role switching** -- switch between 10 demo accounts to test RBAC

#### 4.14 Keyboard Shortcuts

- **Global shortcuts** -- Cmd+K (search), Cmd+/ (help), Escape (close dialogs)
- **Player shortcuts** -- Space (play/pause), J/K/L (shuttle), arrow keys (frame step)
- **Help dialog** (`KeyboardShortcutsHelp.tsx`) -- full shortcut reference via `?`

---

### Phase 1: Production Hierarchy (COMPLETE)

**Adds episode/sequence/shot hierarchy for TV, film, and VFX-heavy productions.**

#### 4.15 Episode Management

- **Episode CRUD** (`EpisodesList.tsx`) -- create, edit, delete episodes within TV projects
- **Episode status tracking** -- not-started, in-progress, in-review, approved, locked, delivered
- **Episode stats** -- total sequences, total shots, approved shots (denormalized)

#### 4.16 Sequence Management

- **Sequence CRUD** (`SequencesList.tsx`) -- create, edit, delete sequences within episodes
- **Sequence ordering** -- `orderIndex` for display ordering
- **Sequence stats** -- total shots, approved shots

#### 4.17 Shot Management

- **Shot CRUD** (`ShotManagement.tsx`, `ShotsList.tsx`) -- create, edit, delete shots within sequences
- **Shot detail panel** (`ShotDetailPanel.tsx`) -- full shot view with version history, comments, annotations
- **Shot codes** -- structured codes e.g. `EP03_SC05_SH012`
- **Frame ranges** -- `frameStart`, `frameEnd`, computed `durationFrames`
- **Shot status** -- not-started, in-progress, in-review, approved, final
- **Shot priority** -- low, medium, high, critical
- **Shot department assignment** -- editorial, vfx, color, sound, music, graphics, subtitles, qc, other
- **Artist assignment** -- assign multiple artists to a shot
- **Shot progress dashboard** (`ShotProgressDashboard.tsx`) -- visual progress tracking
- **Bulk shot import** (`BulkShotImport.tsx`) -- CSV/text bulk import
- **Frame annotation canvas** (`FrameAnnotationCanvas.tsx`) -- frame-level annotation drawing
- **@mention comment input** (`MentionCommentInput.tsx`) -- @mention-enabled comment input

#### Production Hierarchy Relationships

```
Project
  -> Episode? (TV only)
    -> Sequence?
      -> Shot
        -> Version (UnifiedVersion with entityType='shot')
        -> Task (ScheduleTask with entityType='shot')
  -> Deliverable (output container, always present)
    -> Version
    -> Task
```

Episodes and Sequences are optional layers. Projects with type 'movie' may skip episodes entirely.

---

### Phase 2: Version Dependency Graph (COMPLETE)

**Tracks how editorial changes ripple through VFX, color, audio, subtitles, and delivery -- automatically detecting and cascading outdated status.**

#### 4.18 Dependency Management

- **Dependency CRUD** (`DependencyEditor.tsx`) -- add/remove dependencies with type selection
- **Dependency types** -- source, video, audio, vfx, subtitle, reference
- **Visual DAG** (`DependencyGraphView.tsx`) -- interactive node-edge dependency graph
- **Cascade invalidation** -- when a parent version is updated, all downstream dependents are marked outdated recursively
- **Impact preview** (`VersionImpactWarning.tsx`) -- pre-upload preview showing which downstream versions will be invalidated
- **Outdated detection** (`OutdatedBanner.tsx`) -- warning banners for versions based on stale upstream data
- **Smart rebuild order** (`RebuildSuggestions.tsx`) -- topologically sorted rebuild suggestions
- **Store methods** -- `getVersionDependencyGraph()`, `getInvalidationResult()`, `getImpactPreview()`, `markDependentsOutdated()`, `getOutdatedVersions()`, `getSmartRebuildOrder()`

---

### Phase 3: Configurable Workflow State Machine (COMPLETE)

**Replaces hardcoded workflow statuses with a template-driven state machine supporting custom states, transitions, and per-deliverable template overrides.**

#### 4.19 Workflow Templates

- **Template CRUD** (`WorkflowTemplatesPage.tsx`) -- create, edit, delete custom workflow templates
- **Visual state editor** (`WorkflowStateGraphEditor.tsx`) -- drag-and-drop state machine editor
- **State definitions** -- each state has: `name`, `label`, `color`, `category` (initial/active/review/terminal/blocked), `isInitialState`, `isTerminalState`
- **Transition rules** -- directed edges with optional `requiredRole`, `requiresApproval`, `autoCreateTask`
- **Per-deliverable overrides** -- assign different templates to specific deliverables via `getEffectiveTemplate()`
- **Built-in templates** -- 5 default templates (cannot be deleted) + unlimited custom templates
- **Template-aware status functions** -- `getValidTransitions()`, `getStatusLabel()`, `getStatusColor()`, `getStatusDotColor()` all accept optional `deliverableId` parameter
- **Case-insensitive workflow matching** -- `WORKFLOW_NAME_TO_TAB` / `WORKFLOW_NAME_TO_KEY` handle aliases (e.g., "Color" vs "Color Grading", "Music" vs "Music Scoring")

---

### Phase 4: Comment System Enhancements (COMPLETE)

**Advanced commenting features for professional review workflows.**

#### 4.20 Comment Enhancements

- **Comment carry-forward** (`CommentCarryForwardDialog.tsx`) -- migrate unresolved comments between versions with duplicate detection
- **Comment heatmap** (`CommentHeatmap.tsx`) -- visual density heatmap on timeline; click-to-scroll to relevant comment
- **Comment priority** (`CommentPriorityBadge.tsx`) -- Critical, High, Normal, Low priority levels
- **Comment visibility** (`CommentVisibilityBadge.tsx`, `CommentVisibilityPicker.tsx`) -- Public, Internal, Department scopes
- **Client feedback gate** (`ClientFeedbackGatePanel.tsx`) -- triage client feedback before sharing internally
- **Feedback triage** (`FeedbackTriagePanel.tsx`) -- department-level feedback routing
- **Offline notes import** (`OfflineNotesImporter.tsx`) -- import handwritten/PDF notes as comments
- **Comment status** -- open, in-progress, resolved, ignored
- **Unified comment type** (`UnifiedComment` in `/types/comment.types.ts`) -- single type replacing three fragmented models

#### Critical Store Field Names (StoreComment)

| Field | Correct Name | NOT This |
|---|---|---|
| Author name | `author` | ~~`userName`~~ |
| Comment body | `message` | ~~`text`~~ |
| Primary timestamp | `timestamp: string` | ~~`createdAt` as primary~~ |
| Optional timestamp | `createdAt?: string` | secondary field |
| Resolution | `resolved?: boolean` | |
| Status | `status?: 'open' \| 'in-progress' \| 'resolved' \| 'ignored'` | |
| Deliverable link | `deliverableId?` | |

---

### Phase 5: Approval & Locking System (COMPLETE)

**Multi-level approval chains, version/workflow locking, picture lock enforcement, and approval-version binding integrity.**

#### 4.21 Approval Chains

- **Multi-level approval chains** (`ApprovalChainView.tsx`) -- sequential approval levels with per-reviewer status
- **Chain reviewer decisions** -- `submitChainReviewerDecision()` with approve/reject per level
- **Chain progress tracking** -- `getApprovalChainProgress()` returns current level, completed levels, blocked status
- **Approval-version binding** (`ApprovalBindingWarning.tsx`) -- validates that approval still references correct version (checksum validation)
- **Approval invalidation** -- `invalidateApprovalsForVersion()` when a version is modified

#### 4.22 Version & Workflow Locking

- **Version locking** (`VersionLockBanner.tsx`) -- `lockVersion()` / `unlockVersion()`, prevents edits to finalized versions
- **Workflow locking** (`WorkflowLockBanner.tsx`) -- `lockWorkflow()` / `unlockWorkflow()`, freezes entire workflow pipeline
- **Picture lock** (`PictureLockDialog.tsx`) -- auto-triggered when Editing workflow reaches terminal state; locks editorial workflow and warns downstream departments
- **Lock enforcement** -- `isWorkflowLocked()`, `getWorkflowLock()`, `getLockedWorkflows()`, `getLockedVersions()`
- **Admin override** -- Admin/Producer can force-unlock locked workflows/versions

#### Critical Store Field Names (StoreApproval)

| Field | Correct Name | NOT This |
|---|---|---|
| Submission date | `submittedDate` (Date object) | ~~`createdAt`~~, ~~`updatedAt`~~ |
| Submitter | `submittedBy` | |
| Reviewers | `reviewers: { name, status }[]` | ~~`reviewerName`~~, ~~`assigneeName`~~ |
| Workflow | `workflow` | ~~`workflowType`~~ |
| Decision timestamp | n/a | ~~`decidedAt`~~ |

---

### Phase 6: Reporting & Analytics (COMPLETE)

**Production metrics, team performance, workflow throughput, and approval analytics. All data computed from existing store domains.**

#### 4.23 Analytics

- **Project analytics** (`AnalyticsPage.tsx`) -- task completion rates, approval turnaround times, version velocity
- **Org analytics** -- weekly activity trends, workflow distribution, deliverable status breakdown, review trends, attention items
- **Team analytics** -- per-member contribution tracking, weekly activity trends
- **Workflow analytics** -- per-workflow status durations, bottleneck detection, approval rates
- **Platform analytics** (`PlatformAnalytics.tsx`, SuperAdmin only) -- MRR, storage usage, user growth, infrastructure costs

#### Analytics Store Methods (computed, no new state)

- `getProjectAnalyticsMetric(projectId)` -- deliverable/version/approval/comment aggregates
- `getOrgAnalytics(orgId)` -- org-wide rollup with weekly activity, workflow distribution
- `getTeamAnalytics(projectId)` -- per-member contribution stats
- `getWorkflowAnalytics(deliverableId)` -- per-workflow status durations, bottleneck detection

---

### Phase 7: Client Review Portal & Share Links (COMPLETE)

**External-facing review interface for clients with secure share link access.**

#### 4.24 Client Review Portal

- **Standalone review interface** (`ClientReviewPortal.tsx`) -- simplified player for external client review
- **Share link access** -- clients access via secure tokens (auto-generated by `_generateToken()`)
- **Comment & feedback** -- clients can leave timecode-specific comments
- **Approve/reject** -- clients can approve or reject deliverables via `upsertClientReviewSession()`
- **Download option** -- optional download permission per share link

#### 4.25 Share Links

- **Configurable permissions** -- `canView`, `canComment`, `canDownload`
- **Expiration** -- time-based link expiry (hours, days, weeks)
- **Domain restrictions** -- limit access to specific email domains (`allowedEmails`)
- **Password protection** -- optional password on share links
- **QR code generation** -- for easy mobile access
- **Access analytics** -- view count, unique viewers, activity tracking via `trackShareLinkAccess()`
- **Share link dialog** (`ShareLinkDialog.tsx`) -- create, copy, revoke links with inline analytics
- **Watermark option** -- optional watermark on shared content

---

### Phase 8: Export & Delivery Pipeline (COMPLETE)

**Export system for comments, approvals, tasks, and timeline markers. Delivery package tracking for OTT outputs.**

#### 4.26 Export System

- **Export formats** -- EDL, CSV, PDF (via sync functions `exportToEDL`, `exportToCSV`, `exportToPDF` in `/lib/utils/exportService.ts`)
- **Export dialog** (`ExportDialog.tsx`) -- format selection, scope, filtering options
- **Export job tracking** -- `createExportJob()` runs sync export, tracks job result, stores as `ExportJob`
- **Export scope** -- current-workflow, all-workflows, current-version, all-versions, selected-items
- **Export filtering** -- by workflow, user, date range; include/exclude comments, markers, notes, tasks, approvals

#### 4.27 Delivery Pipeline

- **Delivery package CRUD** (`DeliveryTrackingView.tsx`) -- create, update, delete delivery packages
- **Delivery specs** -- Netflix, Apple TV+, Amazon Prime, Disney+, Generic
- **Delivery assets** -- video, audio, subtitle, caption, metadata, qc-report
- **Delivery status workflow** -- draft -> assembling -> validating -> qc-passed/qc-failed -> delivering -> delivered/rejected
- **QC validation** -- `validateDeliveryPackage()` runs 6-7 automated checks (video presence, audio tracks, subtitles, spec compliance, version references, minimum assets)
- **QC report display** -- inline per-check pass/fail/warning icons, category badges, detail text
- **Manifest generation** -- `generateDeliveryManifest()` builds spec-specific metadata JSON
- **Package builder** -- integrated create/add-asset dialogs within `DeliveryTrackingView`

---

### Phase 9: Event Architecture & Audit Trail (COMPLETE)

**Structured event store for all domain actions, full audit trail, and real-time collaboration readiness.**

#### 4.28 Domain Event System

- **50+ event types** across 9 categories:
  - Media: `version_uploaded`, `version_deleted`, `proxy_generated`, `media_processing_failed`, `asset_created/updated/deleted`
  - Workflow: `workflow_status_changed`, `task_started/completed/assigned`
  - Review: `comment_created/resolved/deleted/carried_forward`, `annotation_added`
  - Approval: `approval_requested/granted/rejected/revoked`
  - Project: `project_created/updated/archived`, `deliverable_created/updated`, `user_invited/removed`, `role_changed`, `deadline_changed`, `milestone_created`
  - Dependency: `dependency_created/invalidated/cascade`
  - Lock: `lock_applied/removed`
  - Delivery/Export: `delivery_created`, `delivery_asset_added`, `delivery_qc_completed`, `delivery_manifest_generated`, `export_created/completed/failed`
  - Share: `share_link_created/accessed/expired`, `client_feedback_submitted`
  - System: `system_error`, `webhook_fired`, `integration_connected/disconnected`
  - Schedule: `schedule_task_created/updated/completed`

- **Entity types** -- project, deliverable, version, comment, approval, asset, task, workflow, delivery_package, export_job, share_link, team_member, user, episode, sequence, shot, dependency, system

#### 4.29 Event Store

- **Append-only event log** -- `_eventLog: DomainEvent[]` with localStorage persistence (last 500 events)
- **Core emitter** -- `emitDomainEvent()` records event, notifies subscribers, optionally creates backward-compat ActivityEntry
- **Filtered queries** -- `getEventLog(filter?)` with date range, entity, user, severity, correlation, offset/limit, pagination
- **Audit trail** -- `getAuditTrail(entityType, entityId)` returns full entity history with rendered labels
- **Activity timeline** -- `getActivityTimeline(projectId, limit?)` for project-scoped event stream
- **Event stats** -- `getEventStats()` returns totals, by-type/entity/user breakdowns, 24h/7d counts, burst detection
- **Historical seeding** -- `seedHistoricalEvents()` auto-generates events from existing approvals, versions, comments, activity on first run

#### 4.30 Event Subscriptions & Presence

- **WebSocket-ready subscriber pattern** -- `subscribeToEvents(request)` / `unsubscribeFromEvents(id)`
- **Event subscription filters** -- `eventTypes`, entity/project filters, callback function
- **User presence** -- `updatePresence(presence)` / `cleanStalePresence()` with `userId`, `userName`, `status`, `currentView`, `currentEntityId`, `lastSeen`, `isTyping`
- **Presence is transient** -- not persisted to localStorage

#### 4.31 Audit Logs UI

- **Audit logs page** (`AuditLogsPage.tsx`) -- store-backed event log table with search, category filter (13 categories), expandable rows showing payload JSON and before/after state diffs, severity badges, CSV export, pagination
- **Audit categories** -- Auth, Approval, Asset, Team, Project, System, Integration, Comment, Share, Security, Workflow, Delivery, Export

---

## 5. Roles & Permissions

### Role Hierarchy (4 tiers, 10 roles)

```
Platform Level:
  SuperAdmin (Level 100)     -- Platform operations only; NO project/deliverable/workflow access
  
Organization Level:
  Admin (Level 90)           -- Full org access; manages org settings, billing, security
  Producer (Level 80)        -- Full org access (treated as isOrgAdmin: true)

Project Level (Team Members):
  Editor (Level 40)          -- Editing + QC + Delivery workflows
  Colorist (Level 40)        -- Color Grading + QC + Delivery workflows
  VFX Artist (Level 40)      -- VFX + QC + Delivery workflows
  Sound Designer (Level 40)  -- ADR + Foley + Sound Design + QC + Delivery
  Music Composer (Level 40)  -- Music Scoring + QC + Delivery workflows

External:
  Viewer (Level 20)          -- Read-only access to assigned projects
  Client (Level 10)          -- Client Review Portal only
```

### Role-to-Workflow Access Matrix

| Role | Editing | Color | VFX | Subtitles | ADR | Foley | Sound Design | Music | QC | Delivery |
|---|---|---|---|---|---|---|---|---|---|---|
| SuperAdmin | -- | -- | -- | -- | -- | -- | -- | -- | -- | -- |
| Admin | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Producer | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| Editor | Yes | -- | -- | -- | -- | -- | -- | -- | Yes | Yes |
| Colorist | -- | Yes | -- | -- | -- | -- | -- | -- | Yes | Yes |
| VFX Artist | -- | -- | Yes | -- | -- | -- | -- | -- | Yes | Yes |
| Sound Designer | -- | -- | -- | -- | Yes | Yes | Yes | -- | Yes | Yes |
| Music Composer | -- | -- | -- | -- | -- | -- | -- | Yes | Yes | Yes |
| Viewer | -- | -- | -- | -- | -- | -- | -- | -- | -- | -- |
| Client | -- | -- | -- | -- | -- | -- | -- | -- | -- | -- |

### Permission Categories

#### Dashboard & Navigation Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Access Dashboard | No | Yes | Yes | Yes | Yes | No |
| Access Notifications | No | Yes | Yes | Yes | No | No |
| Access Activity Feed | No | Yes | Yes | Yes | Yes | No |
| Access Search | No | Yes | Yes | Yes | Yes | No |
| Access Timeline | No | Yes | Yes | Yes | Yes | No |

#### Team Management Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Team | No | Yes | Yes | Yes | No | No |
| Invite Members | No | Yes | Yes | No | No | No |
| Edit Members | No | Yes | Yes | No | No | No |
| Remove Members | No | Yes | Yes | No | No | No |
| Manage Roles | No | Yes | No | No | No | No |

#### Content Action Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Comment | No | Yes | Yes | Yes | No | Yes* |
| Resolve Comments | No | Yes | Yes | Yes | No | No |
| Delete Comments | No | Yes | No | No | No | No |
| Create Versions | No | Yes | Yes | Yes | No | No |
| Delete Versions | No | Yes | No | No | No | No |
| Upload Assets | No | Yes | Yes | Yes | No | No |
| Delete Assets | No | Yes | No | No | No | No |

*Client can only post public-visibility comments via the review portal.

#### Approval Action Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Approvals | No | Yes | Yes | Yes | Yes | No |
| Approve Content | No | Yes | Yes | No | No | Yes** |
| Reject Content | No | Yes | No | No | No | No |
| Request Changes | No | Yes | Yes | No | No | Yes** |

**Client approval/rejection is via the Client Review Portal only.

#### Schedule Management Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Schedule | No | Yes | Yes | Yes | No | No |
| Manage Schedule | No | Yes | Yes | No | No | No |
| Create Tasks | No | Yes | Yes | No | No | No |
| Assign Tasks | No | Yes | Yes | No | No | No |

#### Administrative Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Platform Settings | Yes | No | No | No | No | No |
| System Features | Yes | No | No | No | No | No |
| Manage All Orgs | Yes | No | No | No | No | No |
| Manage All Users | Yes | No | No | No | No | No |
| View Audit Logs | Yes | No | No | No | No | No |
| View System Logs | Yes | No | No | No | No | No |
| API Tokens | No | Yes | No | No | No | No |
| Webhooks | No | Yes | No | No | No | No |
| Security Settings | No | Yes | No | No | No | No |
| Manage Billing | No | Yes | No | No | No | No |
| View Analytics | No | Yes | Yes | No | No | No |
| Workflow Templates | No | Yes | Yes | No | No | No |

#### Project & Deliverable Permissions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Create Project | No | Yes | Yes | No | No | No |
| Edit Project | No | Yes | Yes | No | No | No |
| Archive Project | No | Yes | Yes | No | No | No |
| Delete Project | No | Yes | No | No | No | No |
| Create Deliverable | No | Yes | Yes | No | No | No |
| Edit Deliverable | No | Yes | Yes | No | No | No |
| Delete Deliverable | No | Yes | Yes | No | No | No |

### Deliverable-Level Tab Visibility

| Tab | Admin/Producer | Team Member | Viewer | Client |
|---|---|---|---|---|
| Workspace | Yes | Yes | Yes (read-only) | No |
| Versions | Yes | Yes | No | No |
| Assets | Yes | Yes | No | No |
| Messages | Yes | Yes | No | No |
| Dashboard | Yes | Yes | Yes | No |
| Schedule | Yes | Yes | No | No |
| Shots | Yes | Yes | No | No |
| Delivery | Yes | No | No | No |

### Data Filtering by Role

The permissions engine (`/lib/permissionsEngine.ts`) filters data server-side style:

| Data Domain | Admin/Producer | Team Member | Viewer | Client |
|---|---|---|---|---|
| **Notifications** | All org notifications | Only their project's notifications | n/a | n/a |
| **Approvals** | All org approvals | Their workflows + where they're reviewer/submitter | Their project approvals (read-only) | n/a |
| **Activity** | All org activity | Their project's activity | Their project's activity | n/a |
| **Chats** | All project chats | Only explicit member chats | n/a | n/a |
| **Comments** | All visibility levels | Filtered by workflow access | n/a | Public only |
| **Versions** | All org versions | Their project versions | Their project versions (read-only) | n/a |
| **Shots** | All project shots | Their department shots | Their project shots (read-only) | n/a |

### Comment Visibility Filtering

| Visibility Level | Admin/Producer | Team Member | Viewer | Client |
|---|---|---|---|---|
| `public` | Yes | Yes | Yes | Yes |
| `internal` | Yes | Yes (org team) | No | No |
| `department` | Yes | Only their department | No | No |

### Permissions Engine Architecture

Two files work together:

1. **`/lib/permissions.ts`** -- Role definitions, workflow access maps, UI feature flags (`UIPermissions` interface with 35+ boolean fields)
2. **`/lib/permissionsEngine.ts`** -- Data filtering functions, action guards, `PermissionsContext` builder

#### PermissionsContext Interface

```typescript
interface PermissionsContext {
  roleLevel: number;
  isOrgAdmin: boolean;        // Admin or Producer
  isTeamMember: boolean;      // Editor, Colorist, VFX Artist, Sound Designer, Music Composer
  isPlatformOnly: boolean;    // SuperAdmin
  isReadOnly: boolean;        // Viewer
  visibleProjectTabs: ProjectTab[];
  actions: ActionPermissions; // 25+ boolean action flags
  accessibleProjectIds: string[];
}
```

**Critical:** `PermissionsContext` does NOT have a `role` field. To check the current user's role, use `user?.role` from `useAuth()` or `ctx.isOrgAdmin` from `useRBAC()`.

### Hooks

- **`usePermissions()`** (`/hooks/usePermissions.tsx`) -- UI-level permission checks
- **`useRBAC()`** (`/hooks/useRBAC.ts`) -- Full permissions context with data filtering:
  - `ctx` -- `PermissionsContext` object
  - `filterNotifications(notifications)` -- role-scoped notification filtering
  - `filterApprovals(approvals)` -- role-scoped approval filtering
  - `filterActivity(activity)` -- role-scoped activity filtering
  - `filterChats(chats)` -- membership-based chat filtering
  - `filterComments(comments)` -- workflow-based comment filtering
  - `filterCommentsByVisibility(comments)` -- visibility-level filtering
  - `canMutate(tab)` -- check if user can write in a specific tab
  - `hasProjectAccess(projectId)` -- check project access

### Demo Login Accounts

| Email | Name | Role | ID |
|---|---|---|---|
| `superadmin@postflow.com` | Rachel Torres | SuperAdmin | `user-superadmin` |
| `admin@postflow.com` | Michael Rodriguez | Admin | `user-admin` |
| `producer@postflow.com` | Sarah Chen | Producer | `user-1` |
| `editor@postflow.com` | Alex Kim | Editor | `user-5` |
| `colorist@postflow.com` | Priya Patel | Colorist | `user-8` |
| `vfx@postflow.com` | Jordan Lee | VFX Artist | `user-6` |
| `sound@postflow.com` | Marcus Johnson | Sound Designer | `user-9` |
| `music@postflow.com` | Isabella Martinez | Music Composer | `user-11` |
| `client@studio.com` | Emma Wilson | Client | `user-3` |
| `viewer@postflow.com` | David Brown | Viewer | `user-4` |

Default user: **Sarah Chen** (Producer, `user-1`, `org-1`).

---

## 6. Cross-Domain Integration Systems

### 6.1 Workflow Bridge (`/lib/workflowBridge.ts`)

When a workflow status changes, the bridge propagates side effects:

1. **Schedule sync** -- creates/updates corresponding schedule tasks with mapped status and progress
2. **Activity log** -- adds a status-change entry to the activity feed
3. **Notifications** -- sends relevant notifications to team members
4. **Approval creation** -- when a workflow enters "Review" status, auto-creates a pending approval
5. **Approval invalidation** -- when a workflow moves away from "Review", linked approvals are invalidated
6. **Picture lock trigger** -- when Editing reaches terminal state, auto-fires picture lock dialog

#### Template-Aware Resolution

The bridge handles both legacy 5-state statuses and custom template states:
- `resolveScheduleStatus()` -- maps workflow state to schedule status, with category fallback
- `resolveScheduleProgress()` -- maps state to progress percentage
- `resolveStatusLabel()` -- delegates to `workflowStatusStore.getStatusLabel()`
- `resolveIsBlocked()` -- checks both legacy 'blocked' name and template category
- `resolveStateCategory()` -- returns semantic category for notification/verb logic

### 6.2 Bridge Initialization (`/lib/bridgeInit.ts`)

Registers `registerTransitionCallback` so that workflow status transitions automatically trigger bridge side effects without manual wiring in each component.

### 6.3 Messaging Slash Commands (`/lib/messagingActions.ts`)

| Command | Creates | Side Effects |
|---|---|---|
| `/task` | Schedule task | Activity log entry, notification, chat message with action card |
| `/approval` | Schedule approval + Store approval | Notification, activity entry |
| `/deadline` | Schedule milestone | Notification, activity entry |
| `/comment` | Linked comment reference | Activity entry |
| `/action` | Action item | Notification, activity entry |
| `/edit` | Edit suggestion | Activity entry |

Slash commands also support:
- `@mentions` for user assignment
- `#references` for linking to deliverables, tasks, or approvals
- Priority levels (`--priority high`)
- Workflow type tagging (`--workflow vfx`)
- Due dates (`--due 2026-04-15`)

### 6.4 Workflow Status Store (`/lib/workflowStatusStore.ts`)

Manages per-deliverable workflow statuses with:
- Valid state machine transitions (template-aware via `getEffectiveTemplate()`)
- localStorage persistence
- Pre-seeded mock data for 12 deliverables
- All functions accept optional `deliverableId` for template-aware lookups

### 6.5 Navigation Service (`/lib/navigationService.ts`)

Deep-link navigation helpers for cross-component routing (e.g., notification clicks navigating to specific tasks, comments, or deliverables).

---

## 7. Type System Reference

### Core Type Files

| File | Phase | Key Types |
|---|---|---|
| `/types/project.types.ts` | 0 | `Project`, `Deliverable`, `ProjectType`, `DeliverableStatus` |
| `/types/version.types.ts` | 0 | `UnifiedVersion`, `VersionStatus`, `VersionBranchType`, `ProcessingStatus`, `StorageProvider` |
| `/types/comment.types.ts` | 0+4 | `UnifiedComment`, `CommentType`, `CommentVisibility`, `CommentStatus`, `CommentPriority`, `CommentAnnotation`, `AnnotationStroke`, `CommentPollOption` |
| `/types/approval.types.ts` | 0+5 | `Approval`, `ApprovalStatus`, `ApprovalType`, `Approver`, `ApprovalDecision`, `ApprovalChainReviewer`, `ApprovalLevel`, `WorkflowLock` |
| `/types/messaging.types.ts` | 0 | `Chat`, `Message`, `MessageType`, `ChatMember` |
| `/types/schedule.types.ts` | 0 | `ScheduleTask`, `Milestone`, `TaskStatus`, `TaskPriority` |
| `/types/asset.types.ts` | 0 | `AssetFolder`, `AssetTag`, `AssetFile` |
| `/types/storage.types.ts` | 0 | `StorageConnection`, `StorageProvider` |
| `/types/shareLink.types.ts` | 7 | `ShareLink`, `ShareLinkPermissions`, `ShareLinkOptions`, `ShareLinkAccess`, `ClientReviewSession`, `ShareLinkAnalytics`, `ShareLinkViewer` |
| `/types/billing.types.ts` | 0 | `PricingConfig`, `ProjectBilling`, `OrganizationBilling`, `PlatformAnalytics` |
| `/types/workflow.types.ts` | 0 | `WorkflowType`, `WorkflowStatus` |
| `/types/production.types.ts` | 1 | `Episode`, `Sequence`, `Shot`, `ShotStatus`, `ShotDepartment`, `ShotPriority`, `EpisodeStatus` |
| `/types/dependency.types.ts` | 2 | `VersionDependency`, `VersionDependencyGraph`, `VersionDependencyNode`, `VersionDependencyEdge`, `DependencyType`, `InvalidationResult`, `ImpactPreview` |
| `/types/workflowTemplate.types.ts` | 3 | `WorkflowTemplate`, `WorkflowStateDefinition`, `WorkflowTransitionRule`, `WorkflowStateCategory`, `DeliverableTemplateAssignment` |
| `/types/analytics.types.ts` | 6 | `ProjectAnalyticsMetric`, `OrgAnalytics`, `TeamAnalytics`, `WorkflowAnalytics`, `AnalyticsTimeSeries`, `AnalyticsFilter` |
| `/types/export.types.ts` | 8 | `ExportJob`, `ExportFormat`, `ExportScope`, `ExportOptions`, `DeliveryPackage`, `DeliveryAsset`, `DeliverySpec`, `QCCheck`, `QCReport`, `DeliveryManifest` |
| `/types/event.types.ts` | 9 | `DomainEvent`, `EventType` (50+), `EntityType` (18), `AuditEntry`, `AuditCategory` (13), `EventFilter`, `EventSubscription`, `EventStats`, `UserPresence` |
| `/types/versionControl.types.ts` | 0 | `VersionWorkflowStage`, `VersionChange`, `TimelineChangeRegion` |

### Critical Type Conventions

#### UnifiedVersion (not `uploadedBy`)
```typescript
interface UnifiedVersion {
  id: string;
  deliverableId: string;
  projectId: string;
  versionNumber: number;
  name: string;
  fileName: string;
  fileSize: string;
  createdBy: string;     // NOT uploadedBy
  status: VersionStatus;
  branchType: VersionBranchType;
  // ...
}
```

#### AppNotification (`addNotification` signature)
```typescript
// Callers must NOT pass id, timestamp, or isRead (auto-generated)
// Callers MUST include isImportant
appStore.addNotification({
  type: 'comment',
  title: 'New Comment',
  message: 'Sarah left a comment on...',
  projectId: 'project-1',
  isImportant: false,     // REQUIRED
  // id, timestamp, isRead are auto-generated -- do NOT pass
});
```

---

## 8. Navigation & Routing

### Application Views

The application uses a view-based navigation system (not React Router) with three main levels:

| View | Component | Description |
|---|---|---|
| **Projects** | `ProjectsLayout` / `ProjectsDashboard` | Grid/list of all accessible projects |
| **Deliverables** | `DeliverablesListView` | Project detail view showing deliverables |
| **Deliverable** | `ProjectDetailLayout` | Full deliverable workspace with tab navigation |

**Critical Convention:** `projectId` in `ProjectDetailLayout.tsx` is actually the **deliverable ID** -- named this way for routing convenience.

### Top-Level Navigation (GlobalTopBar)

| Item | Component | Access |
|---|---|---|
| Projects | `ProjectsDashboard` | All (except SuperAdmin, Client) |
| Notifications | `NotificationsPage` | Admin, Producer, Team Members |
| Activity | `ActivityFeedPage` | All (except Client, SuperAdmin) |
| Approvals | `ApprovalsPage` | Admin, Producer, Team Members, Viewers |
| Teams | `TeamsPage` | Admin, Producer |
| Analytics | `AnalyticsPage` | Admin, Producer |
| Integrations | `IntegrationsPage` | Admin |
| Settings | `SettingsPage` | All |

### SuperAdmin Navigation

When logged in as SuperAdmin, the navigation switches to platform-level items:

| Item | Component |
|---|---|
| Platform Analytics | `PlatformAnalytics` |
| All Users | `AllUsersPage` |
| All Organizations | `OrganizationsPage` |
| System Features | `SystemFeaturesPage` |
| Platform Settings | `PlatformSettingsPage` |
| Pricing Configuration | `PricingConfiguration` |
| Audit Logs | `AuditLogsPage` |
| System Logs | `SystemLogsPage` |

### Deliverable Tabs (ProjectDetailLayout)

| Tab | Component | Description |
|---|---|---|
| Workspace | `EnhancedTimeline` | Timeline player, workflow tabs, comments, annotations |
| Versions | `VersionControlView` | Version tree, comparison, file linking, share link badges |
| Assets | `AssetManagementView` | Folder hierarchy, asset browser, upload |
| Messages | `MessagingHub` | Chat, slash commands, action cards |
| Dashboard | `UnifiedDashboard` | Action items, pipeline, activity, schedule overview |
| Schedule | `ScheduleManager` | Gantt/calendar/list, task management, milestones |
| Shots | `ShotManagement` | Episode/sequence/shot hierarchy (Phase 1) |
| Delivery | `DeliveryTrackingView` | Delivery packages, QC, manifest (Phase 8) |

---

## 9. Settings, Configuration & Business Model

### User Settings (Settings Page)

| Tab | Access | Description |
|---|---|---|
| **Profile** | All users | Name, email, avatar, timezone, bio |
| **Notifications** | All users | Email and in-app notification preferences per category |
| **Appearance** | All users | Theme (light/dark/system), compact mode, animations, workflow colors |
| **Security** | All users | Password change, two-factor authentication, active sessions |
| **Integrations** | All users | Connected third-party service status |
| **Storage** | All users | Storage connection management, usage stats |
| **Billing** | All users | Subscription plan, payment method, invoice history |
| **Workflows** | Admin, Producer | Workflow template management |
| **API Tokens** | Admin only | Generate and manage API access tokens |
| **Webhooks** | Admin only | Configure webhook endpoints |
| **Org Security** | Admin only | IP allowlists, SSO, session timeout |

### Platform Settings (SuperAdmin Only)

- Platform name and branding
- Storage limits -- max file size, default storage allocation
- Security policies -- session timeout, password requirements, IP restrictions
- Notification defaults for new organizations
- Performance settings -- rate limits, API throttling

### System Features (SuperAdmin Only)

Feature flag system for toggling platform capabilities. Each flag has: name, description, category, enabled/disabled state. Changes take effect immediately.

### Team Color Configuration

Per-workflow color assignment that propagates to Gantt charts, dashboard pipeline, schedule filters, approval badges. Managed via `TeamColorSettings.tsx` / `TeamColorConfigurator.tsx`.

### Pricing Model: Per-Project Billing

| Project State | Monthly Price | Description |
|---|---|---|
| **Created** | Free | No billing until work starts |
| **Active** | $149/month | Full access to all features |
| **Paused** | $49/month | Read-only; data preserved |
| **Archived** | $29/month | Long-term storage; read-only |

#### Storage Pricing

| Item | Price |
|---|---|
| **Included storage** | 50 GB per active project |
| **Additional storage** | $0.15/GB/month |

#### Storage Modes

| Mode | Description |
|---|---|
| **External** | Media on Google Drive/Dropbox/S3; PostFlow stores metadata only |
| **Internal** | Media stored on PostFlow infrastructure |
| **Hybrid** | Mix of external and internal |

### Billing Lifecycle

```
Created (free) --> Active ($149/mo) --> Paused ($49/mo) --> Archived ($29/mo)
                       |                    |
                       +-----> Paused ------+
                       |                    |
                       +-----> Archived ----+
```

### Revenue Impact Calculator

The `PricingConfiguration.tsx` page includes a real-time calculator showing current MRR, projected revenue on price changes, and percentage impact.

---

## 10. Backend Architecture

### .NET 8 Backend (Planned)

The planned production backend (`/dotnet-backend/`) includes:

#### Controllers (38 endpoint groups)

Activities, Admin, Analytics, Approvals, Assets, Auth, Automation, Billing, ClientPortal, Collaboration, Comments, Dashboard, Debug, Dependencies, FileComparison, Files, Health, Integrations, Invoices, Media, Notifications, Payments, Pricing, Projects, QC, Reviews, Schedule, Search, Shots, Storage, Subtitles, Teams, TimeTracking, Timeline, Trial, Usage, Users, Workflows

#### Services

| Service | Purpose |
|---|---|
| `ActivityLoggingService` | Cross-domain activity tracking |
| `AdminService` | Platform administration |
| `BillingAutomationService` | Automated billing state management |
| `EmailNotificationService` | Email delivery |
| `FileComparisonService` | Version diff computation |
| `InvoicePdfService` / `PdfGenerationService` | PDF invoice generation |
| `NotificationService` | Notification dispatch |
| `SearchService` | Full-text search |
| `StorageBrowserService` | External storage browsing |
| `StripePaymentService` | Stripe payment integration |
| `TrialManagementService` | Trial period handling |

#### Database Schema

PostgreSQL with stored procedures for complex operations. Tables cover all 25+ domains.

---

## 11. Third-Party Integrations

### Storage Integrations

| Service | Status | Description |
|---|---|---|
| **Google Drive** | Implemented (OAuth 2.0) | Stream video/audio from shared drives; file browser; version linking |
| **Dropbox** | Planned | Auto-sync project folders with version tracking |
| **Amazon S3** | Planned | High-performance CDN-backed asset storage |

### Communication Integrations

| Service | Status | Description |
|---|---|---|
| **Slack** | Planned | Real-time notifications for approvals, comments, deadlines |
| **Microsoft Teams** | Planned | Channel notifications and status updates |

### Creative Tool Integrations

| Service | Status | Description |
|---|---|---|
| **Frame.io** | Planned | Import review comments and approvals |
| **DaVinci Resolve** | Planned | Direct timeline sync |
| **Avid Media Composer** | Planned | Project metadata import |
| **Shotgrid** | Planned | VFX shot management sync |

### Authentication Integrations

| Service | Status | Description |
|---|---|---|
| **Okta SSO** | Planned | Enterprise single sign-on |

---

## 12. Key Technical Conventions

### Mock Data Conventions

- Project IDs use format `'project-1'` (NOT `'proj-1'`)
- The `projectId` prop in `ProjectDetailLayout.tsx` is actually the **deliverable ID**
- Mock approval data uses abbreviated workflow names (`'Color'` instead of `'Color Grading'`, `'Music'` instead of `'Music Scoring'`)
- Chat-originated schedule tasks use lowercase `workflowType` values (`'editing'`, `'vfx'`, `'color'`)
- Both cases are handled by `resolveWorkflowDisplayName()` and `resolveTabId()` helpers in `UnifiedDashboard.tsx`

### Immutable State Patterns

All store mutations create new array/object references to trigger React re-renders:
```typescript
// Correct
projects = [...projects, newProject];
projects = projects.map(p => p.id === id ? { ...p, ...updates } : p);

// Incorrect (mutation)
projects.push(newProject);
```

### Fire-and-Forget vs. Awaited Calls

| Pattern | When | Example |
|---|---|---|
| `await actions.*()` | Primary user action needing feedback | Save, Delete, Approve |
| `api.*.*()` | Background side effect | Activity log, notification |

### Component Architecture

- Components organized by feature domain (`/components/workflow/`, `/components/schedule/`, etc.)
- UI primitives in `/components/ui/` (shadcn/ui, 50+ components)
- Layout components in `/components/layouts/`
- Content templates in `/components/layouts/content-templates/`
- Only `DevApiPanel.tsx` retains direct `appStore` access

### Dead Code (Flagged for Cleanup)

- `/lib/utils/shareLinkService.ts` -- no longer imported by any component (superseded by Phase 7 store+API pattern)
- `exportItems` async wrapper in `/lib/utils/exportService.ts` -- store uses sync format-specific functions directly

---

## 13. File & Directory Structure

```
/
+-- App.tsx                          # Application entry point (view-based navigation)
+-- components/
|   +-- activity/                    # Activity feed (ActivityFeedPage.tsx)
|   +-- admin/                       # Admin panels (DevApiPanel, AuditLogs, APITokens, Webhooks, etc.)
|   +-- analytics/                   # Analytics dashboards (AnalyticsPage.tsx)
|   +-- annotations/                 # Frame annotation overlay (AnnotationOverlay.tsx)
|   +-- approvals/                   # Approval pipeline (ApprovalsPage, ChainView, Locks, PictureLock)
|   +-- assets/                      # Digital asset management (AssetManagementView, Upload, Preview)
|   +-- auth/                        # Login/signup forms
|   +-- client/                      # Client review portal (ClientReviewPortal.tsx)
|   +-- comments/                    # Comment enhancements (Heatmap, Priority, Visibility, CarryForward, Triage)
|   +-- dashboard/                   # Unified dashboard, projects dashboard
|   +-- deliverables/                # Deliverable CRUD, cards, list views
|   +-- delivery/                    # Delivery tracking (DeliveryTrackingView.tsx)
|   +-- export/                      # Export dialog (ExportDialog.tsx)
|   +-- figma/                       # ImageWithFallback utility
|   +-- help/                        # Keyboard shortcuts help
|   +-- integrations/                # Third-party integration management
|   +-- layouts/                     # App shell, top bar, project layouts, content templates
|   +-- messaging/                   # Chat, slash commands, action cards, mention/reference autocomplete
|   +-- mockup/                      # Timeline player
|   +-- notifications/               # Notification bell, notifications page
|   +-- player/                      # Google Drive file browser
|   +-- project/                     # Project overview, settings, team, assets
|   |   +-- shots/                   # Shot management (Episodes, Sequences, Shots, BulkImport, Annotations)
|   +-- schedule/                    # Gantt, calendar, list, task dialogs, milestones, change requests
|   +-- search/                      # Command palette
|   +-- settings/                    # User settings page
|   +-- share/                       # Share link dialog
|   +-- storage/                     # Storage connection dialogs
|   +-- superadmin/                  # Platform analytics, pricing, settings, system features
|   +-- team/                        # Team management, color configurator
|   +-- timeline/                    # Enhanced timeline with workflow tabs
|   +-- ui/                          # shadcn/ui components (50+ primitives)
|   +-- version-control/             # Version tree, comparison, details, dependencies
|   +-- versions/                    # Version creation, linking, history, visual comparison
|   +-- workflow/                    # 10 workflow tab components + WorkflowComments
|   +-- workspace/                   # Streamlined project workspace
+-- contexts/
|   +-- AuthContext.tsx               # Authentication state + useAuth() hook
|   +-- ThemeContext.tsx              # Theme (light/dark/system)
|   +-- ToastContext.tsx              # Toast notification context
+-- hooks/
|   +-- useApi.ts                    # Generic useApiCall/useApiMutation hooks
|   +-- useAppStore.ts               # Reactive state subscription hook (reads + actions)
|   +-- useKeyboardShortcuts.ts      # Global keyboard shortcut handler
|   +-- usePermissions.tsx           # UI-level permission checks
|   +-- useRBAC.ts                   # RBAC convenience hook with data filters
+-- lib/
|   +-- api/                         # 26 mock API domain modules + config + types + barrel
|   +-- appStore.ts                  # Centralized data store (25+ domains)
|   +-- bridgeInit.ts                # Cross-domain bridge initialization
|   +-- messagingActions.ts          # Slash command parser & side effects
|   +-- mockData.ts                  # Core mock data (users, projects, deliverables)
|   +-- mockServices.ts              # Mock auth service
|   +-- mockUsers.ts                 # 10 demo login account definitions
|   +-- permissions.ts               # RBAC rules, workflow access maps, UIPermissions
|   +-- permissionsEngine.ts         # Data filtering, action guards, PermissionsContext
|   +-- workflowBridge.ts            # Workflow -> schedule/activity/notification sync
|   +-- workflowStatusStore.ts       # Workflow state machine (template-aware)
|   +-- navigationService.ts         # Deep-link navigation helpers
|   +-- teamColors.ts                # Team color palette definitions
|   +-- utils/
|   |   +-- exportService.ts         # Export format functions (EDL, CSV, PDF)
|   |   +-- shareLinkService.ts      # Dead code (superseded by Phase 7)
|   |   +-- storageService.ts        # Storage utility functions
|   +-- adapters.ts                  # Data adaptation utilities
|   +-- productionMockData.ts        # Episodes, sequences, shots mock data
|   +-- projectHierarchyMockData.ts  # Project hierarchy seeding
|   +-- fileVersionsMockData.ts      # File version mock data
|   +-- messagingMockData.ts         # Chat/message mock data
|   +-- multiOrgMockData.ts          # Multi-org mock data
|   +-- projectTeamsData.ts          # Project team membership data
|   +-- projectWorkspaceMockData.ts  # Workspace configuration data
|   +-- scheduleMockData.ts          # Schedule tasks/milestones mock data
|   +-- storageMockData.ts           # Storage connections mock data
|   +-- teamManagementMockData.ts    # Team management mock data
|   +-- teamWorkflowMockData.ts      # Team workflow mock data
|   +-- timelineMockData.ts          # Timeline playback mock data
|   +-- versionControlMockData.ts    # Version control + compare tab mock data
+-- services/
|   +-- googleDriveService.ts        # Google Drive API client
|   +-- notificationService.ts       # Notification dispatch service
+-- styles/
|   +-- globals.css                  # Tailwind v4 tokens and base styles
+-- types/                           # 17 TypeScript type definition files
+-- docs/                            # Architecture specs, migration plan, documentation
+-- backend/                         # C# backend prototype (Google Drive integration)
+-- dotnet-backend/                  # .NET 8 production backend (38 controllers, 11 services)
```

---

## 14. Test Case Matrix

### Test Coverage by Phase

The following matrix maps every implemented feature to testable user flows. Each test case is tagged with a testability classification:

- **FE** = Fully testable in frontend mockup
- **FE-P** = Partially testable (mock data dependent)
- **BE** = Requires backend (deferred)

---

### Phase 0: Core Architecture (TC-CORE-001 to TC-CORE-080)

#### Project Management (TC-PROJ-001 to TC-PROJ-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-PROJ-001 | Create a new project with full metadata (genre, format, resolution, frame rate) | FE |
| TC-PROJ-002 | Edit project name, description, and metadata | FE |
| TC-PROJ-003 | Archive a project and verify it becomes read-only | FE |
| TC-PROJ-004 | Delete a project (Admin only) and verify cascade cleanup | FE |
| TC-PROJ-005 | View project overview dashboard with stats, team, schedule health | FE |
| TC-PROJ-006 | Switch between grid and list views on Projects page | FE |
| TC-PROJ-007 | Filter projects by organization (multi-org) | FE |
| TC-PROJ-008 | Verify team members can only see projects they are assigned to | FE |
| TC-PROJ-009 | Verify SuperAdmin cannot access any project data | FE |
| TC-PROJ-010 | Verify project team management (invite, assign roles, remove members) | FE |

#### Deliverable Management (TC-DEL-001 to TC-DEL-008)

| ID | Test Case | Testability |
|---|---|---|
| TC-DEL-001 | Create a deliverable within a project with metadata (duration, FPS, resolution) | FE |
| TC-DEL-002 | Edit deliverable metadata and delivery date | FE |
| TC-DEL-003 | Delete a deliverable and verify dependent data cleanup | FE |
| TC-DEL-004 | Switch between grid and list views in deliverables list | FE |
| TC-DEL-005 | Navigate to a deliverable and verify all tabs render correctly | FE |
| TC-DEL-006 | Verify tab visibility based on user role (see Tab Visibility matrix) | FE |
| TC-DEL-007 | Verify Delivery tab only visible to Admin/Producer | FE |
| TC-DEL-008 | Verify read-only mode for Viewer role | FE |

#### Workflow System (TC-WF-001 to TC-WF-012)

| ID | Test Case | Testability |
|---|---|---|
| TC-WF-001 | View all 10 workflow tabs for a deliverable (as Admin/Producer) | FE |
| TC-WF-002 | Transition workflow status through valid states (Not Started -> In Progress -> Review -> Approved) | FE |
| TC-WF-003 | Attempt invalid state transition and verify it is blocked | FE |
| TC-WF-004 | Verify workflow status persists across page reloads (localStorage) | FE |
| TC-WF-005 | Add a comment in a workflow tab and verify it appears | FE |
| TC-WF-006 | Verify Editor can only see Editing + QC + Delivery tabs | FE |
| TC-WF-007 | Verify Colorist can only see Color Grading + QC + Delivery tabs | FE |
| TC-WF-008 | Verify workflow color-coding is consistent across dashboard, schedule, and pipeline views | FE |
| TC-WF-009 | Transition to "Blocked" status and verify visual indicators | FE |
| TC-WF-010 | Verify workflow bridge fires when status changes (schedule task created, notification sent) | FE |
| TC-WF-011 | Verify case-insensitive workflow name matching ("Color" = "Color Grading") | FE |
| TC-WF-012 | Verify workflow bridge creates approval when entering "Review" status | FE |

#### Timeline & Review (TC-TL-001 to TC-TL-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-TL-001 | Open timeline player with playback controls (play/pause, skip, volume, speed) | FE |
| TC-TL-002 | Add a timecode-based comment at a specific frame | FE |
| TC-TL-003 | Reply to an existing comment thread | FE |
| TC-TL-004 | Resolve a comment and verify status changes to resolved | FE |
| TC-TL-005 | Draw a frame annotation (freehand, arrow, rectangle, circle, text) | FE |
| TC-TL-006 | Undo/redo annotation strokes | FE |
| TC-TL-007 | Create a comment poll and verify voting works | FE |
| TC-TL-008 | Convert a comment to a schedule task (Producer only) | FE |
| TC-TL-009 | View version comparison side-by-side | FE |
| TC-TL-010 | Navigate to a comment from notification deep link | FE |

#### Version Control (TC-VC-001 to TC-VC-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-VC-001 | Create a new version with metadata (name, description, branch type) | FE |
| TC-VC-002 | View version tree visualization | FE |
| TC-VC-003 | Change version status (Draft -> In Review -> Approved) | FE |
| TC-VC-004 | Link external storage files to a version | FE |
| TC-VC-005 | View version details panel (metadata, linked files, comments) | FE |
| TC-VC-006 | Delete a version (Admin only) | FE |
| TC-VC-007 | Compare two versions side-by-side | FE |
| TC-VC-008 | Verify version status options (Draft, In Review, Approved, Rejected, Archived, Outdated) | FE |
| TC-VC-009 | Verify share link indicator badge shows count of active links per version | FE |
| TC-VC-010 | Verify version branch types (main, editors-cut, directors-cut, etc.) | FE |

#### Asset Management (TC-ASSET-001 to TC-ASSET-008)

| ID | Test Case | Testability |
|---|---|---|
| TC-ASSET-001 | Create a folder in the asset hierarchy | FE |
| TC-ASSET-002 | Upload an asset with drag-and-drop | FE |
| TC-ASSET-003 | Tag an asset with a custom color-coded tag | FE |
| TC-ASSET-004 | Preview an asset inline (image, video, audio, document) | FE |
| TC-ASSET-005 | Search assets by name, tag, or type | FE |
| TC-ASSET-006 | Rename a folder | FE |
| TC-ASSET-007 | Delete a folder and verify cascade | FE |
| TC-ASSET-008 | Create a new tag with custom color | FE |

#### Messaging (TC-MSG-001 to TC-MSG-012)

| ID | Test Case | Testability |
|---|---|---|
| TC-MSG-001 | Send a message in a project channel | FE |
| TC-MSG-002 | Create a new direct message conversation | FE |
| TC-MSG-003 | Use `/task` slash command to create a schedule task from chat | FE |
| TC-MSG-004 | Use `/approval` slash command to create an approval from chat | FE |
| TC-MSG-005 | Use `/deadline` slash command to create a milestone | FE |
| TC-MSG-006 | Use `@mention` to tag a team member | FE |
| TC-MSG-007 | Use `#reference` to link a deliverable or task | FE |
| TC-MSG-008 | Verify action card renders for slash-command-created items | FE |
| TC-MSG-009 | Verify reference card renders for #referenced entities | FE |
| TC-MSG-010 | Edit a sent message | FE |
| TC-MSG-011 | Delete a sent message | FE |
| TC-MSG-012 | Verify chat membership filtering (Admin sees all, team sees only member chats) | FE |

#### Scheduling (TC-SCHED-001 to TC-SCHED-014)

| ID | Test Case | Testability |
|---|---|---|
| TC-SCHED-001 | Create a schedule task with metadata (name, assignee, dates, workflow, priority) | FE |
| TC-SCHED-002 | View tasks in Gantt chart view | FE |
| TC-SCHED-003 | View tasks in Calendar view | FE |
| TC-SCHED-004 | View tasks in List view | FE |
| TC-SCHED-005 | Create a milestone with completion tracking | FE |
| TC-SCHED-006 | Define task dependencies | FE |
| TC-SCHED-007 | Set user availability windows | FE |
| TC-SCHED-008 | Submit a schedule change request (non-admin) | FE |
| TC-SCHED-009 | Approve a schedule change request (Admin/Producer) | FE |
| TC-SCHED-010 | Verify overdue task detection and toast alert | FE |
| TC-SCHED-011 | Verify schedule health indicator (On Track / At Risk / Delayed) | FE |
| TC-SCHED-012 | Complete a schedule task and verify workflow advance dialog appears | FE |
| TC-SCHED-013 | Verify workflow-to-schedule bridge creates tasks on status change | FE |
| TC-SCHED-014 | Verify team members can view schedule but not manage it | FE |

#### Notifications (TC-NOTIF-001 to TC-NOTIF-006)

| ID | Test Case | Testability |
|---|---|---|
| TC-NOTIF-001 | Verify notification badge count updates when new notification arrives | FE |
| TC-NOTIF-002 | Mark individual notification as read | FE |
| TC-NOTIF-003 | Mark all notifications as read | FE |
| TC-NOTIF-004 | Star an important notification | FE |
| TC-NOTIF-005 | Verify notification filtering by role (team members only see their project notifications) | FE |
| TC-NOTIF-006 | Click notification to navigate to relevant entity | FE |

#### Search & Command Palette (TC-SEARCH-001 to TC-SEARCH-004)

| ID | Test Case | Testability |
|---|---|---|
| TC-SEARCH-001 | Open command palette with Cmd+K / Ctrl+K | FE |
| TC-SEARCH-002 | Search for a project by name | FE |
| TC-SEARCH-003 | Navigate to a search result using keyboard | FE |
| TC-SEARCH-004 | Verify search results are scoped by user access | FE |

#### Authentication & Role Switching (TC-AUTH-001 to TC-AUTH-005)

| ID | Test Case | Testability |
|---|---|---|
| TC-AUTH-001 | Log in with each of the 10 demo accounts | FE |
| TC-AUTH-002 | Verify navigation changes for each role | FE |
| TC-AUTH-003 | Verify Client role sees only Client Review Portal | FE |
| TC-AUTH-004 | Verify SuperAdmin sees only platform-level navigation | FE |
| TC-AUTH-005 | Log out and verify session cleanup | FE |

---

### Phase 1: Production Hierarchy (TC-PROD-001 to TC-PROD-015)

| ID | Test Case | Testability |
|---|---|---|
| TC-PROD-001 | Create an episode within a TV project | FE |
| TC-PROD-002 | Create a sequence within an episode | FE |
| TC-PROD-003 | Create a shot within a sequence with shot code (EP03_SC05_SH012) | FE |
| TC-PROD-004 | Set shot frame range (frameStart, frameEnd) | FE |
| TC-PROD-005 | Assign a shot to a department (editorial, vfx, color, etc.) | FE |
| TC-PROD-006 | Assign multiple artists to a shot | FE |
| TC-PROD-007 | Set shot priority (low, medium, high, critical) | FE |
| TC-PROD-008 | Transition shot status (not-started -> in-progress -> in-review -> approved -> final) | FE |
| TC-PROD-009 | View shot progress dashboard | FE |
| TC-PROD-010 | Bulk import shots via CSV/text | FE |
| TC-PROD-011 | Draw frame annotations on a shot | FE |
| TC-PROD-012 | Add @mention comment on a shot | FE |
| TC-PROD-013 | Verify shot department-to-workflow filtering (Sound Designer sees only sound/adr/foley shots) | FE |
| TC-PROD-014 | Navigate episode -> sequence -> shot hierarchy | FE |
| TC-PROD-015 | Verify movie projects skip episode layer | FE |

---

### Phase 2: Version Dependencies (TC-DEP-001 to TC-DEP-008)

| ID | Test Case | Testability |
|---|---|---|
| TC-DEP-001 | Add a dependency between two versions (e.g., Color_v4 depends on Editorial_v18) | FE |
| TC-DEP-002 | Select dependency type (source, video, audio, vfx, subtitle, reference) | FE |
| TC-DEP-003 | View dependency graph (DAG visualization) | FE |
| TC-DEP-004 | Upload a new version and verify downstream dependents are marked outdated | FE-P |
| TC-DEP-005 | View impact preview before uploading (shows which versions will be invalidated) | FE |
| TC-DEP-006 | Verify outdated banner appears on stale versions | FE |
| TC-DEP-007 | View smart rebuild order suggestions | FE |
| TC-DEP-008 | Remove a dependency and verify graph updates | FE |

---

### Phase 3: Workflow Templates (TC-TMPL-001 to TC-TMPL-008)

| ID | Test Case | Testability |
|---|---|---|
| TC-TMPL-001 | Create a custom workflow template with new states | FE |
| TC-TMPL-002 | Add transition rules to a template (fromState -> toState) | FE |
| TC-TMPL-003 | Set required roles on a transition | FE |
| TC-TMPL-004 | Set requiresApproval on a transition | FE |
| TC-TMPL-005 | Assign a custom template to a specific deliverable | FE |
| TC-TMPL-006 | Verify template-aware status labels and colors in dashboard | FE |
| TC-TMPL-007 | Verify default templates cannot be deleted | FE |
| TC-TMPL-008 | Visual state machine editor drag-and-drop | FE |

---

### Phase 4: Comment Enhancements (TC-CMT-001 to TC-CMT-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-CMT-001 | Set comment priority (Critical, High, Normal, Low) and verify badge | FE |
| TC-CMT-002 | Set comment visibility (Public, Internal, Department) | FE |
| TC-CMT-003 | Verify Client can only see public comments | FE |
| TC-CMT-004 | Verify team members cannot see department comments outside their workflow | FE |
| TC-CMT-005 | Carry forward unresolved comments to a new version | FE |
| TC-CMT-006 | Verify duplicate detection during carry-forward | FE |
| TC-CMT-007 | View comment heatmap on timeline | FE |
| TC-CMT-008 | Click heatmap bucket to scroll to relevant comment | FE |
| TC-CMT-009 | Triage client feedback via ClientFeedbackGatePanel | FE |
| TC-CMT-010 | Import offline notes as comments | FE |

---

### Phase 5: Approvals & Locking (TC-APR-001 to TC-APR-012)

| ID | Test Case | Testability |
|---|---|---|
| TC-APR-001 | Create a multi-level approval chain | FE |
| TC-APR-002 | Submit reviewer decision at each level (approve/reject) | FE |
| TC-APR-003 | View approval chain progress visualization | FE |
| TC-APR-004 | Lock a version and verify edits are blocked | FE |
| TC-APR-005 | Unlock a version (Admin only) | FE |
| TC-APR-006 | Lock a workflow and verify status changes are blocked | FE |
| TC-APR-007 | Verify picture lock auto-triggers when Editing reaches terminal state | FE |
| TC-APR-008 | Verify approval-version binding warning when version has changed | FE |
| TC-APR-009 | Verify approval invalidation when version is modified | FE |
| TC-APR-010 | Verify lock badges appear in dashboard pipeline | FE |
| TC-APR-011 | Admin override: force-unlock a locked workflow | FE |
| TC-APR-012 | Verify approvals are filtered by role and workflow access | FE |

---

### Phase 6: Analytics (TC-ANA-001 to TC-ANA-006)

| ID | Test Case | Testability |
|---|---|---|
| TC-ANA-001 | View project analytics (task completion, approval turnaround, version velocity) | FE |
| TC-ANA-002 | View org-level analytics (weekly activity, workflow distribution, attention items) | FE |
| TC-ANA-003 | View team analytics (per-member contribution, weekly trends) | FE |
| TC-ANA-004 | View workflow analytics (time-in-status, bottleneck detection) | FE |
| TC-ANA-005 | View platform analytics as SuperAdmin (MRR, storage, user growth) | FE |
| TC-ANA-006 | Expand project detail in analytics to see comment resolution rate | FE |

---

### Phase 7: Share Links & Client Review (TC-SHARE-001 to TC-SHARE-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-SHARE-001 | Create a share link with configurable permissions (view, comment, download) | FE |
| TC-SHARE-002 | Set link expiration (hours, days, weeks) | FE |
| TC-SHARE-003 | Set password protection on a share link | FE |
| TC-SHARE-004 | Set domain restrictions (allowed emails) | FE |
| TC-SHARE-005 | Copy share link to clipboard | FE |
| TC-SHARE-006 | Revoke a share link | FE |
| TC-SHARE-007 | View share link access analytics (view count, unique viewers) | FE |
| TC-SHARE-008 | Client approves deliverable via review portal | FE |
| TC-SHARE-009 | Client requests changes via review portal | FE |
| TC-SHARE-010 | Client leaves timecode-specific comment in review portal | FE |

---

### Phase 8: Export & Delivery (TC-EXP-001 to TC-EXP-012)

| ID | Test Case | Testability |
|---|---|---|
| TC-EXP-001 | Export comments to PDF format | FE |
| TC-EXP-002 | Export timeline markers to CSV | FE |
| TC-EXP-003 | Export to EDL format | FE |
| TC-EXP-004 | Filter export by workflow, user, or date range | FE |
| TC-EXP-005 | Create a delivery package with spec (Netflix, Apple, Amazon, Disney, Generic) | FE |
| TC-EXP-006 | Add assets to a delivery package (video, audio, subtitle, metadata) | FE |
| TC-EXP-007 | Run QC validation on a delivery package | FE |
| TC-EXP-008 | Verify QC report shows per-check pass/fail/warning | FE |
| TC-EXP-009 | Generate delivery manifest (spec-specific metadata JSON) | FE |
| TC-EXP-010 | Transition delivery status through workflow (draft -> assembling -> validating -> delivered) | FE |
| TC-EXP-011 | Delete a delivery package | FE |
| TC-EXP-012 | Verify QC fails when mandatory assets are missing | FE |

---

### Phase 9: Events & Audit Trail (TC-EVT-001 to TC-EVT-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-EVT-001 | View audit log table with event entries | FE |
| TC-EVT-002 | Search audit logs by keyword | FE |
| TC-EVT-003 | Filter audit logs by category (13 categories) | FE |
| TC-EVT-004 | Expand an audit entry to see payload JSON | FE |
| TC-EVT-005 | View before/after state diff for state-change events | FE |
| TC-EVT-006 | View event severity badges (info, warning, error, critical) | FE |
| TC-EVT-007 | Export audit logs to CSV | FE |
| TC-EVT-008 | Paginate through audit log entries | FE |
| TC-EVT-009 | Verify historical events are seeded from existing data on first run | FE |
| TC-EVT-010 | View event stats (totals, by-type breakdowns, burst detection) | FE |

---

### RBAC Cross-Cutting Tests (TC-RBAC-001 to TC-RBAC-015)

| ID | Test Case | Testability |
|---|---|---|
| TC-RBAC-001 | SuperAdmin: verify NO access to projects, deliverables, or workflows | FE |
| TC-RBAC-002 | SuperAdmin: verify access to platform settings, all users, all orgs, audit logs | FE |
| TC-RBAC-003 | Admin: verify full org access but no platform settings | FE |
| TC-RBAC-004 | Producer: verify treated as isOrgAdmin (same access as Admin except role management and project deletion) | FE |
| TC-RBAC-005 | Editor: verify can only access Editing + QC + Delivery workflows | FE |
| TC-RBAC-006 | Sound Designer: verify access to ADR + Foley + Sound Design + QC + Delivery | FE |
| TC-RBAC-007 | Client: verify sees only Client Review Portal (no dashboard, no projects) | FE |
| TC-RBAC-008 | Viewer: verify read-only access to assigned projects | FE |
| TC-RBAC-009 | Verify notification filtering by role | FE |
| TC-RBAC-010 | Verify approval filtering by role and workflow | FE |
| TC-RBAC-011 | Verify comment visibility filtering (public/internal/department) | FE |
| TC-RBAC-012 | Verify chat membership filtering | FE |
| TC-RBAC-013 | Verify shot department filtering for team members | FE |
| TC-RBAC-014 | Verify team members cannot create/edit/delete projects | FE |
| TC-RBAC-015 | Verify PermissionsContext does NOT have a `role` field (use user?.role or ctx.isOrgAdmin) | FE |

---

### Store Architecture Tests (TC-STORE-001 to TC-STORE-010)

| ID | Test Case | Testability |
|---|---|---|
| TC-STORE-001 | Verify useAppStore hook returns reads (sync) and actions (async) | FE |
| TC-STORE-002 | Verify state persists to localStorage and survives page reload | FE |
| TC-STORE-003 | Verify MOCK_DATA_VERSION bump clears stale localStorage | FE |
| TC-STORE-004 | Verify addNotification does NOT accept id, timestamp, or isRead fields | FE |
| TC-STORE-005 | Verify addNotification REQUIRES isImportant field | FE |
| TC-STORE-006 | Verify StoreComment uses `author` (not `userName`) and `message` (not `text`) | FE |
| TC-STORE-007 | Verify StoreApproval uses `submittedDate` (Date) and `workflow` (not `workflowType`) | FE |
| TC-STORE-008 | Verify UnifiedVersion uses `createdBy` (not `uploadedBy`) | FE |
| TC-STORE-009 | Verify only DevApiPanel.tsx imports appStore directly | FE |
| TC-STORE-010 | Verify API modules use mockApiCall/errorResponse/successResponse (not createApiError) | FE |

---

**Total Test Cases: 190**
- Phase 0 Core: 80
- Phase 1 Production: 15
- Phase 2 Dependencies: 8
- Phase 3 Templates: 8
- Phase 4 Comments: 10
- Phase 5 Approvals/Locks: 12
- Phase 6 Analytics: 6
- Phase 7 Share/Client: 10
- Phase 8 Export/Delivery: 12
- Phase 9 Events/Audit: 10
- RBAC Cross-Cutting: 15
- Store Architecture: 10

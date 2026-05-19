# PostFlow Documentation

**Zero-Knowledge Encrypted Post-Production Collaboration Platform**

Version: MVP Mockup (Frontend-First Architecture)
Last Updated: March 9, 2026

---

## Table of Contents

1. [Product Overview](#1-product-overview)
2. [System Architecture](#2-system-architecture)
3. [Data Architecture & State Management](#3-data-architecture--state-management)
4. [Cross-Domain Integration Systems](#4-cross-domain-integration-systems)
5. [Complete Feature List](#5-complete-feature-list)
6. [Permissions & Roles](#6-permissions--roles)
7. [Settings & Configuration](#7-settings--configuration)
8. [Subscription & Business Model](#8-subscription--business-model)
9. [Navigation & Routing](#9-navigation--routing)
10. [Backend Architecture](#10-backend-architecture)
11. [Third-Party Integrations](#11-third-party-integrations)
12. [Key Technical Conventions](#12-key-technical-conventions)
13. [File & Directory Structure](#13-file--directory-structure)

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

---

## 3. Data Architecture & State Management

### AppStore Domains (18+)

The centralized data store (`/lib/appStore.ts`) manages the following state domains, each with its own pub/sub subscription slice:

| Domain | Slice Name | Description |
|---|---|---|
| Projects | `projects` | Multi-org project hierarchy |
| Deliverables | `deliverables` | Video/audio deliverables within projects |
| Approvals | `approvals` | Approval pipeline items (StoreApproval) |
| Notifications | `notifications` | System-wide and project-scoped notifications |
| Activity | `activity` | Activity feed entries |
| Preferences | `preferences` | User preferences (theme, notifications, etc.) |
| Team Members | `teamMembers` | Per-project team membership |
| Schedule Tasks | `schedule` | Gantt/calendar/list tasks and milestones |
| Messages | `messaging` | Chat messages and conversations |
| Chats | `chats` | Chat room definitions |
| Comments | `comments` | Workflow-scoped comments with threads, polls, annotations |
| File Versions | `fileVersions` | Workspace file version history |
| Timeline Comments | `timelineComments` | Timecode-based review comments |
| External Storage Links | `externalStorageLinks` | Linked storage provider connections |
| User Availability | `userAvailability` | Team member availability for scheduling |
| Change Requests | `changeRequests` | Schedule change request workflow |
| Feature Flags | `featureFlags` | Platform-level feature toggles |
| Asset Folders/Tags | `assets` | Digital asset management folders and tags |
| Custom Teams | `customTeams` | Organization-wide team management |
| Invitations | `invitations` | Pending team member invitations |
| Version Control Assets | `versionControl` | Version tree and asset versioning |
| Timeline Data | `timeline` | Timeline playback mock data |
| Schedule Approvals | `scheduleApprovals` | Schedule-scoped approvals |
| Action Items | `actionItems` | Schedule-linked action items |
| Review Sessions | `reviewSessions` | Scheduled review sessions |

### Persistence

- `localStorage` is used for persistence across page reloads
- A `MOCK_DATA_VERSION` cache-busting mechanism (currently version **11**) clears stale localStorage when the mock data schema changes
- Keys cleared include: all appStore domain keys, `workflowStatusStore`, and user session data

### API Response Envelope

All API functions return a discriminated union:

```typescript
type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: { code: string; message: string } };
```

### API Domains (20 modules)

`/lib/api/` contains one module per domain: `activity`, `approvals`, `assets`, `changeRequests`, `comments`, `customTeams`, `deliverables`, `featureFlags`, `fileVersions`, `messaging`, `notifications`, `preferences`, `projects`, `schedule`, `teams`, `userAvailability`, `versionControl`, plus shared `types.ts` and `config.ts`.

---

## 4. Cross-Domain Integration Systems

### 4.1 Messaging Slash Commands (`/lib/messagingActions.ts`)

Users can type slash commands in chat to create cross-domain entities:

| Command | Creates | Side Effects |
|---|---|---|
| `/task` | Schedule task | Activity log entry, notification, chat message with action card |
| `/approval` | Schedule approval (ScheduleApproval) + Store approval (StoreApproval) | Notification, activity entry |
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

Messages with action cards render in a 2-column grid layout with compact card variants. Messages with `#references` show reference cards.

### 4.2 Workflow Bridge (`/lib/workflowBridge.ts`)

When a workflow status changes (e.g., Editing moves from "In Progress" to "Review"), the bridge propagates:

1. **Schedule sync** -- Creates/updates corresponding schedule tasks
2. **Activity log** -- Adds a status-change entry to the activity feed
3. **Notifications** -- Sends relevant notifications to team members
4. **Approval creation** -- When a workflow enters "Review" status, auto-creates a pending approval

### 4.3 Bridge Initialization (`/lib/bridgeInit.ts`)

Registers `registerTransitionCallback` so that workflow status transitions automatically trigger bridge side effects without manual wiring in each component.

### 4.4 Approval-to-Schedule Sync

When an approval is submitted or resolved, corresponding schedule tasks and milestones are updated to reflect the new status.

### 4.5 Workflow Status Store (`/lib/workflowStatusStore.ts`)

Manages per-deliverable workflow statuses with:
- Valid state machine transitions: `not-started` -> `in-progress` -> `review` -> `approved` (with `blocked` as a side state)
- localStorage persistence
- Pre-seeded mock data for 12 deliverables

---

## 5. Complete Feature List

### 5.1 Project Management

- **Multi-organization support** -- users can belong to organizations; SuperAdmins can manage multiple orgs
- **Project CRUD** -- create, edit, archive, delete projects with metadata (genre, format, resolution, frame rate)
- **Project hierarchy** -- Projects contain Deliverables, which contain Workflows
- **Project overview dashboard** -- stats, team, schedule health, recent activity
- **Project settings** -- name, description, team, workflows, metadata
- **Project team management** -- invite members, assign roles, set workflow access

### 5.2 Deliverables

- **Deliverable CRUD** -- create, edit, delete deliverables within projects
- **Deliverable metadata** -- duration, FPS, resolution, aspect ratio, delivery date, episode number
- **Grid and list views** -- switchable layouts for browsing deliverables
- **Deliverable-level navigation** -- each deliverable has its own set of tabs (Workspace, Versions, Assets, Messages, Dashboard, Schedule)

### 5.3 Workflow System (10 Workflows)

Each deliverable has up to 10 independent workflows:

| Category | Workflows |
|---|---|
| **Picture** | Editing, Color Grading, VFX, Subtitles |
| **Sound** | ADR, Foley, Sound Design, Music Scoring |
| **Universal** | QC, Delivery |

Each workflow has:
- **Status tracking** -- Not Started, In Progress, In Review, Approved, Blocked
- **Valid state transitions** enforced by a state machine
- **Dedicated workspace tab** with workflow-specific comments
- **Timeline player** with timecode-based review
- **Annotation overlay** for frame-by-frame markup (freehand, arrow, rectangle, circle, text tools)
- **Color-coded visual identity** consistent across schedule, dashboard, and pipeline views

### 5.4 Approval Pipeline

- **Multi-reviewer approvals** -- assign multiple reviewers with individual status tracking
- **Priority levels** -- Urgent, High, Medium, Low
- **Approval actions** -- Approve, Reject, Request Changes
- **Approval history** -- full audit trail of decisions
- **Approval-to-workflow sync** -- approvals automatically advance workflow status
- **Role-based filtering** -- users only see approvals relevant to their role and workflow access

### 5.5 Timeline & Review

- **Video/audio player** with playback controls (play/pause, skip, volume, speed)
- **Timecode-based commenting** -- comments pinned to specific timecodes
- **Frame-accurate annotations** -- canvas-based drawing overlay with 5 tools (freehand, arrow, rectangle, circle, text), color picker, stroke width, undo/redo
- **Comment threads** -- nested replies with resolution tracking
- **Comment polls** -- inline voting within comments
- **Comment-to-task conversion** -- producer can convert comments into schedule tasks
- **Version comparison** -- side-by-side visual comparison of different versions

### 5.6 Version Control

- **Version tree visualization** -- branching version history displayed as a tree
- **Version CRUD** -- create, upload, delete versions
- **Version status tracking** -- Draft, In Review, Approved, Final
- **Version comparison** -- side-by-side diff views
- **File linking** -- associate external storage files with versions
- **Version details panel** -- metadata, linked files, comments, approval status

### 5.7 Asset Management

- **Folder hierarchy** -- nested folder structure per project/deliverable
- **Asset upload** -- drag-and-drop file upload with metadata
- **Asset tagging** -- custom color-coded tags for organization
- **Asset preview** -- inline preview dialog for images, video, audio, documents
- **Folder CRUD** -- create, rename, delete folders
- **Asset search** -- search by name, tag, type, or folder

### 5.8 Messaging & Chat

- **Project-scoped channels** -- chat rooms linked to specific projects
- **Direct messages** -- 1:1 and group conversations
- **Slash commands** -- `/task`, `/approval`, `/deadline`, `/comment`, `/action`, `/edit`
- **@mention autocomplete** -- mention team members with user search
- **#reference autocomplete** -- reference deliverables, tasks, or approvals
- **Action cards** -- rich message cards showing created tasks/approvals with action buttons
- **Reference cards** -- inline previews of referenced entities
- **Chat settings** -- mute, notification preferences, member management
- **Message reactions** -- emoji reactions on messages
- **Message editing/deletion** -- edit or soft-delete sent messages

### 5.9 Scheduling

- **Three views** -- Gantt chart, Calendar, and List views
- **Task CRUD** -- create, edit, delete tasks with full metadata
- **Milestone management** -- create milestones with completion tracking
- **Task dependencies** -- define task relationships
- **User availability** -- team members can set availability windows
- **Change requests** -- non-admin users can request schedule changes (approval workflow)
- **Schedule notifications** -- configurable alerts for deadlines and overdue tasks
- **Workflow-to-schedule bridge** -- workflow status changes auto-create/update schedule tasks
- **Overdue detection** -- automatic detection and toast alerts for overdue tasks
- **Schedule health indicator** -- On Track / At Risk / Delayed status
- **Schedule export** -- download schedule data
- **Workflow advance dialog** -- when a schedule task completes, offers to advance the linked workflow status
- **Deep-link navigation** -- notification clicks navigate to specific tasks

### 5.10 Unified Dashboard

- **Action items panel** -- prioritized list of pending actions (approvals, reviews, overdue tasks, blockers)
- **Approval pipeline section** -- role-filtered pending approvals with review buttons
- **Recent activity feed** -- timeline of project events with navigation
- **Workflow pipeline** -- per-workflow status overview with task/comment counts
- **Schedule overview** -- stats grid (total/in-progress/completed/blocked), upcoming tasks, health indicator
- **Comments section** -- recent unresolved comments with navigation
- **Dynamic action cards** -- context-aware action buttons (navigate to workspace, schedule, or messages)
- **Chat-originated item tracking** -- secondary "Messages" button for items created via slash commands

### 5.11 Notifications

- **Notification bell** -- real-time badge count in the top bar
- **Notification types** -- comment, mention, approval, version, deadline, task, status-change, system
- **Read/unread tracking** -- mark individual or all as read
- **Important flagging** -- star important notifications
- **Notification preferences** -- granular control over email and in-app notification types
- **Notification page** -- full paginated notification history with filtering

### 5.12 Activity Feed

- **Global activity feed** -- all project activity in chronological order
- **Activity types** -- version upload, approval decision, status change, comment, deliverable created, project created, team change
- **Project scoping** -- activity filtered by user's accessible projects
- **User attribution** -- every entry shows who performed the action

### 5.13 Search & Command Palette

- **Command palette** (Cmd+K / Ctrl+K) -- universal search across projects, deliverables, comments, users
- **Category-based results** -- search, navigation, and action categories
- **Keyboard navigation** -- arrow keys, enter to execute

### 5.14 Client Review Portal

- **Standalone review interface** -- simplified player for external client review
- **Share link access** -- clients access via secure share links
- **Comment & feedback** -- clients can leave timecode-specific comments
- **Approve/reject** -- clients can approve or reject deliverables
- **Download option** -- optional download permission per share link

### 5.15 Share Links

- **Configurable permissions** -- view-only, comment, download
- **Expiration** -- time-based link expiry (hours, days, weeks)
- **Domain restrictions** -- limit access to specific email domains
- **Password protection** -- optional password on share links
- **QR code generation** -- for easy mobile access
- **Access analytics** -- view count, unique viewers, activity tracking

### 5.16 Export System

- **Multiple formats** -- PDF, CSV, JSON export
- **Configurable scope** -- export comments, approvals, tasks, timeline markers
- **Filter options** -- date range, user, status filters
- **Batch export** -- export multiple deliverables at once

### 5.17 Analytics

- **Project analytics** -- task completion rates, approval turnaround times
- **Team analytics** -- per-member contribution tracking
- **Workflow analytics** -- time-in-status metrics per workflow
- **Platform analytics** (SuperAdmin) -- MRR, storage usage, user growth, infrastructure costs

### 5.18 Keyboard Shortcuts

- **Global shortcuts** -- Cmd+K (search), Cmd+/ (help), Escape (close dialogs)
- **Player shortcuts** -- Space (play/pause), J/K/L (shuttle), arrow keys (frame step)
- **Help dialog** -- full shortcut reference accessible via `?`

---

## 6. Permissions & Roles

### Role Hierarchy

PostFlow implements a 4-tier role hierarchy with 9 distinct roles:

```
Platform Level:
  SuperAdmin (Level 100)     -- Platform operations only

Organization Level:
  Admin (Level 90)           -- Full org access
  Producer (Level 80)        -- Full org access (treated as isOrgAdmin)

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

#### Dashboard & Navigation

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Access Dashboard | No | Yes | Yes | Yes | Yes | No |
| Access Notifications | No | Yes | Yes | Yes | No | No |
| Access Activity Feed | No | Yes | Yes | Yes | Yes | No |
| Access Search | No | Yes | Yes | Yes | Yes | No |
| Access Timeline | No | Yes | Yes | Yes | Yes | No |

#### Team Management

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Team | No | Yes | Yes | Yes | No | No |
| Invite Members | No | Yes | Yes | No | No | No |
| Edit Members | No | Yes | Yes | No | No | No |
| Remove Members | No | Yes | Yes | No | No | No |
| Manage Roles | No | Yes | No | No | No | No |

#### Content Actions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| Comment | No | Yes | Yes | Yes | No | No |
| Resolve Comments | No | Yes | Yes | Yes | No | No |
| Delete Comments | No | Yes | No | No | No | No |
| Create Versions | No | Yes | Yes | Yes | No | No |
| Delete Versions | No | Yes | No | No | No | No |
| Upload Assets | No | Yes | Yes | Yes | No | No |
| Delete Assets | No | Yes | No | No | No | No |

#### Approval Actions

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Approvals | No | Yes | Yes | Yes | Yes | No |
| Approve Content | No | Yes | Yes | No | No | No |
| Reject Content | No | Yes | No | No | No | No |
| Request Changes | No | Yes | Yes | No | No | No |

#### Schedule Management

| Permission | SuperAdmin | Admin | Producer | Team Member | Viewer | Client |
|---|---|---|---|---|---|---|
| View Schedule | No | Yes | Yes | Yes | No | No |
| Manage Schedule | No | Yes | Yes | No | No | No |
| Create Tasks | No | Yes | Yes | No | No | No |
| Assign Tasks | No | Yes | Yes | No | No | No |

#### Administrative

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

### Data Filtering by Role

The permissions engine (`/lib/permissionsEngine.ts`) filters data server-side style:

- **Notifications** -- Admin/Producer see all org notifications; team members see only their project's notifications; system notifications visible to all
- **Approvals** -- Admin/Producer see all; team members see approvals for their workflows or where they're a reviewer/submitter
- **Activity** -- Admin/Producer see all; team members see their project's activity
- **Chats** -- Must be an explicit member, or Admin/Producer can see all project chats
- **Comments** -- Filtered by workflow access; team members only see comments in their workflows

### Deliverable-Level Tab Visibility

| Tab | Admin/Producer | Team Member | Viewer | Client |
|---|---|---|---|---|
| Workspace | Yes | Yes | Yes (read-only) | No |
| Versions | Yes | Yes | No | No |
| Assets | Yes | Yes | No | No |
| Messages | Yes | Yes | No | No |
| Dashboard | Yes | Yes | Yes | No |
| Schedule | Yes | Yes | No | No |

### Demo Login Accounts

| Email | Name | Role |
|---|---|---|
| `superadmin@postflow.com` | Rachel Torres | SuperAdmin |
| `admin@postflow.com` | Michael Rodriguez | Admin |
| `producer@postflow.com` | Sarah Chen | Producer |
| `editor@postflow.com` | Alex Kim | Editor |
| `colorist@postflow.com` | Priya Patel | Colorist |
| `vfx@postflow.com` | Jordan Lee | VFX Artist |
| `sound@postflow.com` | Marcus Johnson | Sound Designer |
| `music@postflow.com` | Isabella Martinez | Music Composer |
| `client@studio.com` | Emma Wilson | Client |
| `viewer@postflow.com` | David Brown | Viewer |

Default user: **Sarah Chen** (Producer, `user-1`, `org-1`).

---

## 7. Settings & Configuration

### User Settings (Settings Page)

Accessible via the Settings navigation item. Tabs vary by role:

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
| **Webhooks** | Admin only | Configure webhook endpoints for event notifications |
| **Org Security** | Admin only | Organization-level security policies (IP allowlists, SSO, session timeout) |

### User Preferences Model

```typescript
interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  compactMode: boolean;
  showWorkflowColors: boolean;
  animations: boolean;
  defaultProjectView: 'grid' | 'list';
  emailNotifications: {
    newVersions: boolean;
    reviewRequests: boolean;
    approvalDecisions: boolean;
    commentsMentions: boolean;
    deadlineReminders: boolean;
    weeklyDigest: boolean;
  };
  inAppNotifications: {
    pushNotifications: boolean;
    soundAlerts: boolean;
    desktopNotifications: boolean;
    badgeCount: boolean;
  };
}
```

### Platform Settings (SuperAdmin Only)

- **Platform name and branding** -- customize platform name, support email
- **Storage limits** -- max file size, default storage allocation
- **Security policies** -- session timeout, password requirements, IP restrictions
- **Notification defaults** -- default notification settings for new organizations
- **Performance settings** -- rate limits, API throttling

### System Features (SuperAdmin Only)

Feature flag system for toggling platform capabilities:
- Toggle individual features on/off
- Each flag has: name, description, category, enabled/disabled state
- Changes take effect immediately across all organizations

### Team Color Configuration

- **Per-workflow color assignment** -- each workflow gets a unique color identity
- **Consistent across views** -- colors propagate to Gantt charts, dashboard pipeline, schedule filters, approval badges

---

## 8. Subscription & Business Model

### Pricing Model: Per-Project Billing

PostFlow uses a **per-project subscription model** rather than per-seat licensing, making it ideal for project-based post-production work.

#### Project States & Pricing

| Project State | Monthly Price | Description |
|---|---|---|
| **Created** | Free | Project created but no work started; no billing |
| **Active** | $149/month | Full access to all features; active collaboration |
| **Paused** | $49/month | Read-only access; no new uploads or edits; data preserved |
| **Archived** | $29/month | Long-term storage; read-only access; data retained |

#### Storage Pricing

| Item | Price |
|---|---|
| **Included storage** | 50 GB per active project |
| **Additional storage** | $0.15/GB/month |

#### Storage Modes

| Mode | Description |
|---|---|
| **External** | All media stored on external providers (Google Drive, Dropbox, S3); PostFlow stores only metadata |
| **Internal** | Media stored on PostFlow's infrastructure |
| **Hybrid** | Mix of external and internal storage |

### Billing Entities

#### Per-Project Billing (`ProjectBilling`)

Each project tracks:
- Current billing state and state change history
- Storage mode and usage (internal vs. external)
- Monthly project fee + monthly storage fee = total monthly fee
- Billing period start/end and next billing date
- External storage connections list

#### Per-Organization Billing (`OrganizationBilling`)

Each organization tracks:
- Project breakdown by state (created/active/paused/archived)
- Total storage usage (internal + external)
- Aggregate monthly costs (projects fee + storage fee)
- Payment history and outstanding balance
- Subscription status: `active`, `past_due`, `canceled`, `trialing`
- Trial end date (if applicable)

### Platform Analytics (SuperAdmin View)

The SuperAdmin has access to platform-wide financial metrics:

| Metric | Description |
|---|---|
| **MRR** | Monthly Recurring Revenue across all organizations |
| **Project Revenue** | Revenue from project subscriptions |
| **Storage Revenue** | Revenue from storage overages |
| **Infrastructure Costs** | Estimated server/storage/bandwidth costs |
| **Bandwidth Costs** | Estimated CDN and streaming costs |
| **Profit Margin** | (Revenue - Costs) / Revenue |
| **Growth Metrics** | New orgs, new projects, storage growth, revenue growth % |

### Revenue Impact Calculator

The pricing configuration page includes a real-time revenue impact calculator that shows:
- Current monthly revenue based on active config
- Projected revenue if prices change
- Dollar difference and percentage change
- Based on actual platform statistics (active/paused/archived project counts, total storage)

### Billing Lifecycle

```
Created (free) --> Active ($149/mo) --> Paused ($49/mo) --> Archived ($29/mo)
                       |                    |
                       +-----> Paused ------+
                       |                    |
                       +-----> Archived ----+
```

- **Created -> Active**: Triggered when first deliverable is created or team member invited
- **Active -> Paused**: Manual action by Admin/Producer; editing disabled, data preserved
- **Paused -> Active**: Resume collaboration; full access restored
- **Active/Paused -> Archived**: Long-term storage; minimal cost; read-only
- Any state can transition to **Canceled** (data deletion after grace period)

---

## 9. Navigation & Routing

### Application Views

The application uses a view-based navigation system (not React Router) with three main levels:

| View | Component | Description |
|---|---|---|
| **Projects** | `ProjectsLayout` | Grid/list of all accessible projects |
| **Deliverables** | `DeliverablesListView` | Project detail view showing deliverables |
| **Deliverable** | `ProjectDetailLayout` | Full deliverable workspace with tab navigation |

### Top-Level Navigation (GlobalTopBar)

Accessible from any view:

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
| Versions | `VersionControlView` | Version tree, comparison, file linking |
| Assets | `AssetManagementView` | Folder hierarchy, asset browser, upload |
| Messages | `MessagingHub` | Chat, slash commands, action cards |
| Dashboard | `UnifiedDashboard` | Action items, pipeline, activity, schedule overview |
| Schedule | `ScheduleManager` | Gantt/calendar/list, task management, milestones |

---

## 10. Backend Architecture

### .NET 8 Backend (Planned)

The planned production backend (`/dotnet-backend/`) is organized as:

#### Controllers (28 endpoints)

Activities, Admin, Analytics, Approvals, Assets, Auth, Automation, Billing, ClientPortal, Collaboration, Comments, Dashboard, Debug, Dependencies, FileComparison, Files, Health, Integrations, Invoices, Media, Notifications, Payments, Pricing, Projects, QC, Reviews, Schedule, Search, Shots, Storage, Subtitles, Teams, TimeTracking, Timeline, Trial, Usage, Users, Workflows

#### Services

- `ActivityLoggingService` -- cross-domain activity tracking
- `AdminService` -- platform administration
- `BillingAutomationService` -- automated billing state management
- `EmailNotificationService` -- email delivery
- `FileComparisonService` -- version diff computation
- `InvoicePdfService` / `PdfGenerationService` -- PDF invoice generation
- `NotificationService` -- notification dispatch
- `SearchService` -- full-text search
- `StorageBrowserService` -- external storage browsing
- `StripePaymentService` -- Stripe payment integration
- `TrialManagementService` -- trial period handling

#### Database Schema

PostgreSQL with stored procedures for complex operations. Tables cover all 18+ domains.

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
projects[i].name = newName;
```

### Fire-and-Forget vs. Awaited Calls

| Pattern | When | Example |
|---|---|---|
| `await actions.*()` | Primary user action needing feedback | Save, Delete, Approve |
| `api.*.*()` | Background side effect | Activity log, notification |

### Component Architecture

- Components are organized by feature domain (`/components/workflow/`, `/components/schedule/`, etc.)
- UI primitives live in `/components/ui/` (shadcn/ui)
- Layout components in `/components/layouts/`
- Content templates in `/components/layouts/content-templates/`

---

## 13. File & Directory Structure

```
/
+-- App.tsx                          # Application entry point
+-- components/
|   +-- activity/                    # Activity feed
|   +-- admin/                       # Admin panels (API tokens, audit, webhooks, etc.)
|   +-- analytics/                   # Analytics dashboards
|   +-- annotations/                 # Frame annotation overlay
|   +-- approvals/                   # Approval pipeline
|   +-- assets/                      # Digital asset management
|   +-- auth/                        # Login, signup forms
|   +-- client/                      # Client review portal
|   +-- dashboard/                   # Unified dashboard, projects dashboard
|   +-- deliverables/                # Deliverable CRUD, cards, list views
|   +-- export/                      # Export dialog
|   +-- help/                        # Keyboard shortcuts help
|   +-- integrations/                # Third-party integration management
|   +-- layouts/                     # App shell, top bar, project layouts
|   +-- messaging/                   # Chat, slash commands, action cards
|   +-- mockup/                      # Timeline player
|   +-- notifications/               # Notification bell, notifications page
|   +-- player/                      # Google Drive file browser
|   +-- project/                     # Project overview, settings, team, assets
|   +-- schedule/                    # Gantt, calendar, list, task dialogs
|   +-- search/                      # Command palette
|   +-- settings/                    # User settings page
|   +-- share/                       # Share link dialog
|   +-- storage/                     # Storage connection dialogs
|   +-- superadmin/                  # Platform analytics, pricing, settings
|   +-- team/                        # Team management, color configurator
|   +-- timeline/                    # Enhanced timeline with workflow tabs
|   +-- ui/                          # shadcn/ui components (50+ primitives)
|   +-- version-control/             # Version tree, comparison, details
|   +-- versions/                    # Version creation, linking, history
|   +-- workflow/                    # 10 workflow tab components
|   +-- workspace/                   # Streamlined project workspace
+-- contexts/
|   +-- AuthContext.tsx               # Authentication state
|   +-- ThemeContext.tsx              # Theme (light/dark/system)
|   +-- ToastContext.tsx              # Toast notification context
+-- docs/
|   +-- FRONTEND_MOCK_API_ARCHITECTURE.md  # Architecture blueprint
|   +-- Testing.md                   # Test scenarios
|   +-- PostFlow-Documentation.md    # This document
+-- hooks/
|   +-- useApi.ts                    # Generic API call/mutation hooks
|   +-- useAppStore.ts               # Reactive state subscription hook
|   +-- useKeyboardShortcuts.ts      # Global keyboard shortcut handler
|   +-- usePermissions.tsx           # Permission context hook
|   +-- useRBAC.ts                   # RBAC convenience hook
+-- lib/
|   +-- api/                         # 20 mock API domain modules
|   +-- appStore.ts                  # Centralized data store (18+ domains)
|   +-- bridgeInit.ts                # Cross-domain bridge initialization
|   +-- messagingActions.ts          # Slash command parser & side effects
|   +-- mockData.ts                  # Core mock data (users, projects)
|   +-- mockServices.ts              # Mock auth service
|   +-- mockUsers.ts                 # Demo login account definitions
|   +-- permissions.ts               # RBAC rules, workflow access
|   +-- permissionsEngine.ts         # Data filtering, action guards
|   +-- workflowBridge.ts            # Workflow -> schedule/activity/notification sync
|   +-- workflowStatusStore.ts       # Workflow state machine
|   +-- navigationService.ts         # Deep-link navigation helpers
|   +-- teamColors.ts                # Team color palette definitions
|   +-- utils/                       # Export, share link, storage utilities
|   +-- *MockData.ts                 # Domain-specific mock data files
+-- services/
|   +-- googleDriveService.ts        # Google Drive API client
|   +-- notificationService.ts       # Notification dispatch service
+-- styles/
|   +-- globals.css                  # Tailwind v4 tokens and base styles
+-- types/
|   +-- approval.types.ts            # Approval interfaces
|   +-- asset.types.ts               # Asset interfaces
|   +-- billing.types.ts             # Billing and pricing interfaces
|   +-- export.types.ts              # Export configuration interfaces
|   +-- messaging.types.ts           # Chat and message interfaces
|   +-- project.types.ts             # Project and deliverable interfaces
|   +-- schedule.types.ts            # Schedule task and milestone interfaces
|   +-- shareLink.types.ts           # Share link interfaces
|   +-- storage.types.ts             # Storage connection interfaces
|   +-- versionControl.types.ts      # Version control interfaces
|   +-- workflow.types.ts            # Workflow type definitions
+-- backend/                         # C# backend prototype
+-- dotnet-backend/                  # .NET 8 production backend
```
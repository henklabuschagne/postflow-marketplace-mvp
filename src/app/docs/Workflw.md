These are real-world production workflows that routinely break post-production platforms. Studios discover these problems after months of use, not during demos. If your system survives these 12 scenarios, it is very likely production-ready.

I'll describe each with:

scenario

what happens in reality

why platforms break

what your system must support

1. The “Picture Lock… Not Actually Locked” Disaster
Scenario

Editor locks the episode.

Episode 4
Status: Picture Lock

Work begins:

Color grading

Sound mix

VFX final renders

Subtitles

Two days later the director says:

“We need to replace the opening shot.”

Editor uploads v17.

What breaks platforms

Now everything downstream is invalid.

Color graded v16
Sound mixed v16
Subtitles timed to v16

But the system still shows them as approved.

Chaos.

System requirement

Your platform must support:

version dependency tracking

Color v4 → depends on Edit v16
Sound v5 → depends on Edit v16
Subtitles v2 → depends on Edit v16

When Edit v17 appears:

⚠ Dependent workflows invalidated
2. The 800 Comment Client Review
Scenario

Studio executives review a 60-minute episode.

They leave:

800+ comments

Typical chaos:

duplicate notes

conflicting notes

vague notes

timecode errors

Example:

00:13:21 – Remove this line
00:13:22 – Keep this line
What breaks platforms

Most systems treat comments as flat lists.

Editors cannot process them.

System requirement

You need feedback triage tools:

comment grouping
priority tagging
department routing
merge duplicates
convert to tasks

Producer must filter:

Editorial notes
Sound notes
Color notes
Ignore notes
3. Multi-Editor Parallel Cuts
Scenario

Three editors work simultaneously.

Editor A → Comedy pacing
Editor B → Dramatic pacing
Editor C → Short runtime

Versions branch.

v5
├ v6a
├ v6b
└ v6c
What breaks platforms

Most systems assume linear version history.

They cannot represent:

parallel editorial directions
System requirement

Your version tree is actually perfect for this.

You must support:

branching
comparison playback
branch merging
4. VFX Shot Explosion
Scenario

A 10-second scene has:

22 VFX shots

Each shot has:

plate
temp comp
lighting
final render
client revision

Result:

200+ shot versions
What breaks platforms

Systems designed around single deliverables collapse.

VFX teams require:

shot-level tracking

Tools like
ShotGrid exist for this reason.

System requirement

Hierarchy must support:

Project
Episode
Sequence
Shot
Version
5. The “Client Shared the Review Link”
Scenario

Client sends review link to 30 people.

Suddenly:

40 reviewers
200 comments

Some are:

executives

marketing

interns

What breaks platforms

Permissions collapse.

People start:

approving versions

without authority.

System requirement

Review links must enforce:

comment permission
approval permission
watermark
email validation
expiration
6. Audio Mix Version Hell
Scenario

Sound department produces many versions.

Stereo mix
5.1 mix
Atmos mix
M&E mix
International mix

Each requires different approvals.

What breaks platforms

Systems assume:

one deliverable = one version chain

But audio mixes are parallel deliverables.

System requirement

Deliverable relationships must support:

Parent Deliverable
 ├ Stereo Mix
 ├ 5.1 Mix
 ├ Atmos Mix
 └ M&E Mix

Each has its own workflow.

7. Marketing Trailer Fork
Scenario

Marketing team starts trailer edit before episode is finished.

Trailer uses:

Episode v8

Later the episode becomes:

Episode v15

Trailer now references outdated footage.

What breaks platforms

Systems don't track cross-deliverable dependencies.

System requirement

Your system must track:

Trailer → depends on Episode v8

When Episode v15 appears:

⚠ Trailer footage outdated
8. The “We Need 25 Language Versions” Crisis
Scenario

A streaming platform requires:

25 subtitle languages

Each language has:

subtitle version
review cycle
corrections
What breaks platforms

Systems treat subtitles as:

one file

Reality:

25 workflows
System requirement

You need workflow templating.

Example:

Subtitle Workflow Template

Apply to:

Spanish
French
German
Japanese
Korean
9. The Offline Notes Disaster
Scenario

Executives send notes like:

00:02:13 – Cut this
00:04:22 – Remove music
00:10:01 – Add title

in:

email

PDF

Word doc

What breaks platforms

Notes cannot be imported into timeline.

Editors manually recreate 200 comments.

System requirement

Import parser:

timecode detection
auto-create timeline comments
10. The “Wrong Version Approved”
Scenario

Client approves:

Episode_v12_review.mp4

But editor uploads:

Episode_v13_review.mp4

Producer accidentally sends wrong link.

Now the wrong version is approved.

What breaks platforms

Systems don't lock approvals to specific files.

System requirement

Approval must bind to:

file hash
version ID

Not just filename.

11. Vendor Access Nightmare
Scenario

Three VFX studios work on the same episode.

Vendor A → shots 1–50
Vendor B → shots 51–120
Vendor C → explosions
What breaks platforms

Vendors see:

entire project

including other vendors' work.

System requirement

Asset permissions must support:

shot-level access
deliverable-level access
12. Final Delivery Package Explosion
Scenario

Network requires:

ProRes master
DNxHD broadcast file
Textless version
Closed captions
Audio stems
QC report
Poster frame

This is 15+ files.

What breaks platforms

Most tools only track video file versions.

System requirement

Deliverables must support:

Delivery Package
 ├ Video Master
 ├ Audio Stems
 ├ Subtitles
 ├ QC Report
 └ Artwork

All must be approved together.

The Ultimate Stress Test

If your system handles:

2000 comments
500 versions
200 shots
40 reviewers
20 languages
10 vendors

without confusion…

Then it is production ready.

Brutal Truth About This Industry

Most popular platforms only solve 20–30% of the real pipeline.

Example tools:

Frame.io → excellent review

ShotGrid → excellent VFX tracking

ftrack → pipeline management

But none combine everything well.

That’s the opportunity.





The important thing is: everything revolves around a hierarchy of assets, tasks, and versions, plus event-driven updates.

Below is a simplified studio-level architecture model you can design your platform around.

1. Core Production Hierarchy

All large productions follow a strict hierarchy.

Project
 ├ Episodes / Reels
 │   ├ Sequences
 │   │   ├ Shots
 │   │   │   ├ Assets
 │   │   │   │   ├ Versions
 │   │   │   │   │   └ Reviews
Example
Project: Space Detective

Episode 3
 └ Sequence: Space Chase
     └ Shot: SC_045
         └ Asset: VFX composite
             └ Version: v012

This structure lets teams track thousands of assets and revisions.

2. The Core Data Objects

Large productions usually revolve around 7 core entities.

1. Project

Top-level container.

Contains:

users

teams

deliverables

schedules

Example:

Project
  id
  name
  start_date
  delivery_date
2. Asset

Any creative item.

Examples:

shot

animation rig

soundtrack

title card

Asset
  id
  name
  type
  department

Assets are reusable across shots.

3. Shot

Central object in film/VFX pipelines.

Example naming:

EP03_SC04_SH020

Shots track:

frame range

status

assigned artists

Shot
  id
  sequence_id
  status
  frame_start
  frame_end
4. Task

All work is attached to tasks.

Departments create tasks such as:

editing

lighting

compositing

sound design

color grading

Task
  id
  shot_id
  department
  assigned_to
  status
5. Version

Every upload creates a version.

Version
  id
  task_id
  version_number
  file_path
  created_by
  created_at

Example:

SC04_SH020_comp_v015.mov

Versions are the heart of review systems.

6. Review / Note

Feedback is attached to versions.

Review
  id
  version_id
  reviewer_id
  note
  timestamp

These become timeline comments in modern platforms.

7. Approval

Approvals track decision authority.

Approval
  id
  version_id
  approver
  status
  timestamp

Typical statuses:

pending
approved
changes_requested
rejected
3. Department-Based Pipelines

Each department runs its own workflow.

Example pipeline:

Editorial
   ↓
VFX
   ↓
Color
   ↓
Sound
   ↓
QC
   ↓
Delivery

Each step produces new assets and versions.

Your system should allow dependency tracking.

Example:

Color v3 depends on Editorial v17
4. Event-Driven System (How Studios Avoid Chaos)

Large pipelines rely on events instead of direct actions.

Example event:

VersionUploaded

When triggered:

VersionUploaded
   ↓
CreateReviewTask
   ↓
NotifySupervisor
   ↓
UpdateShotStatus

This is how platforms scale.

Instead of:

upload → UI logic

they use:

upload → event → multiple systems react
5. Status Tracking (Critical for Production)

Every shot and task has production status.

Typical statuses:

Not Started
In Progress
Ready for Review
Needs Changes
Approved
Final

Example:

Shot SC04_SH020
Status: Needs Changes

This allows dashboards like:

Episode 3
  Shots Complete: 73%
  Shots In Review: 12%
  Shots Blocked: 4%
6. File & Media Architecture

Studios manage media separately from metadata.

Metadata system

Stores:

versions

comments

tasks

approvals

Storage system

Stores:

video files

EXR frames

audio stems

Typical architecture:

App Server
   ↓
Metadata DB
   ↓
Media Storage

Media storage might include:

cloud object storage

on-prem render farms

proxy servers

7. Proxy / Playback System

Large files cannot be streamed directly.

Studios generate proxies.

Example pipeline:

Upload master file
      ↓
Generate proxy
      ↓
Attach proxy to version
      ↓
Review players use proxy

Proxy formats:

H264
HLS
low bitrate MP4
8. Role-Based Permission System

Typical production roles:

Admin

Full control.

Producer

Manages schedule, approvals.

Supervisor

Approves department work.

Artist

Uploads versions.

Vendor

Limited access.

Client

Review only.

Permissions are usually scoped by:

project
sequence
shot
task
9. Scheduling & Milestones

Studios plan work using milestones.

Example:

Picture Lock
Temp VFX
Final VFX
Color Pass
Final Mix
Delivery

Each milestone contains:

tasks
due dates
dependencies

Example dependency:

Sound Mix cannot start before Picture Lock
10. Reporting Dashboards

Executives need dashboards like:

Project Health
  Shots Completed
  Tasks Overdue
  Reviews Pending

Example:

Episode 3
  320 shots
  280 approved
  25 in review
  15 blocked
11. Audit Logs (Critical for Studios)

Every action is logged.

User uploaded version
User approved version
User changed deadline

Studios require this for accountability.

12. API & Integrations

Large productions connect many tools.

Common integrations:

editing software

render farms

asset managers

cloud storage

Example:

When a render finishes:

Render Farm
   ↓
Upload version
   ↓
Trigger review
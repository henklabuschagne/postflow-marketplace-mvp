PART 1 — Ideal Production Tracking Database Schema

A robust production system typically has 5 layers of hierarchy.

Project
 → Sequence / Episode
   → Shot / Deliverable
     → Task
       → Version

Then supporting systems:

Users
Teams
Comments
Approvals
Attachments
1. Users Table

Stores everyone involved.

users
-----
id (uuid)
name
email
role
company
created_at
status

Example roles:

admin
producer
editor
artist
vendor
client
reviewer
2. Teams Table

Useful for department management.

teams
-----
id
name
department

Example teams:

Editorial
VFX
Color
Sound
Subtitles
Marketing
3. Team Members

Join table.

team_members
-------------
team_id
user_id
role
4. Projects Table

Top-level container.

projects
--------
id
name
client_name
description
start_date
delivery_date
status
created_by
5. Episodes / Reels

Useful for TV.

episodes
--------
id
project_id
name
episode_number
status

Film projects may skip this level.

6. Sequences Table

Logical scene groups.

sequences
---------
id
episode_id
name
description
order_index

Example:

Opening
Car Chase
Final Battle
7. Shots Table

Most important production object.

shots
-----
id
sequence_id
shot_code
frame_start
frame_end
status
priority
assigned_to

Example:

EP03_SC05_SH012

Status examples:

not_started
in_progress
in_review
approved
final
8. Deliverables Table

Tracks final outputs.

deliverables
------------
id
project_id
name
type
status
due_date

Examples:

Episode 3 master
Trailer
Social media cut
Subtitles pack
9. Tasks Table

All work happens through tasks.

tasks
-----
id
entity_type
entity_id
department
task_name
assigned_to
status
priority
start_date
due_date

Entity types:

shot
sequence
deliverable
asset

Example tasks:

Edit assembly
VFX comp
Color grading
Sound mix
Subtitle timing
10. Versions Table

Every upload creates a version.

versions
--------
id
task_id
version_number
file_path
proxy_path
created_by
status
created_at
parent_version_id

This allows branching version trees.

Example:

v1
v2
v3
v3a
v3b
11. Media Files Table

Stores technical metadata.

media_files
-----------
id
version_id
duration
frame_rate
resolution
codec
file_size
checksum

Important for detecting duplicate uploads.

12. Reviews Table

Represents review sessions.

reviews
-------
id
version_id
reviewer_id
status
review_type
created_at

Review types:

internal
client
vendor
final
13. Approvals Table

Tracks decision authority.

approvals
---------
id
version_id
approver_id
status
comment
created_at

Statuses:

pending
approved
changes_requested
rejected
14. Comments Table

Stores all feedback.

comments
--------
id
version_id
user_id
parent_comment_id
comment_type
content
visibility
created_at

Types:

timeline
annotation
general
system

Visibility:

public
internal
department
15. Timeline Markers Table

Stores frame-accurate notes.

timeline_markers
----------------
id
comment_id
timestamp_seconds
frame_number
x_position
y_position

This enables visual annotations.

16. Attachments Table

Comments may include files.

attachments
-----------
id
comment_id
file_path
file_type
uploaded_by

Examples:

reference images
storyboards
audio notes
17. Activity Log

Critical for auditing.

activity_logs
-------------
id
user_id
entity_type
entity_id
action
metadata
created_at

Example entries:

User uploaded version
User approved version
User changed deadline
PART 2 — Timeline Comment Architecture

Timeline commenting is what makes tools like Frame.io powerful.

The architecture must support:

frame accuracy
annotations
threads
replies
version linking
1. Timeline Coordinates

Each comment stores temporal and spatial data.

timestamp_seconds
frame_number
x_position
y_position

Example:

timestamp: 132.54
frame: 3178
x: 0.42
y: 0.31

This places a marker on the frame.

2. Comment Threads

Timeline comments support discussion.

comments
   id
   parent_comment_id

Structure:

comment
 ├ reply
 ├ reply
 └ reply
3. Annotation Shapes

Annotations can include shapes.

annotations
-----------
id
comment_id
shape_type
geometry
color

Shape types:

arrow
box
circle
freehand
highlight

Geometry stored as JSON.

Example:

{
 "x":0.45,
 "y":0.32,
 "width":0.12,
 "height":0.09
}
4. Version Anchoring

Comments must link to specific versions.

comment
 → version_id

This prevents feedback drifting between edits.

Example:

Version v12
  Comment: remove boom mic

If v13 appears, comment remains tied to v12.

5. Comment Carry-Forward

Advanced systems allow comments to persist across versions.

Algorithm:

If timestamp exists in new version
→ migrate comment
Else
→ mark as outdated

Example:

Comment at 02:13
Shot unchanged
→ comment persists
6. Playback Synchronization

During review playback:

video_time → comment index

Example implementation:

comments_by_time = sorted(comments)
binary_search(current_time)

Efficient for thousands of notes.

7. Real-Time Collaboration

When one reviewer adds a comment:

comment_created_event

Broadcast via:

WebSocket

Other users instantly see:

new marker
8. Comment Filters

Large productions require filters.

show:
  unresolved comments
  client comments
  department comments

Example query:

WHERE visibility = 'public'
AND resolved = false
9. Comment Status

Comments become tasks.

comment_status
--------------
open
in_progress
resolved
ignored

Editors mark them complete.

10. Comment Heatmap

Advanced systems show note density.

timeline heatmap

Example:

00:10 – heavy feedback
00:30 – clean
00:45 – heavy feedback

Helps editors jump to problem areas.

Ideal Production Architecture Summary

Your system should revolve around:

Project
 → Episode
   → Sequence
     → Shot
       → Task
         → Version
           → Review
             → Comment

With supporting systems:

Users
Permissions
Approvals
Timeline markers
Annotations
Activity logs



1. Media Processing Pipeline Architecture

Large productions upload massive files:

ProRes masters
DNxHR files
EXR image sequences
WAV stems

These are not suitable for web playback, so platforms convert them into lightweight review media.

High-Level Pipeline
Upload
 ↓
Ingest Service
 ↓
Media Queue
 ↓
Processing Workers
 ↓
Proxy + Thumbnail Generation
 ↓
Storage
 ↓
Streaming Player
Step 1 — Upload / Ingest

User uploads media.

Example:

Episode3_Edit_v12.mov

The upload service records metadata:

version_id
file_path
file_size
mime_type
checksum
upload_user

Database example:

versions
---------
id
task_id
file_original_path
processing_status

Processing status:

uploaded
processing
ready
failed
Step 2 — Media Ingest Worker

The ingest worker extracts technical metadata.

Typical tools:

ffprobe
mediainfo

Metadata captured:

duration
frame rate
resolution
codec
audio channels
timecode start

Example record:

media_files
-------------
duration: 00:42:13
resolution: 3840x2160
fps: 23.976
codec: ProRes 422 HQ

This metadata powers timeline navigation and playback accuracy.

Step 3 — Job Queue

Media processing is slow and must run asynchronously.

Queue example:

media_jobs
-----------
id
version_id
job_type
status
priority

Job types:

generate_proxy
generate_thumbnails
generate_waveform
transcode_stream

Workers consume jobs from the queue.

Common queue tech:

Redis
RabbitMQ
Kafka
SQS
Step 4 — Proxy Generation

Large files become review proxies.

Typical conversion:

Input:
ProRes 4K 20GB

Output:
H264 1080p 20Mbps
H264 720p 5Mbps

Example FFmpeg command:

ffmpeg -i input.mov -vf scale=1280:-1 -c:v libx264 -preset fast -crf 23 proxy.mp4

Database entry:

proxies
---------
version_id
resolution
bitrate
file_path
Step 5 — Adaptive Streaming

Instead of serving a single video file, modern systems generate HLS streams.

master.m3u8
  1080p.m3u8
  720p.m3u8
  480p.m3u8

Playback automatically adapts to bandwidth.

Example pipeline:

proxy.mp4
 ↓
HLS segmenter
 ↓
.ts segments
 ↓
playlist

Used by platforms like Netflix.

Step 6 — Thumbnail Generation

Thumbnails allow:

timeline scrubbing

preview images

comment snapshots

Typical generation interval:

1 thumbnail every 2 seconds

Example command:

ffmpeg -i proxy.mp4 -vf fps=0.5 thumbnails/%04d.jpg

Database example:

thumbnails
-----------
version_id
timestamp
file_path
Step 7 — Timeline Preview Strip

Some systems generate contact sheets.

Example:

sprite image

A single image containing many frames.

Benefits:

fast scrubbing
low network requests

Database:

preview_sprites
---------------
version_id
sprite_path
frame_map
Step 8 — Audio Waveform Generation

Important for sound workflows.

Waveform generation:

ffmpeg → extract audio samples

Output:

waveform JSON

Example:

waveforms
---------
version_id
sample_data

Used to render visual waveform timelines.

Step 9 — Storage Architecture

Media storage should be separate from metadata.

Typical structure:

Object Storage
  originals/
  proxies/
  thumbnails/
  waveforms/

Example path:

/media/project123/version45/proxy_720p.mp4

Storage technologies often used:

S3-compatible storage
cloud object storage
CDN
Step 10 — Media Player Integration

Player loads:

video stream
thumbnails
timeline comments
waveform

Playback architecture:

Player
 ↓
Stream (HLS)
 ↓
Timeline comment overlay

Timeline comments sync using:

video_time → comment index
2. Event Architecture (Workflow Synchronization)

Without an event system, large production tools become inconsistent and fragile.

Modern systems use event-driven architecture.

Why Events Are Necessary

Example:

Editor uploads version.

This triggers:

Create review
Notify producer
Update task status
Invalidate previous approvals
Generate proxy

If these are done sequentially in one service, the system becomes brittle.

Instead, use events.

Core Event Pattern
Action → Event → Subscribers react

Example:

VersionUploaded

Triggers multiple systems.

Event Flow Example
User uploads version
 ↓
VersionUploaded event
 ↓
Event Bus
 ↓
Subscribers react

Subscribers:

Media Processor
Notification Service
Workflow Engine
Activity Logger
Event Bus Architecture
App Server
   ↓
Event Bus
   ↓
Consumers

Example bus technologies:

Kafka
RabbitMQ
NATS
Redis Streams
Example Event
event: version_uploaded

Payload:

{
  "version_id": "v123",
  "task_id": "task45",
  "user_id": "user88",
  "timestamp": "2026-03-09T10:20"
}
Event Consumers

Multiple systems react independently.

Media Processor
version_uploaded
 → generate proxy
Workflow Engine
version_uploaded
 → update task status

Example:

task.status = "in_review"
Notification Service
version_uploaded
 → notify reviewers

Recipients:

producer
supervisor
client
Activity Log
version_uploaded
 → create activity record

Example:

"Editor uploaded v12"
Event Types You Should Support

Core event categories:

Media Events
version_uploaded
proxy_generated
media_processing_failed
Workflow Events
task_started
task_completed
workflow_status_changed
Review Events
comment_created
comment_resolved
annotation_added
Approval Events
approval_requested
approval_granted
approval_rejected
Project Events
user_invited
deadline_changed
milestone_created
Event Store

All events should be stored.

Example table:

events
------
id
event_type
payload
created_at

Benefits:

debugging
analytics
audit history
rebuild system state
Real-Time Collaboration

Events also power live updates.

Example:

User leaves comment.

comment_created event

Broadcast via:

WebSocket

Other users instantly see:

new timeline marker
Event Retry Mechanism

Processing may fail.

Example:

proxy generation failed

Queue system retries.

Example:

retry_count < 3

If still failing:

status = failed
alert system
Example Full Event Flow
Editor uploads video

Event chain:

version_uploaded
   ↓
generate_proxy
   ↓
proxy_ready
   ↓
review_created
   ↓
notify_producer

Everything happens asynchronously.

Ideal System Architecture

Putting it all together:

User
 ↓
API
 ↓
Database
 ↓
Event Bus
 ↓
Workers

Workers handle:

media processing
notifications
workflow updates
analytics
Final Production Architecture

A scalable post-production system looks like this:

Frontend (Review UI)
      ↓
API Layer
      ↓
Database (metadata)
      ↓
Event Bus
      ↓
Worker Services

Worker services:

Media Processor
Notification Engine
Workflow Engine
Analytics
Search Indexer



The “version dependency graph” used to track how edits affect sound, color, VFX, subtitles, and delivery outputs

This is one of the most important (and least understood) systems in professional post-production platforms. If your app supports a version dependency graph, you prevent the biggest production disasters: downstream work becoming invalid when upstream edits change.

Studios like those delivering content for Netflix or managing large VFX pipelines through systems like ShotGrid rely on dependency graphs to track how a new edit ripples through sound, color, subtitles, and VFX.

Think of it as a directed graph of versions, not just a list.

1. The Core Idea

Every version can depend on another version.

Example:

Editorial v15
   ↓
Color v3
   ↓
Delivery Master v1

If Editorial v16 is uploaded:

Color v3 becomes outdated

Delivery Master v1 becomes invalid

The system should detect this automatically.

2. Example Real Production Dependency Graph

Example TV episode pipeline:

Editorial_v18
 ├── VFX_v12
 │     └── Color_v4
 │            └── Master_v2
 │
 ├── SoundEdit_v9
 │     └── FinalMix_v3
 │            └── Master_v2
 │
 └── Subtitles_v5
        └── Master_v2

Everything ultimately flows into the delivery master.

3. Typical Department Dependencies

Real productions follow roughly this structure.

Editorial
   ├── VFX
   │     └── Color
   │
   ├── Sound Edit
   │     └── Final Mix
   │
   ├── Music
   │
   └── Subtitles / Captions

Delivery packages combine them all.

Final Master
 ├ Video (Color)
 ├ Audio (Final Mix)
 ├ Subtitles
 └ QC Reports
4. Database Model for Version Dependencies

You need a self-referencing dependency table.

Versions Table
versions
-------
id
asset_id
task_id
version_number
created_by
created_at
status
Dependency Table
version_dependencies
--------------------
id
version_id
depends_on_version_id
dependency_type

Example rows:

version_id	depends_on_version_id	type
Color_v4	Editorial_v18	source
FinalMix_v3	Editorial_v18	source
Master_v2	Color_v4	video
Master_v2	FinalMix_v3	audio
Master_v2	Subtitles_v5	subtitles
5. Dependency Types

Useful dependency types:

source
video
audio
vfx
subtitle
reference

Example:

Color_v4 → depends on → Editorial_v18
(type: source)
6. Detecting Outdated Work

When a new version appears:

Editorial_v19 uploaded

System checks:

versions depending on Editorial_v18

Affected nodes:

Color_v4
VFX_v12
SoundEdit_v9

These should automatically become:

status = "outdated"
7. Propagation of Invalidations

Invalidation must cascade downstream.

Example:

Editorial_v18 → Color_v4 → Master_v2

If editorial changes:

Editorial_v19

Then:

Color_v4 = outdated
Master_v2 = outdated
8. Graph Traversal Algorithm

When version changes:

function markDependentsOutdated(version_id):

  dependents = findVersionsDependingOn(version_id)

  for each dependent:
      if dependent.status != outdated:
          dependent.status = outdated
          markDependentsOutdated(dependent.id)

This recursively marks the whole chain.

9. Visual Graph (Studio Tools Show This)

Professional tools show dependency graphs visually.

Example:

Editorial v18
   │
   ├── VFX v12
   │      │
   │      └── Color v4
   │             │
   │             └── Master v2
   │
   ├── Sound Edit v9
   │      │
   │      └── Final Mix v3
   │             │
   │             └── Master v2
   │
   └── Subtitles v5

Nodes = versions
Edges = dependencies.

10. Real Example: A Late Edit Disaster

Producer uploads:

Editorial_v20

But the following already exist:

Color_v7
FinalMix_v6
Subtitles_v9
Master_v4

Your system should automatically show:

⚠ Color_v7 outdated
⚠ FinalMix_v6 outdated
⚠ Subtitles_v9 outdated
⚠ Master_v4 outdated
11. Smart Rebuild Suggestions

Advanced systems suggest rebuild order.

Example:

Editorial v20 uploaded

System suggests:

1 Re-render VFX
2 Re-grade Color
3 Update Subtitles
4 Re-mix Sound
5 Rebuild Master
12. Partial Rebuilds

Sometimes only some shots changed.

Example:

Editorial_v20
Changed shots:
SC04_SH010
SC04_SH015

Only VFX for those shots becomes outdated.

Example graph:

Shot_SH010_VFX_v3 → outdated
Shot_SH015_VFX_v2 → outdated

Other shots remain valid.

13. Graph Storage Option (Advanced)

Instead of relational tables, some studios use graph databases.

Example technologies:

Neo4j

AWS Neptune

Graph query example:

MATCH (v:Version)-[:DEPENDS_ON]->(parent)
RETURN v

But relational tables are usually enough.

14. Handling Multi-Asset Deliverables

Deliverables often depend on multiple assets.

Example OTT delivery:

4K HDR Master
5.1 Audio Mix
Stereo Mix
English Subtitles
Spanish Subtitles
QC Report

Graph:

Delivery Package v2
 ├ Video Master
 ├ Audio 5.1
 ├ Audio Stereo
 ├ ENG Subs
 ├ SPA Subs
 └ QC
15. UI Indicators Users Expect

Good production apps show:

Version badges
✔ Approved
⚠ Outdated
⏳ Waiting for dependency
Dependency warnings

Example:

⚠ This version was created from Editorial_v18
A newer editorial version exists (v19)
16. Dependency Locking (Optional)

Some studios enforce dependency locks.

Example:

You cannot upload:

Color_v8

unless:

Editorial_v19 approved
17. Workflow Automation Example

Upload event:

Editorial_v19 uploaded

Triggers:

1 Mark dependent versions outdated
2 Create new tasks
3 Notify departments

Example tasks created:

Re-grade color
Rebuild mix
Update subtitles
18. What Most Post Platforms Get Wrong

Many tools only track:

asset → versions

But real productions need:

version → version dependencies

Without it:

VFX works on wrong edits

sound mixes outdated cuts

subtitles drift

deliveries fail QC

19. Simplified Schema Overview

Core tables:

projects
assets
tasks
versions
version_dependencies
reviews
approvals
deliverables

Relationships:

project
  └ assets
        └ tasks
              └ versions
                    └ version_dependencies



                    Shot Lineage Graph (VFX-heavy films)

Think of it as a supercharged version dependency graph, but at the shot level instead of asset level. It’s designed for productions with thousands of shots and revisions.

Core Concept

Each shot has multiple versions, and each version can have multiple sub-assets (VFX plates, renders, mattes, sim caches, etc.). The shot lineage graph tracks exactly how each shot version was produced, including upstream references.

Graph Structure
Shot_001_v12
 ├── Plate_v5
 ├── FXSim_v3
 ├── CGComp_v7
 └── Color_v4

Nodes = shot versions or sub-assets

Edges = dependency / derivation relationships

Key Features

Revisions per shot – you can instantly see which shots need updates if a comp changes.

Upstream/downstream tracing – find every shot affected if a plate changes.

Partial rebuilds – only re-render changed elements, saving time.

Cross-shot dependencies – e.g., if Shot_002 uses a CG element from Shot_001, changes propagate correctly.

Database Schema (simplified)
shots
-----
id
sequence_id
shot_number
description

shot_versions
-------------
id
shot_id
version_number
status
created_at
created_by

shot_dependencies
-----------------
id
shot_version_id
depends_on_shot_version_id
dependency_type

This is exactly what studios like ILM, Weta, and MPC use internally. It allows for 10,000+ shots with complex FX to be tracked safely.

2️⃣ Delivery Package Generator (OTT deliveries)

Once the VFX/color/audio/subtitles are finished, the delivery package generator automates the process of assembling the final OTT deliverables, following Netflix, Apple, Amazon, Disney+ specifications.

Core Components

Input mapping – determine which versions of each asset (video, audio, subtitles) go into the package.

Transcoding & packaging – encode in multiple resolutions/bitrates (4K HDR, 1080p SDR, mobile).

QC validation – check for missing subtitles, wrong audio channels, color gamut, and HDR metadata.

Manifest & metadata assembly – attach EIDR IDs, captions, closed captions, content ratings, and delivery notes.

Output formats – e.g., IMF packages, HLS streams, ProRes masters.

Example Workflow
Master_v3
 ├── Video_4K_HDR_v3
 ├── Audio_5.1_v2
 ├── Audio_ST_v2
 ├── ENG_Subtitles_v2
 ├── SPA_Subtitles_v1
 └── QC_Reports_v1

Generator automatically:

Assembles these into Netflix-compliant IMF packages

Verifies all tracks are included

Flags mismatched frame rates or color space errors

Generates delivery manifests

Database Schema (simplified)
deliverables
------------
id
project_id
name
delivery_date
status

deliverable_assets
------------------
id
deliverable_id
asset_type (video/audio/subtitle)
version_id
file_path

deliverable_manifest
-------------------
id
deliverable_id
metadata_json
3️⃣ How the Shot Lineage & Delivery Generator Work Together

Shot lineage graph ensures all VFX, color, and audio versions are up-to-date.

Delivery generator queries the latest approved versions for each asset.

Builds the final OTT package automatically, with minimal human intervention.

Updates the version dependency graph: now the delivery itself is a node in the master dependency graph.

Editorial_v20
 ├─> VFX Shots (Shot lineage graph)
 ├─> Color
 ├─> Audio Mix
 └─> Subtitles
       └─> Delivery Package Generator → OTT Master





       Studio-Level Post-Production DAG
               ┌─────────────┐
               │  Editorial  │
               │  Timeline   │
               │  vN         │
               └─────┬───────┘
                     │
                     ▼
             ┌──────────────┐
             │ Shot Lineage │
             │ Graph vN     │
             └─────┬────────┘
       ┌────────────┼─────────────┐
       ▼            ▼             ▼
  ┌─────────┐   ┌─────────┐   ┌─────────┐
  │  VFX    │   │ Color   │   │  Audio  │
  │ Comp vN │   │ Grade vN│   │ Mix vN  │
  └─────────┘   └─────────┘   └─────────┘
       │            │             │
       └─────┬──────┴─────┬───────┘
             ▼            ▼
        ┌────────────┐  ┌─────────────┐
        │ Subtitles  │  │ QC Reports  │
        │ Captions   │  │ Checks      │
        └─────┬──────┘  └─────────────┘
              │
              ▼
       ┌─────────────────┐
       │ Delivery Package│
       │ Generator       │
       │ (IMF / HLS / OTT)│
       └────────┬────────┘
                │
                ▼
           ┌─────────┐
           │ OTT     │
           │ Master  │
           │ vN      │
           └─────────┘
🔹 How to Read the DAG

Editorial Timeline – starting point; editors produce versions of the cut.

Shot Lineage Graph – tracks every shot and sub-asset revision; ensures VFX, color, audio are synced.

VFX / Color / Audio – independent branches, all referencing the shot lineage for updates.

Subtitles & QC – auxiliary nodes that validate accessibility, specs, and compliance.

Delivery Package Generator – collects latest approved versions from all branches, applies formatting rules, and outputs OTT masters.

OTT Master – final deliverable ready for Netflix, Apple, or Amazon distribution.


Event-Driven Post-Production Workflow
           ┌───────────────────────┐
           │ Editorial Timeline vN │
           └─────────┬─────────────┘
                     │
                     ▼
          ┌───────────────────────┐
          │ Shot Lineage Graph    │
          │ (tracks all versions)│
          └─────────┬─────────────┘
                     │
       ┌─────────────┼──────────────┐
       ▼             ▼              ▼
  ┌─────────┐   ┌─────────┐    ┌─────────┐
  │ VFX     │   │ Color   │    │ Audio   │
  │ Comp vN │   │ Grade vN│    │ Mix vN  │
  └───┬─────┘   └─────┬──┘    └───┬─────┘
      │              │             │
      ▼              ▼             ▼
 ┌─────────┐     ┌─────────┐   ┌─────────┐
 │ Event   │     │ Event   │   │ Event   │
 │ Trigger │     │ Trigger │   │ Trigger │
 │ VFX    ↑─────▶Color    ↑───▶Audio   ↑
 │ Done   │     │ Done    │   │ Done    │
 └─────────┘     └─────────┘   └─────────┘
      │               │             │
      └──────┬────────┴───────┬─────┘
             ▼                ▼
       ┌────────────┐     ┌─────────────┐
       │ Subtitles  │     │ QC Reports  │
       │ Captions   │     │ Checks      │
       └─────┬──────┘     └─────┬───────┘
             │                 │
             ▼                 ▼
      ┌─────────────────────────────┐
      │ Delivery Package Generator   │
      │ (IMF / HLS / OTT)            │
      └─────────────┬───────────────┘
                    │
                    ▼
               ┌─────────┐
               │ OTT     │
               │ Master  │
               │ vN      │
               └─────────┘
🔹 How the Event Architecture Works

Version Update Triggers – Every time a VFX shot, audio mix, or color grade is updated, it emits an event (VFX_Completed, Color_Approved, Audio_Finalized).

Subscribers React – Downstream systems (subtitles, QC, delivery generator) subscribe to these events.

Automatic Propagation – Once all dependent events for a shot are complete, the delivery generator rebuilds packages automatically.

Lineage + Event Sync – The shot lineage ensures every event points to the correct version, avoiding accidental use of outdated assets.

Notifications & Audit – Events can trigger notifications to supervisors, logs for compliance, and real-time dashboards.

✅ This combination of DAG + event-driven updates is exactly what enables studios to manage thousands of shots, revisions, and delivery outputs reliably, without manual intervention.


Studio Pipeline Blueprint – End-to-End
           ┌─────────────────────────────┐
           │  Raw Camera Media / Plates  │
           └───────────┬─────────────────┘
                       │
                       ▼
           ┌─────────────────────────────┐
           │ Media Ingest & Proxy Gen    │
           │ • Generate proxies          │
           │ • Extract metadata          │
           │ • Create thumbnails         │
           └───────────┬─────────────────┘
                       │
                       ▼
           ┌─────────────────────────────┐
           │ Production Tracking DB      │
           │ • Shots, Sequences          │
           │ • Versions & Dependencies   │
           │ • Timeline Comments         │
           └───────────┬─────────────────┘
                       │
                       ▼
           ┌─────────────────────────────┐
           │ Shot Lineage Graph          │
           │ • Track every edit, VFX,   │
           │   color, audio version     │
           └───────────┬─────────────────┘
                       │
      ┌────────────────┼─────────────────┐
      ▼                ▼                 ▼
  ┌─────────┐     ┌─────────┐       ┌─────────┐
  │ VFX     │     │ Color   │       │ Audio   │
  │ Comp vN │     │ Grade vN│       │ Mix vN  │
  └───┬─────┘     └─────┬──┘       └───┬─────┘
      │                │                │
      ▼                ▼                ▼
 ┌─────────┐      ┌─────────┐      ┌─────────┐
 │ Event   │      │ Event   │      │ Event   │
 │ Trigger │      │ Trigger │      │ Trigger │
 │ VFX Done│      │ Color   │      │ Audio   │
 └─────────┘      └─────────┘      └─────────┘
      │                │                │
      └───────┬────────┴───────┬────────┘
              ▼                ▼
       ┌──────────────┐    ┌───────────────┐
       │ Subtitles    │    │ QC Checks      │
       │ Captions     │    │ Technical, HDR │
       └─────┬────────┘    └─────┬─────────┘
             │                  │
             ▼                  ▼
       ┌─────────────────────────────┐
       │ Delivery Package Generator   │
       │ • IMF / HLS / DASH           │
       │ • OTT Specs (Netflix/Apple)  │
       │ • Auto QC Verification       │
       └─────────────┬───────────────┘
                     │
                     ▼
               ┌─────────────┐
               │ OTT Master  │
               │ vFinal      │
               └─────────────┘
🔹 Key Architecture Layers

Media Layer – Handles raw files, proxy generation, streaming proxies, thumbnails for review.

Database & Production Tracking – Centralized DB tracking every shot, version, and timeline comment.

Lineage Graph / Version DAG – Tracks dependencies between VFX, color, audio, and subtitles. Any change propagates downstream.

Event-Driven Triggers – Automatically notify dependent tasks and update downstream systems.

QC Layer – Ensures technical specs, HDR compliance, closed captions, and other delivery requirements are validated automatically.

Delivery Automation – Generates packages in Netflix/Apple/Amazon specs with IMF/HLS/DASH output, tied to version lineage.
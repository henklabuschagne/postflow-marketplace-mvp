Risk 4: Workflow State Machine Is Too Simple

You use:

not-started
in-progress
review
approved
blocked

Real productions require more states.

Example editing workflow:

not-started
assembly
rough-cut
fine-cut
director-review
producer-review
picture-lock

Your state machine will feel too shallow for real productions.

3. Permission Model Gaps

Your RBAC system is good but missing some crucial controls.

Missing 1: Internal vs Client Comments

You currently allow comments but not comment visibility levels.

You need:

PUBLIC
INTERNAL
DEPARTMENT

Example:

Editor comment:

“Client note makes no sense.”

Client should not see that.

Missing 2: Approval Authority

Right now:

Admin / Producer approve

But productions require approval hierarchy.

Example:

Editor submits
Producer approves
Director approves
Studio approves

Each level must be configurable.

Missing 3: Read-Only Commenting

Your viewer role cannot comment.

But in reality:

Executives often:

view + comment

without editing rights.

You need:

Viewer (view only)
Reviewer (comment only)
Client (comment + approve)
Missing 4: Asset Visibility Restrictions

Vendors should not see all assets.

Example:

VFX studio should only see:

shots 200–350

Your system currently exposes full project asset structure.

You need:

asset-level access control
4. Workflow Gaps vs Real Productions

These are missing operational workflows.

Missing 1: Shot Management (Huge)

VFX workflows operate at shot level, not deliverable level.

Example:

Episode 3
  → Shot 010
  → Shot 011
  → Shot 012

Each shot has:

plates

renders

versions

notes

status

This is why systems like ShotGrid exist.

Without shot tracking, VFX teams cannot work efficiently.

Missing 2: Render / Export Tracking

Real workflows involve exports like:

DNxHR master
ProRes master
H264 review
DCP
Broadcast MXF

You need:

export presets
render status
delivery packages
Missing 3: Dependency Chains

Example pipeline:

Editing
   ↓
Color
   ↓
Sound
   ↓
QC

Your workflows are parallel, but real workflows have dependencies.

Missing 4: File Locking

Editors must lock versions.

Example:

v7 locked → color grading starts

If editor uploads v8 afterward:

Chaos.

You need:

version locking
workflow locking
picture lock enforcement
Missing 5: Media Proxy System

You stream from Google Drive, which is smart.

But you need:

proxy generation
adaptive streaming
timecode sync

Otherwise large media will struggle.

5. Critical Features You Should Add

These would make PostFlow extremely powerful.

1. Decision Log

Producers need:

Decision timeline

Example:

Feb 10
Director approved v4

Feb 12
Studio requested music change

Feb 14
Marketing requested new ending

Helps track why changes happened.

2. Review Sessions

You already have this partially.

But real productions schedule:

Client Review Session

Where:

everyone joins

comments appear live

playback synced

3. Version Impact Warnings

Example:

Editor uploads new version.

System warns:

Sound design started on v6.
Uploading v7 may invalidate audio work.
4. Feedback Consolidation

When clients leave 200 comments, producers need:

merge similar comments
group feedback
prioritize notes
5. Client Feedback Gate

Before comments reach editors:

Client → Producer review → Editorial tasks

Prevents comment chaos.

6. Offline Notes Import

Clients often send notes like:

02:13 – remove this shot
04:21 – fix color

System should convert these into timeline markers.

Final Evaluation
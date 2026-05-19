100 Real-Life Scenario Test Cases
A. Authentication, Roles, Organization, and Access Control
1. Admin logs into the correct organization

Scenario: An Admin belongs to one organization and signs in with valid credentials.
Precondition: Admin demo account exists and is assigned to Org A.
Steps: Log in as Admin.
Expected Result: User lands in Org A context, sees org projects, dashboard, notifications, and admin-level features.

2. SuperAdmin cannot access project workspace directly

Scenario: A SuperAdmin tries to open a project workspace.
Precondition: SuperAdmin account exists; project exists in an org.
Steps: Log in as SuperAdmin and attempt to navigate to a project.
Expected Result: Access is blocked; SuperAdmin can only access platform operations, not project/deliverable/workflow content.

3. Viewer has read-only access to assigned project

Scenario: A Viewer opens a project they are assigned to.
Precondition: Viewer assigned to Project A.
Steps: Log in as Viewer and open the project.
Expected Result: Viewer can open dashboard/workspace in read-only mode, but cannot create versions, comments requiring write access, tasks, or assets.

4. Client cannot access internal app pages

Scenario: A Client attempts to enter the main app directly instead of the review portal.
Precondition: Client exists only as review portal user.
Steps: Log in or open internal app route.
Expected Result: Access is denied; client is redirected or shown an authorization error.

5. Producer can create a new project

Scenario: Producer creates a new TV project.
Precondition: Producer role assigned.
Steps: Open project list, click create, complete metadata, save.
Expected Result: Project is created successfully and visible in org project list.

6. Team member cannot create a project

Scenario: Editor tries to create a project.
Precondition: Editor logged in.
Steps: Attempt to access create project flow.
Expected Result: Create action is hidden or blocked by permission check.

7. Admin invites a new VFX Artist to a project

Scenario: Admin adds a VFX Artist to an existing project.
Precondition: Project exists; VFX Artist user exists or can be invited.
Steps: Open team management, invite/add member, assign role.
Expected Result: User appears in project team with VFX workflow access only.

8. Admin changes a user role from Editor to Colorist

Scenario: Team member role changes mid-project.
Precondition: Admin logged in; user is currently Editor.
Steps: Edit member role and save.
Expected Result: User loses Editing access and gains Color Grading access; permissions update immediately.

9. Producer cannot manage roles

Scenario: Producer attempts to change user roles.
Precondition: Producer logged in.
Steps: Open team management and attempt role change.
Expected Result: Role management action is unavailable or blocked.

10. Multi-organization user only sees their own organization’s data

Scenario: A non-SuperAdmin user belongs to Org A only.
Precondition: Org A and Org B both contain projects.
Steps: Log in as Admin of Org A.
Expected Result: User can only see Org A data, never Org B data.

B. Project and Deliverable Management
11. Admin creates a movie project without episodes

Scenario: A movie project is created that skips episode structure.
Precondition: Admin logged in.
Steps: Create project with type movie.
Expected Result: Project supports deliverables directly; episode layer is optional and not required.

12. Producer edits project metadata

Scenario: Producer updates frame rate and resolution.
Precondition: Existing project.
Steps: Open project settings, edit metadata, save.
Expected Result: Updated metadata displays everywhere project info is referenced.

13. Admin archives a completed project

Scenario: Project is complete and should be archived.
Precondition: Project exists and is active.
Steps: Archive project.
Expected Result: Project is moved out of active list and flagged archived.

14. Producer cannot permanently delete a project

Scenario: Producer tries to delete a project.
Precondition: Producer logged in.
Steps: Attempt delete action.
Expected Result: Delete is blocked because only Admin can delete.

15. Admin creates a deliverable inside a project

Scenario: A deliverable for Episode 1 master export is added.
Precondition: Project exists.
Steps: Create deliverable with metadata including FPS, resolution, aspect ratio, delivery date.
Expected Result: Deliverable appears under the project with correct metadata.

16. Deliverable tabs load correctly

Scenario: User opens a deliverable and navigates through all deliverable-level tabs.
Precondition: Deliverable exists.
Steps: Open Workspace, Versions, Assets, Messages, Dashboard, Schedule, Shots, Delivery.
Expected Result: Each tab loads according to role permissions and deliverable context.

17. Viewer cannot see Versions tab

Scenario: Viewer opens a deliverable.
Precondition: Viewer assigned to project.
Steps: Open deliverable.
Expected Result: Versions, Assets, Messages, Schedule, Shots, Delivery tabs are hidden; only allowed tabs appear.

18. Team member cannot access Delivery tab

Scenario: Editor opens deliverable navigation.
Precondition: Editor assigned to project.
Steps: Open deliverable.
Expected Result: Delivery tab is hidden for team member roles.

19. Deliverable list view and grid view switch correctly

Scenario: User changes browsing mode.
Precondition: Multiple deliverables exist.
Steps: Switch from grid to list and back.
Expected Result: Same data appears in both views with layout only changed.

20. Delete deliverable removes it from project structure

Scenario: Producer deletes a mistaken duplicate deliverable.
Precondition: Deliverable exists.
Steps: Delete deliverable.
Expected Result: Deliverable disappears from project navigation and related lists.

C. Workflow Status, State Machine, and Workflow Templates
21. Editor starts Editing workflow from Not Started to In Progress

Scenario: Editor begins work on a new deliverable.
Precondition: Editing workflow is in initial state.
Steps: Move workflow status to In Progress.
Expected Result: Transition succeeds only if allowed by the template/state machine.

22. Invalid workflow transition is blocked

Scenario: User tries to jump from Not Started directly to Approved.
Precondition: Workflow template does not allow this transition.
Steps: Attempt status update.
Expected Result: System blocks transition and shows only valid next states.

23. Workflow state labels are template-aware

Scenario: Deliverable uses a custom workflow template.
Precondition: Custom template assigned.
Steps: Open workflow UI.
Expected Result: Labels, colors, status dots, and allowed transitions reflect assigned template.

24. Producer assigns a custom workflow template to one deliverable only

Scenario: One deliverable requires a custom review path.
Precondition: Default template exists; custom template exists.
Steps: Apply custom template to Deliverable A.
Expected Result: Deliverable A uses custom transitions; Deliverable B still uses default template.

25. Built-in workflow template cannot be deleted

Scenario: Admin attempts to delete a default template.
Precondition: Built-in template exists.
Steps: Open template admin page and delete default template.
Expected Result: Delete is blocked.

26. Custom workflow template can be created and reused

Scenario: Producer defines a “Client Hold” state.
Precondition: Workflow template page accessible.
Steps: Create template with custom state and transitions, save, apply.
Expected Result: Template appears in list and can be assigned to deliverables.

27. Transition requiring approval enforces approval first

Scenario: Workflow has a rule that approval is required before entering Approved.
Precondition: Template configured with requiresApproval=true.
Steps: Attempt to move to Approved without approval.
Expected Result: Transition is blocked until approval conditions are met.

28. Transition requiring a specific role is enforced

Scenario: Only Producer may move workflow to Approved.
Precondition: Template transition includes requiredRole=Producer.
Steps: Editor attempts transition.
Expected Result: Transition denied.

29. Workflow status change auto-creates linked schedule task

Scenario: A transition is configured with autoCreateTask.
Precondition: Template transition has autoCreateTask=true.
Steps: Move to next state.
Expected Result: New linked task is created in schedule.

30. Workflow alias matching works case-insensitively

Scenario: System receives “Color” instead of “Color Grading.”
Precondition: Alias mapping exists.
Steps: Open workflow or run status function using alias.
Expected Result: Correct workflow is resolved and shown.

D. Timeline, Review, Comments, Annotations
31. User posts a timecode-based comment on a video frame

Scenario: Editor spots a flash frame issue at 00:01:12:08.
Precondition: Version loaded in timeline player.
Steps: Pause at timecode, add comment, save.
Expected Result: Comment is pinned to exact timecode and visible in thread list.

32. Nested replies work inside a comment thread

Scenario: Producer replies to editor’s timing note and VFX Artist replies after that.
Precondition: Parent comment exists.
Steps: Add reply and nested reply.
Expected Result: Thread structure preserves reply hierarchy.

33. Comment can be marked resolved

Scenario: Editor fixes issue and resolves thread.
Precondition: Open comment exists.
Steps: Mark as resolved.
Expected Result: Comment status updates and UI reflects resolved state.

34. Viewer cannot create comments

Scenario: Viewer watches content and attempts to comment.
Precondition: Viewer assigned to project.
Steps: Try adding comment in workspace.
Expected Result: Comment action unavailable or denied.

35. Client can create public comment only in review portal

Scenario: Client leaves feedback on shared link.
Precondition: Active share link with commenting enabled.
Steps: Open portal, post comment.
Expected Result: Comment is saved as public visibility only.

36. Comment priority is displayed correctly

Scenario: Producer marks a note as Critical.
Precondition: Comment form includes priority.
Steps: Create Critical priority comment.
Expected Result: Comment shows Critical badge in thread and filters.

37. Department visibility comment is hidden from unrelated departments

Scenario: VFX Artist posts department-only comment.
Precondition: Visibility=department, VFX context.
Steps: View as VFX Artist, Editor, Client.
Expected Result: Only VFX department and Admin/Producer can see it.

38. Internal comment is not visible to client

Scenario: Team discusses internal issue before client delivery.
Precondition: Internal comment exists.
Steps: Open internal app as team member and review portal as client.
Expected Result: Internal comment appears only for internal users.

39. Comment poll records votes correctly

Scenario: Team votes between two subtitle timing options.
Precondition: Poll-enabled comment exists.
Steps: Multiple users vote.
Expected Result: Poll counts and selected options update correctly.

40. Comment-to-task conversion creates a schedule task

Scenario: Producer converts “Fix boom mic reflection” into a task.
Precondition: Existing comment thread.
Steps: Convert comment to task.
Expected Result: Schedule task is created and linked back to the comment.

41. Annotation overlay supports freehand drawing

Scenario: Colorist marks a problem area with freehand annotation.
Precondition: Annotation tool loaded.
Steps: Select freehand, draw, save.
Expected Result: Annotation appears on correct frame and persists.

42. Annotation arrow tool works

Scenario: Producer points to a dead pixel in frame.
Precondition: Player paused on frame.
Steps: Select arrow tool and place marker.
Expected Result: Arrow annotation is rendered and saved correctly.

43. Annotation rectangle, circle, and text tools work

Scenario: User uses multiple annotation tool types on one frame.
Precondition: Annotation canvas loaded.
Steps: Add rectangle, circle, and text label.
Expected Result: All tools render and save correctly without overlap corruption.

44. Undo/redo works for annotation editing session

Scenario: User draws incorrectly and reverses changes.
Precondition: Annotation session active.
Steps: Draw several items, undo, redo.
Expected Result: History stack behaves correctly.

45. Comment heatmap visualizes dense review areas

Scenario: Timeline has many comments around a difficult scene.
Precondition: Several timecode comments exist.
Steps: Open heatmap.
Expected Result: Hotter regions appear where comment density is higher; clicking a region jumps to those comments.

E. Versions, Comparison, Branching, and Dependencies
46. User uploads a new version in Draft status

Scenario: Editor uploads first cut.
Precondition: Deliverable exists.
Steps: Create/upload version.
Expected Result: Version appears with status Draft and processing status uploaded/processing/ready as applicable.

47. Failed media processing is shown correctly

Scenario: Version upload fails to process.
Precondition: Bad or corrupted media file used.
Steps: Upload media.
Expected Result: Version shows failed processing status and appropriate error messaging.

48. Producer opens version details panel

Scenario: Producer reviews version metadata and linked files.
Precondition: Existing version.
Steps: Open details panel.
Expected Result: Metadata, linked files, comments, and approval status display correctly.

49. Link external file to version

Scenario: User associates cloud-stored source files to a version.
Precondition: Existing version.
Steps: Open link files dialog and attach file reference.
Expected Result: Linked files show inside version details.

50. Side-by-side version comparison loads two versions

Scenario: Producer compares previous and current cut.
Precondition: At least two versions exist.
Steps: Open comparison view and select versions.
Expected Result: Both versions render side-by-side correctly.

51. Version status updates from Draft to In Review

Scenario: Editor submits cut for internal review.
Precondition: Draft version exists.
Steps: Update version status.
Expected Result: Status changes and related notifications/activity are created.

52. Admin can delete a version

Scenario: Wrong file was uploaded and must be removed.
Precondition: Version exists.
Steps: Delete version as Admin.
Expected Result: Version is removed; audit/event log records deletion.

53. Non-admin cannot delete a version

Scenario: Editor attempts to delete version.
Precondition: Editor logged in.
Steps: Try to delete.
Expected Result: Action is blocked.

54. Version tree shows branch structure

Scenario: Project has main, director’s cut, and client cut branches.
Precondition: Multiple branch types exist.
Steps: Open version tree visualization.
Expected Result: Branches display as interactive tree with correct relationships.

55. Parent version update cascades outdated status to downstream versions

Scenario: New edit invalidates VFX and color versions.
Precondition: Dependency graph configured.
Steps: Upload new upstream version.
Expected Result: Downstream dependent versions are marked Outdated recursively.

56. Impact preview warns before upload

Scenario: Editor is about to replace a source version.
Precondition: Dependents exist.
Steps: Start upload of updated parent version.
Expected Result: Preview lists all downstream versions that will be invalidated.

57. Smart rebuild order is topologically correct

Scenario: Several workflows depend on each other after a change.
Precondition: Multi-level dependency graph exists.
Steps: Open rebuild suggestions.
Expected Result: Suggested order follows dependency sequence logically.

58. Outdated banner appears on stale version

Scenario: User opens a downstream version that depends on changed parent.
Precondition: Version marked outdated.
Steps: Open version workspace.
Expected Result: Prominent outdated warning banner is shown.

59. Shot version with entityType='shot' is stored and displayed correctly

Scenario: VFX shot receives a new iteration.
Precondition: Shot exists.
Steps: Upload shot version.
Expected Result: Version is tied to shot entity and appears in shot detail/history.

60. Approved version becomes invalidated if modified

Scenario: Approved version is altered after approval.
Precondition: Approved version with approval binding exists.
Steps: Modify or replace version.
Expected Result: Related approval is invalidated and warning appears.

F. Episodes, Sequences, Shots
61. Admin creates an episode in a TV project

Scenario: TV series production needs Episode 3 added.
Precondition: TV project exists.
Steps: Create episode with status not-started.
Expected Result: Episode appears in project hierarchy.

62. Sequence ordering is respected

Scenario: Sequence 10 should appear after Sequence 09.
Precondition: Multiple sequences exist.
Steps: Set orderIndex values.
Expected Result: UI displays sequences in orderIndex sequence.

63. Shot code is generated and stored correctly

Scenario: User creates shot for Episode 03 Sequence 05 Shot 012.
Precondition: Episode and sequence exist.
Steps: Create shot with numbering inputs.
Expected Result: Shot code appears as EP03_SC05_SH012.

64. Shot frame range computes durationFrames correctly

Scenario: User enters frameStart=1001 and frameEnd=1100.
Precondition: Shot create/edit screen open.
Steps: Save shot.
Expected Result: durationFrames is computed correctly from frame range.

65. Multiple artists can be assigned to a single shot

Scenario: One shot needs both VFX and paint artists.
Precondition: Shot exists; users available.
Steps: Assign multiple artists.
Expected Result: All assigned artists appear in shot detail.

66. Department filtering shows only relevant shots to team member

Scenario: VFX Artist opens shot list.
Precondition: Shot departments assigned.
Steps: Log in as VFX Artist and open shots.
Expected Result: User sees only VFX department shots they are allowed to access.

67. Bulk shot import creates multiple shots

Scenario: Production coordinator imports shot list from CSV.
Precondition: Valid CSV/text file exists.
Steps: Run bulk import.
Expected Result: All valid rows create shots; errors reported for invalid rows only.

68. Shot detail panel displays version history and comments

Scenario: Artist reviews a shot’s history.
Precondition: Shot has versions/comments.
Steps: Open shot detail panel.
Expected Result: Full shot summary, comments, and version history appear.

69. Shot priority affects dashboard visibility

Scenario: Critical shot needs extra attention.
Precondition: Critical priority shot exists.
Steps: Open shot progress dashboard.
Expected Result: Critical shot is highlighted and surfaced prominently.

70. Movie project can use shots without episodes

Scenario: Feature film wants sequence/shot structure only.
Precondition: Movie project exists.
Steps: Create sequence/shot flow without episode requirement.
Expected Result: Hierarchy works with optional episode layer skipped.

G. Assets and Folder Management
71. User creates nested asset folders

Scenario: Project needs /Footage/Day01/CameraA.
Precondition: Deliverable asset area exists.
Steps: Create parent and child folders.
Expected Result: Nested structure is created and navigable.

72. Asset upload with drag-and-drop succeeds

Scenario: Editor uploads reference stills.
Precondition: Assets tab open.
Steps: Drag files into upload zone and save metadata.
Expected Result: Files upload successfully and appear in folder.

73. Asset preview works for image file

Scenario: User previews poster artwork.
Precondition: Image asset uploaded.
Steps: Open preview dialog.
Expected Result: Image renders inline.

74. Asset preview works for audio and document files

Scenario: Sound Designer previews WAV and PDF brief.
Precondition: Audio/document assets uploaded.
Steps: Open preview on both.
Expected Result: Supported previews display correctly.

75. Search by tag returns relevant assets

Scenario: User searches for all “client-approved” assets.
Precondition: Assets tagged.
Steps: Search by tag.
Expected Result: Matching assets only are returned.

76. Rename folder updates asset location display

Scenario: Folder naming convention changes.
Precondition: Existing folder with files.
Steps: Rename folder.
Expected Result: Folder name updates everywhere while asset associations remain intact.

77. Admin can delete an asset; team member cannot

Scenario: Wrong reference file uploaded.
Precondition: Asset exists.
Steps: Attempt delete as Admin, then as Editor.
Expected Result: Admin succeeds; Editor is blocked if delete permission is not allowed.

78. Color-coded tags are visible in asset listings

Scenario: User applies “Urgent” and “Approved” tags.
Precondition: Tags exist.
Steps: Tag asset and open asset list.
Expected Result: Tags display with assigned colors consistently.

H. Messaging, References, and Slash Commands
79. Project-scoped channel only shows project members

Scenario: User opens project chat room.
Precondition: Channel exists for Project A.
Steps: Log in as member of Project A and non-member.
Expected Result: Only project members can access the channel.

80. Direct message works between two team members

Scenario: Producer sends note directly to Editor.
Precondition: Both users exist in org.
Steps: Open DM, send message.
Expected Result: Message appears in direct conversation for both users.

81. @mention autocomplete finds project member

Scenario: User types “@jo”.
Precondition: Matching users exist.
Steps: Compose message and use mention.
Expected Result: Autocomplete suggests matching users and inserts mention correctly.

82. #reference autocomplete links a deliverable

Scenario: User references a specific deliverable in chat.
Precondition: Deliverable exists.
Steps: Type reference trigger and select deliverable.
Expected Result: Message renders reference card with preview.

83. Slash command /task creates task after confirmation

Scenario: Producer creates task from chat.
Precondition: Slash commands enabled.
Steps: Type /task, fill details, confirm.
Expected Result: Task is created and rich action card appears in chat.

84. Slash command preview can be canceled

Scenario: User starts command with wrong data.
Precondition: Confirmation dialog enabled.
Steps: Type command, open preview, cancel.
Expected Result: No action is executed.

85. Message editing preserves updated content

Scenario: User corrects a typo in project chat.
Precondition: Message sent by same user.
Steps: Edit message and save.
Expected Result: Updated content displays, original not shown as active text.

86. Soft delete hides message content without breaking thread

Scenario: User deletes a sent message.
Precondition: Message exists.
Steps: Delete message.
Expected Result: Message is soft-deleted; thread structure and audit event remain intact.

87. Message reaction count updates live

Scenario: Team reacts to a deadline message.
Precondition: Chat message exists.
Steps: Add emoji reactions from multiple users.
Expected Result: Counts update correctly per emoji.

I. Scheduling, Milestones, Dependencies, Availability
88. Producer creates task linked to workflow

Scenario: Producer creates “Final QC pass” for QC workflow.
Precondition: Deliverable exists.
Steps: Create task with workflow linkage.
Expected Result: Task appears in Gantt, calendar, and list views and links to workflow.

89. Team member cannot create schedule tasks

Scenario: Editor attempts to create a task.
Precondition: Editor logged in.
Steps: Open create task dialog.
Expected Result: Create action unavailable or blocked.

90. Task dependency blocks downstream scheduling logic

Scenario: Color grading cannot start before edit approval.
Precondition: Two tasks with dependency relation.
Steps: Link dependency and inspect schedule.
Expected Result: Dependency is stored and visible; schedule logic reflects relationship.

91. User availability affects schedule planning

Scenario: Artist marks vacation next week.
Precondition: User availability feature enabled.
Steps: Set unavailability window.
Expected Result: Availability is saved and visible in scheduling context.

92. Non-admin submits a schedule change request

Scenario: Editor requests deadline extension due to blockers.
Precondition: Existing task assigned to editor.
Steps: Submit change request.
Expected Result: Request is created for review by Admin/Producer.

93. Overdue task triggers alert

Scenario: Task due date passes without completion.
Precondition: Task exists with past due date.
Steps: Load schedule/dashboard.
Expected Result: Task is flagged overdue and notification/toast appears.

94. Completing linked schedule task offers workflow advancement

Scenario: User marks task complete.
Precondition: Task linked to workflow transition.
Steps: Complete task.
Expected Result: Workflow advance dialog appears with valid next-state option.

95. Schedule export downloads current schedule data

Scenario: Producer exports task list for offline reporting.
Precondition: Schedule contains tasks.
Steps: Use schedule export.
Expected Result: Export file includes visible/selected schedule data.

J. Approvals, Locking, Client Review, Delivery, Notifications, Audit
96. Multi-level approval chain enforces sequence

Scenario: Version requires reviewer 1 before reviewer 2.
Precondition: Approval chain configured.
Steps: Reviewer 2 tries to approve before Reviewer 1.
Expected Result: Chain blocks out-of-order progression and shows current active level correctly.

97. Picture lock is triggered when Editing reaches terminal state

Scenario: Final picture lock occurs after editorial approval.
Precondition: Editing workflow reaches terminal approved/locked state.
Steps: Advance editing to terminal state.
Expected Result: Picture lock dialog appears; editorial workflow becomes locked and downstream departments are warned.

98. Admin override can unlock locked workflow

Scenario: Locked workflow needs emergency correction.
Precondition: Workflow is locked.
Steps: Admin uses force unlock.
Expected Result: Workflow unlocks successfully; event/audit entry is recorded.

99. Client share link with password, expiry, and domain restriction works correctly

Scenario: Studio shares review link with external client team.
Precondition: Share link configured with allowed email domains, password, and expiration.
Steps: Open with valid email/domain and password; open with invalid domain; open after expiry.
Expected Result: Valid user gains access, invalid domain blocked, expired link denied.

100. Delivery QC validation and audit trail capture final package workflow

Scenario: Producer assembles a Netflix delivery package and runs QC.
Precondition: Delivery package exists with required assets.
Steps: Add assets, run validation, generate manifest, mark delivered, then open audit log.
Expected Result: QC checks return pass/fail/warning details, manifest is generated, delivery status updates correctly, and full audit/event trail shows all actions in sequence.
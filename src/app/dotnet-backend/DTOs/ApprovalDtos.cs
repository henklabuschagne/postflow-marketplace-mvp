using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateApprovalRequestDto
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string RequestType { get; set; } = string.Empty;
        // EXG-002 fix: ProjectId included in body for flat endpoint routes
        public Guid? ProjectId { get; set; }
        public Guid? ShotId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? VersionId { get; set; }
        public Guid? QCSessionId { get; set; }
        public bool RequiresQCPass { get; set; } = false;
        public string Priority { get; set; } = "normal";
        public List<ApprovalStageDto> Stages { get; set; } = new();

        // Source tracking — where the approval was initiated from
        public string? SourceType { get; set; }             // 'workspace' | 'chat' | 'ai' | 'manual'
        public Dictionary<string, string>? SourceMetadata { get; set; } // chatId, messageId, etc.

        // Version binding — checksum at submission time
        public string? VersionChecksum { get; set; }
    }

    public class ApprovalStageDto
    {
        public string StageName { get; set; } = string.Empty;
        public int StageNumber { get; set; }
        public string ApprovalType { get; set; } = "all";
        public List<ApproverDto> Approvers { get; set; } = new();
    }

    public class ApproverDto
    {
        public Guid UserId { get; set; }
        public string Role { get; set; } = "approver";
        public bool CanDelegate { get; set; } = false;
    }

    public class ApprovalRequestDto
    {
        // ─── Frontend Mapping Notes ─────────────────────────────────
        // The frontend StoreApproval type uses a completely different shape:
        //   Title/Description       → deliverableName + workflow (derived)
        //   RequestedBy (Guid)      → submittedBy (display name)
        //   Stages[]                → approvalChain[] (ApprovalLevel[])
        //   Status (string)         → status (ApprovalStatus union)
        //   Priority (string)       → priority (ApprovalPriority union)
        //   CreatedAt               → submittedDate (Date object)
        // Use /lib/api/adapters.ts → adaptApproval() when migrating to real API.
        // ─────────────────────────────────────────────────────────────

        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string RequestType { get; set; } = string.Empty;
        public Guid? ShotId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? VersionId { get; set; }
        public Guid? QCSessionId { get; set; }
        public bool RequiresQCPass { get; set; }
        public string QCStatus { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Priority { get; set; } = string.Empty;
        public int TotalStages { get; set; }
        public int CurrentStage { get; set; }
        public Guid RequestedBy { get; set; }
        public DateTime? RejectedAt { get; set; }
        public DateTime? ApprovedAt { get; set; }
        public DateTime CreatedAt { get; set; }

        // Source tracking
        public string? SourceType { get; set; }
        public Dictionary<string, string>? SourceMetadata { get; set; }

        // Version binding
        public string? VersionChecksum { get; set; }
        public bool? ChecksumValid { get; set; }

        // Deliverable-scoped context (populated for deliverable-scoped queries)
        public Guid? DeliverableId { get; set; }
        
        public UserDto? RequestedByUser { get; set; }
        public List<ApprovalStageDetailDto>? Stages { get; set; }
    }

    public class ApprovalStageDetailDto
    {
        public Guid Id { get; set; }
        public string StageName { get; set; } = string.Empty;
        public int StageNumber { get; set; }
        public string ApprovalType { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? CompletedAt { get; set; }
        public List<ApprovalApproverDetailDto>? Approvers { get; set; }
    }

    public class ApprovalApproverDetailDto
    {
        public Guid Id { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public string Decision { get; set; } = string.Empty;
        public DateTime? DecisionDate { get; set; }
        public string? Notes { get; set; }
        public bool CanDelegate { get; set; }
        public Guid? DelegatedTo { get; set; }
        public UserDto? User { get; set; }
        public UserDto? DelegatedToUser { get; set; }
    }

    public class SubmitApprovalDecisionDto
    {
        public string Decision { get; set; } = string.Empty; // 'approved', 'rejected'
        public string? Notes { get; set; }
    }

    public class DelegateApprovalDto
    {
        public Guid DelegateToUserId { get; set; }
        public string? Notes { get; set; }
        public Guid? FromApproverId { get; set; }  // Optional: specific approver to delegate from
    }

    public class CancelApprovalDto
    {
        public string? Reason { get; set; }
    }

    public class ApprovalStatsDto
    {
        public int TotalRequests { get; set; }
        public Dictionary<string, int>? ByStatus { get; set; }
        public int PendingApprovals { get; set; }
        public int OverdueRequests { get; set; }
        public Dictionary<string, int>? ByPriority { get; set; }
        public Dictionary<string, int>? BySource { get; set; }
    }

    // ─── Workflow Lock DTOs ─────────────────────────────────────────

    public class CreateWorkflowLockDto
    {
        public string WorkflowType { get; set; } = string.Empty;
        public string Reason { get; set; } = "manual";  // 'picture-lock' | 'manual' | 'approval'
    }

    public class WorkflowLockDto
    {
        public Guid Id { get; set; }
        public Guid DeliverableId { get; set; }
        public string WorkflowType { get; set; } = string.Empty;
        public Guid LockedBy { get; set; }
        public DateTime LockedAt { get; set; }
        public string Reason { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public UserDto? LockedByUser { get; set; }
    }

    // ─── Version Lock DTOs ──────────────────────────────────────────

    public class CreateVersionLockDto
    {
        public string? Reason { get; set; }
    }

    public class VersionLockDto
    {
        public Guid VersionId { get; set; }
        public bool IsLocked { get; set; }
        public Guid? LockedBy { get; set; }
        public DateTime? LockedAt { get; set; }
        public UserDto? LockedByUser { get; set; }
    }

    // ─── EXG-002 fix: DTOs for new flat approval endpoints ──────────

    public class UpdateNotesDto
    {
        public string? Notes { get; set; }
    }

    public class ChainDecisionDto
    {
        public string ReviewerName { get; set; } = string.Empty;
        public string Decision { get; set; } = string.Empty; // 'approved', 'rejected', 'changes-requested'
        public string? Comment { get; set; }
        public Guid? UserId { get; set; }
    }
}
using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateReviewSessionDto
    {
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string WorkflowType { get; set; } = string.Empty; // 'video', 'audio', 'subtitle'
        public DateTime? DueDate { get; set; }
        public string ApprovalType { get; set; } = "all"; // 'all', 'any', 'majority', 'sequential'
        public List<Guid> FileIds { get; set; } = new();
        public List<ReviewerDto> Reviewers { get; set; } = new();
    }

    public class ReviewerDto
    {
        public Guid UserId { get; set; }
        public string Role { get; set; } = "reviewer";
        public int StageNumber { get; set; } = 1;
    }

    public class UpdateReviewSessionDto
    {
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string? Status { get; set; }
        public DateTime? DueDate { get; set; }
    }

    public class ReviewSessionDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public string WorkflowType { get; set; } = string.Empty;
        public string ApprovalType { get; set; } = string.Empty;
        public string Status { get; set; } = string.Empty;
        public DateTime? DueDate { get; set; }
        public int TotalStages { get; set; }
        public int CurrentStage { get; set; }
        public Guid CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        
        public UserDto? CreatedByUser { get; set; }
        public List<ReviewItemDto>? Items { get; set; }
        public List<ReviewApproverDto>? Approvers { get; set; }
    }

    public class ReviewItemDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public Guid? FileId { get; set; }
        public Guid? VersionId { get; set; }
        public int SequenceOrder { get; set; }
        public ProjectFileDto? File { get; set; }
        public List<ReviewFeedbackDto>? Feedback { get; set; }
    }

    public class ReviewApproverDto
    {
        public Guid Id { get; set; }
        public Guid SessionId { get; set; }
        public Guid UserId { get; set; }
        public string Role { get; set; } = string.Empty;
        public int StageNumber { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? DecisionDate { get; set; }
        public string? Notes { get; set; }
        public DateTime? NotifiedAt { get; set; }
        public UserDto? User { get; set; }
    }

    public class SubmitReviewDecisionDto
    {
        public string Decision { get; set; } = string.Empty; // 'approved', 'changes_requested', 'rejected'
        public string? Notes { get; set; }
    }

    public class ReviewFeedbackDto
    {
        public Guid Id { get; set; }
        public Guid ReviewItemId { get; set; }
        public Guid UserId { get; set; }
        public string FeedbackType { get; set; } = string.Empty;
        public string Severity { get; set; } = string.Empty;
        public string? Timecode { get; set; }  // DB-014 nullable fix: review_feedback.timecode is NULL
        public string Description { get; set; } = string.Empty;
        public string? SuggestedAction { get; set; }
        public bool IsResolved { get; set; }
        public Guid? ResolvedBy { get; set; }
        public DateTime? ResolvedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public UserDto? User { get; set; }
    }

    public class CreateReviewFeedbackDto
    {
        public string FeedbackType { get; set; } = string.Empty;
        public string Severity { get; set; } = string.Empty;
        public string? Timecode { get; set; }  // DB-014 nullable fix: review_feedback.timecode is NULL
        public string Description { get; set; } = string.Empty;
        public string? SuggestedAction { get; set; }
    }

    public class ReviewStatsDto
    {
        public int TotalSessions { get; set; }
        public Dictionary<string, int>? ByStatus { get; set; }
        public Dictionary<string, int>? ByWorkflowType { get; set; }
        public int PendingApprovals { get; set; }
        public int OverdueSessions { get; set; }
    }
}
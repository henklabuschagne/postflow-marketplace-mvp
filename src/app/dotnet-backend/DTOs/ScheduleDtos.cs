using System;
using System.Collections.Generic;
using System.Runtime.Serialization;
using System.Text.Json.Serialization;

namespace PostFlow.API.DTOs
{
    // NOTE: TaskStatus/TaskPriority/DependencyType use [EnumMember] attributes
    // to enforce snake_case serialization matching frontend string unions.
    // The global Newtonsoft StringEnumConverter in Program.cs respects these values.

    [JsonConverter(typeof(JsonStringEnumConverter))]
    [Newtonsoft.Json.JsonConverter(typeof(Newtonsoft.Json.Converters.StringEnumConverter))]
    public enum TaskStatus
    {
        [EnumMember(Value = "not_started")]
        NotStarted,
        [EnumMember(Value = "in_progress")]
        InProgress,
        [EnumMember(Value = "blocked")]
        Blocked,
        [EnumMember(Value = "review")]
        Review,
        [EnumMember(Value = "completed")]
        Completed,
        [EnumMember(Value = "cancelled")]
        Cancelled
    }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    [Newtonsoft.Json.JsonConverter(typeof(Newtonsoft.Json.Converters.StringEnumConverter))]
    public enum TaskPriority
    {
        [EnumMember(Value = "low")]
        Low,
        [EnumMember(Value = "medium")]
        Medium,
        [EnumMember(Value = "high")]
        High,
        [EnumMember(Value = "critical")]
        Critical
    }

    [JsonConverter(typeof(JsonStringEnumConverter))]
    [Newtonsoft.Json.JsonConverter(typeof(Newtonsoft.Json.Converters.StringEnumConverter))]
    public enum DependencyType
    {
        [EnumMember(Value = "finish_to_start")]
        FinishToStart,
        [EnumMember(Value = "start_to_start")]
        StartToStart,
        [EnumMember(Value = "finish_to_finish")]
        FinishToFinish,
        [EnumMember(Value = "start_to_finish")]
        StartToFinish
    }

    // Schedule Task DTOs
    public class ScheduleTaskDto
    {
        public string Id { get; set; }
        public string ProjectId { get; set; }
        public string DeliverableId { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public TaskStatus Status { get; set; }
        public TaskPriority Priority { get; set; }
        public string WorkflowType { get; set; }
        public string WorkflowColor { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public int Duration { get; set; }
        public int Progress { get; set; }
        public List<string> AssignedTo { get; set; }
        public string AssignedTeam { get; set; }
        public List<TaskDependencyDto> Dependencies { get; set; }
        public List<string> BlockedBy { get; set; }
        public bool RequiresApproval { get; set; }
        public string ApprovalId { get; set; }
        public string CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public string Notes { get; set; }
        public List<TaskAttachmentDto> Attachments { get; set; }

        // Phase 5: Source tracking
        public string SourceType { get; set; }            // 'manual' | 'chat' | 'approval' | 'review' | 'ai' | 'qc' | 'workflow'
        public Dictionary<string, string> SourceMetadata { get; set; }  // { chatId, messageId, etc. }

        // Polymorphic entity attachment
        public string EntityType { get; set; }             // 'deliverable' | 'shot' | 'sequence' | 'asset' | 'version'
        public string EntityId { get; set; }
        public string Department { get; set; }
    }

    public class TaskDependencyDto
    {
        public string TaskId { get; set; }
        public DependencyType Type { get; set; }
        public int? Lag { get; set; }
    }

    public class TaskAttachmentDto
    {
        public string Id { get; set; }
        public string Name { get; set; }
        public string Url { get; set; }
        public string Type { get; set; }
        public string AddedBy { get; set; }
        public DateTime AddedAt { get; set; }
    }

    // Schedule Milestone DTOs
    public class ScheduleMilestoneDto
    {
        public string Id { get; set; }
        public string ProjectId { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime Date { get; set; }
        public bool Completed { get; set; }
        public DateTime? CompletedAt { get; set; }
        public List<string> TaskIds { get; set; }
        public string WorkflowType { get; set; }
        public string CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    // Request DTOs
    public class CreateTaskRequest
    {
        public string ProjectId { get; set; }
        public string DeliverableId { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public TaskPriority Priority { get; set; }
        public string WorkflowType { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
        public List<string> AssignedTo { get; set; }
        public string AssignedTeam { get; set; }
        public List<TaskDependencyDto> Dependencies { get; set; }
        public bool RequiresApproval { get; set; }
        public string Notes { get; set; }

        // Phase 5: Source tracking
        public string SourceType { get; set; }
        public Dictionary<string, string> SourceMetadata { get; set; }

        // Polymorphic entity attachment
        public string EntityType { get; set; }
        public string EntityId { get; set; }
        public string Department { get; set; }
    }

    public class UpdateTaskRequest
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public TaskStatus? Status { get; set; }
        public TaskPriority? Priority { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public int? Progress { get; set; }
        public List<string> AssignedTo { get; set; }
        public string AssignedTeam { get; set; }
        public List<TaskDependencyDto> Dependencies { get; set; }
        public bool? RequiresApproval { get; set; }
        public string ApprovalId { get; set; }
        public string Notes { get; set; }

        // Polymorphic entity attachment
        public string EntityType { get; set; }
        public string EntityId { get; set; }
        public string Department { get; set; }
    }

    public class CreateMilestoneRequest
    {
        public string ProjectId { get; set; }
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime Date { get; set; }
        public string WorkflowType { get; set; }
        public List<string> TaskIds { get; set; }
    }

    public class UpdateMilestoneRequest
    {
        public string Name { get; set; }
        public string Description { get; set; }
        public DateTime? Date { get; set; }
        public bool? Completed { get; set; }
        public List<string> TaskIds { get; set; }
    }

    // Schedule Summary DTOs
    public class ScheduleSummaryDto
    {
        public string ProjectId { get; set; }
        public int TotalTasks { get; set; }
        public int CompletedTasks { get; set; }
        public int InProgressTasks { get; set; }
        public int BlockedTasks { get; set; }
        public int OverdueTasks { get; set; }
        public List<ScheduleTaskDto> UpcomingDeadlines { get; set; }
        public List<string> CriticalPath { get; set; }
        public DateTime EstimatedCompletionDate { get; set; }
        public List<ScheduleMilestoneDto> Milestones { get; set; }
        public string Health { get; set; } // "on-track", "at-risk", "delayed"
    }

    // Schedule Conflict DTOs
    public class ScheduleConflictDto
    {
        public string Id { get; set; }
        public string Type { get; set; }
        public string Severity { get; set; }
        public string Description { get; set; }
        public List<string> AffectedTasks { get; set; }
        public string Suggestion { get; set; }
    }

    // Filter and Query DTOs
    public class GetTasksQuery
    {
        public string ProjectId { get; set; }
        public string DeliverableId { get; set; }
        public string WorkflowType { get; set; }
        public TaskStatus? Status { get; set; }
        public TaskPriority? Priority { get; set; }
        public string AssignedTo { get; set; }
        public DateTime? StartDateFrom { get; set; }
        public DateTime? StartDateTo { get; set; }
        public DateTime? EndDateFrom { get; set; }
        public DateTime? EndDateTo { get; set; }
        public bool? RequiresApproval { get; set; }
        public string SourceType { get; set; }
        public string EntityType { get; set; }
    }
}
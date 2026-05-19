using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class WorkflowTemplateDto
    {
        public Guid Id { get; set; }
        public Guid? ProjectId { get; set; }
        public string Name { get; set; }
        public string Category { get; set; }
        public string Description { get; set; }
        public bool IsDefault { get; set; }
        public List<WorkflowStageDto> Stages { get; set; }
        public object AutomationRules { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateWorkflowTemplateDto
    {
        public string Name { get; set; }
        public string Category { get; set; }
        public string Description { get; set; }
        public bool IsDefault { get; set; }
        public List<WorkflowStageDto> Stages { get; set; }
        public object AutomationRules { get; set; }
    }

    public class WorkflowStageDto
    {
        public string StageName { get; set; }
        public int StageOrder { get; set; }
        public string Department { get; set; }
        public int EstimatedDays { get; set; }
        public List<string> RequiredActions { get; set; }
    }

    public class WorkflowInstanceDto
    {
        public Guid Id { get; set; }
        public Guid ProjectId { get; set; }
        public Guid TemplateId { get; set; }
        public Guid? ShotId { get; set; }
        public string Status { get; set; }
        public int CurrentStageIndex { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public WorkflowTemplateDto Template { get; set; }
        public List<WorkflowStageProgressDto> StageProgress { get; set; }
    }

    public class CreateWorkflowInstanceDto
    {
        public Guid TemplateId { get; set; }
        public Guid? ShotId { get; set; }
    }

    public class WorkflowStageProgressDto
    {
        public Guid Id { get; set; }
        public Guid InstanceId { get; set; }
        public int StageIndex { get; set; }
        public string StageName { get; set; }
        public string Status { get; set; }
        public Guid? AssignedTo { get; set; }
        public DateTime? StartedAt { get; set; }
        public DateTime? CompletedAt { get; set; }
        public UserDto AssignedUser { get; set; }
    }

    public class UpdateStageProgressDto
    {
        public string Status { get; set; }
        public Guid? AssignedTo { get; set; }
    }
}

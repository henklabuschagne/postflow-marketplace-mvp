using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class WorkflowStatusDto
    {
        public string DeliverableId { get; set; } = string.Empty;
        public string WorkflowKey { get; set; } = string.Empty;
        public string Status { get; set; } = "not_started";
        public string? StatusLabel { get; set; }
        public string? StatusColor { get; set; }
        public string? StatusDotColor { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class TransitionWorkflowStatusDto
    {
        public string NewStatus { get; set; } = string.Empty;
    }

    public class ValidTransitionDto
    {
        public string Status { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public string Color { get; set; } = string.Empty;
    }
}

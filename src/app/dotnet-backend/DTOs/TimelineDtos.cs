using System;

namespace PostFlow.API.DTOs
{
    public class ConformTimelineDto
    {
        public Guid ProjectId { get; set; }
        public string TimelineType { get; set; } = string.Empty;
        public string FrameRate { get; set; } = "24";
        public string Resolution { get; set; } = "1920x1080";
    }

    public class ExportTimelineDto
    {
        public Guid ProjectId { get; set; }
        public string Format { get; set; } = string.Empty; // xml, edl, aaf, etc.
        public string TimelineType { get; set; } = string.Empty;
        public bool IncludeMedia { get; set; } = false;
    }
}

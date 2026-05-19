using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class CreateSubtitleTrackDto
    {
        public string Language { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public bool IsDefault { get; set; } = false;
        public List<SubtitleCueDto> Cues { get; set; } = new();
    }

    public class SubtitleTrackDto
    {
        public Guid Id { get; set; }
        public Guid FileId { get; set; }
        public string Language { get; set; } = string.Empty;
        public string Label { get; set; } = string.Empty;
        public bool IsDefault { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<SubtitleCueDto>? Cues { get; set; }
    }

    public class SubtitleCueDto
    {
        public Guid Id { get; set; }
        public Guid TrackId { get; set; }
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public string? SpeakerName { get; set; }
        public decimal? PositionX { get; set; }
        public decimal? PositionY { get; set; }
        public object? Styling { get; set; }
        public int? SequenceOrder { get; set; }
    }

    public class CreateSubtitleCueDto
    {
        public string StartTime { get; set; } = string.Empty;
        public string EndTime { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public string? SpeakerName { get; set; }
    }

    public class UpdateSubtitleCueDto
    {
        public string? StartTime { get; set; }
        public string? EndTime { get; set; }
        public string? Text { get; set; }
        public string? SpeakerName { get; set; }
        public decimal? PositionX { get; set; }
        public decimal? PositionY { get; set; }
    }

    public class AITranscriptionRequestDto
    {
        public Guid FileId { get; set; }
        public string Language { get; set; } = string.Empty;
        public string Model { get; set; } = "whisper-1";
    }

    public class ExportSubtitlesDto
    {
        public string Format { get; set; } = string.Empty; // 'srt', 'vtt', 'ass'
    }
}

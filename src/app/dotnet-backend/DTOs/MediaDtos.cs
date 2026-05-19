using System;

namespace PostFlow.API.DTOs
{
    public class AnalyzeMediaDto
    {
        public string FilePath { get; set; } = string.Empty;
    }

    public class GenerateThumbnailDto
    {
        public string FilePath { get; set; } = string.Empty;
        public int Width { get; set; } = 320;
        public int Height { get; set; } = 180;
    }

    public class GenerateProxyDto
    {
        public string FilePath { get; set; } = string.Empty;
        public string Quality { get; set; } = "medium";
    }
}

namespace PostFlow.API.Models.DTOs
{
    /// <summary>
    /// DTO for initiating Google Drive OAuth flow
    /// </summary>
    public class GoogleDriveAuthRequestDto
    {
        public int UserId { get; set; }
    }

    /// <summary>
    /// DTO for Google Drive OAuth callback
    /// </summary>
    public class GoogleDriveAuthCallbackDto
    {
        public string Code { get; set; }
        public string State { get; set; }
        public string Error { get; set; }
    }

    /// <summary>
    /// DTO for Google Drive OAuth response
    /// </summary>
    public class GoogleDriveAuthResponseDto
    {
        public int ConnectionId { get; set; }
        public string ProviderName { get; set; }
        public bool IsConnected { get; set; }
        public DateTime? ExpiresAt { get; set; }
        public string Message { get; set; }
    }

    /// <summary>
    /// DTO for linking a Google Drive file
    /// </summary>
    public class LinkGoogleDriveFileDto
    {
        public int ProjectId { get; set; }
        public int VersionId { get; set; }
        public string GoogleDriveFileId { get; set; }
        public int UserId { get; set; }
    }

    /// <summary>
    /// DTO for Google Drive file information
    /// </summary>
    public class GoogleDriveFileDto
    {
        public int FileId { get; set; }
        public string ExternalFileId { get; set; }
        public string FileName { get; set; }
        public string FileType { get; set; }
        public string MimeType { get; set; }
        public long? FileSize { get; set; }
        public int? Duration { get; set; }
        public string ThumbnailUrl { get; set; }
        public string WebViewLink { get; set; }
        public string StreamingUrl { get; set; }
        public DateTime CreatedDate { get; set; }
    }

    /// <summary>
    /// DTO for version files list
    /// </summary>
    public class VersionFilesDto
    {
        public int VersionId { get; set; }
        public List<GoogleDriveFileDto> Files { get; set; }
    }
}

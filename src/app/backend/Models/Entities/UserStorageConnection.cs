using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace PostFlow.API.Models.Entities
{
    [Table("UserStorageConnections")]
    public class UserStorageConnection
    {
        [Key]
        public int ConnectionId { get; set; }

        [Required]
        public int UserId { get; set; }

        [Required]
        public int ProviderId { get; set; }

        [Required]
        public string AccessToken { get; set; }

        public string RefreshToken { get; set; }

        public DateTime? TokenExpiresAt { get; set; }

        [MaxLength(500)]
        public string Scope { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        public DateTime? LastRefreshedDate { get; set; }

        public DateTime ModifiedDate { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("ProviderId")]
        public virtual StorageProvider StorageProvider { get; set; }

        public virtual ICollection<ProjectFile> ProjectFiles { get; set; }
    }

    [Table("StorageProviders")]
    public class StorageProvider
    {
        [Key]
        public int ProviderId { get; set; }

        [Required]
        [MaxLength(50)]
        public string ProviderName { get; set; }

        [Required]
        [MaxLength(100)]
        public string DisplayName { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        public DateTime ModifiedDate { get; set; } = DateTime.UtcNow;

        // Navigation properties
        public virtual ICollection<UserStorageConnection> UserStorageConnections { get; set; }
    }

    [Table("ProjectFiles")]
    public class ProjectFile
    {
        [Key]
        public int FileId { get; set; }

        [Required]
        public int ProjectId { get; set; }

        [Required]
        public int VersionId { get; set; }

        [Required]
        public int ConnectionId { get; set; }

        [Required]
        [MaxLength(500)]
        public string ExternalFileId { get; set; }

        [Required]
        [MaxLength(500)]
        public string FileName { get; set; }

        [Required]
        [MaxLength(100)]
        public string FileType { get; set; }

        public long? FileSize { get; set; }

        public int? Duration { get; set; }

        public string ThumbnailUrl { get; set; }

        public string ExternalUrl { get; set; }

        public string WebViewLink { get; set; }

        [MaxLength(100)]
        public string MimeType { get; set; }

        public bool IsActive { get; set; } = true;

        [Required]
        public int UploadedBy { get; set; }

        public DateTime CreatedDate { get; set; } = DateTime.UtcNow;

        public DateTime ModifiedDate { get; set; } = DateTime.UtcNow;

        public DateTime? LastAccessedDate { get; set; }

        // Navigation properties
        [ForeignKey("ConnectionId")]
        public virtual UserStorageConnection UserStorageConnection { get; set; }
    }
}

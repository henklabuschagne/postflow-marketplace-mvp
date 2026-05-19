using Microsoft.Data.SqlClient;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public interface IActivityLoggingService
    {
        Task LogActivityAsync(
            SqlConnection conn,
            Guid projectId,
            Guid userId,
            string entityType,
            Guid entityId,
            string action,
            string? description = null,
            string? metadata = null);

        Task LogActivityAsync(
            string connectionString,
            Guid projectId,
            Guid userId,
            string entityType,
            Guid entityId,
            string action,
            string? description = null,
            string? metadata = null);
    }

    public class ActivityLoggingService : IActivityLoggingService
    {
        private readonly ILogger<ActivityLoggingService> _logger;

        public ActivityLoggingService(ILogger<ActivityLoggingService> logger)
        {
            _logger = logger;
        }

        /// <summary>
        /// Log activity using an existing SqlConnection (for transactions)
        /// </summary>
        public async Task LogActivityAsync(
            SqlConnection conn,
            Guid projectId,
            Guid userId,
            string entityType,
            Guid entityId,
            string action,
            string? description = null,
            string? metadata = null)
        {
            try
            {
                // Check if activities table exists first
                var checkTableQuery = @"
                    SELECT COUNT(*) 
                    FROM INFORMATION_SCHEMA.TABLES 
                    WHERE TABLE_NAME = 'activities'";
                
                await using var checkCmd = new SqlCommand(checkTableQuery, conn);
                var tableExists = (int)await checkCmd.ExecuteScalarAsync() > 0;
                
                if (!tableExists)
                {
                    _logger.LogWarning("Activities table does not exist. Activity not logged.");
                    return;
                }

                var query = @"
                    INSERT INTO activities (
                        id, project_id, user_id, entity_type, entity_id,
                        action, description, metadata, created_at
                    ) VALUES (
                        @id, @projectId, @userId, @entityType, @entityId,
                        @action, @description, @metadata, GETUTCDATE()
                    )";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("entityType", entityType);
                cmd.Parameters.AddWithValue("entityId", entityId);
                cmd.Parameters.AddWithValue("action", action);
                cmd.Parameters.AddWithValue("description", description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("metadata", metadata ?? (object)DBNull.Value);

                await cmd.ExecuteNonQueryAsync();

                _logger.LogDebug("Activity logged: {EntityType}.{Action} by user {UserId}", entityType, action, userId);
            }
            catch (Exception ex)
            {
                // Don't fail the main operation if activity logging fails
                _logger.LogError(ex, "Failed to log activity: {EntityType}.{Action}", entityType, action);
            }
        }

        /// <summary>
        /// Log activity with a new SqlConnection (standalone logging)
        /// </summary>
        public async Task LogActivityAsync(
            string connectionString,
            Guid projectId,
            Guid userId,
            string entityType,
            Guid entityId,
            string action,
            string? description = null,
            string? metadata = null)
        {
            try
            {
                await using var conn = new SqlConnection(connectionString);
                await conn.OpenAsync();
                await LogActivityAsync(conn, projectId, userId, entityType, entityId, action, description, metadata);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to log activity with standalone connection");
            }
        }
    }

    /// <summary>
    /// Helper class for common activity descriptions
    /// </summary>
    public static class ActivityDescriptions
    {
        // Project activities
        public static string ProjectCreated(string title) => $"Created project '{title}'";
        public static string ProjectUpdated(string title) => $"Updated project '{title}'";
        public static string ProjectArchived(string title) => $"Archived project '{title}'";
        public static string ProjectDeleted(string title) => $"Deleted project '{title}'";

        // Shot activities
        public static string ShotCreated(string shotName) => $"Created shot '{shotName}'";
        public static string ShotUpdated(string shotName) => $"Updated shot '{shotName}'";
        public static string ShotDeleted(string shotName) => $"Deleted shot '{shotName}'";
        public static string ShotStatusChanged(string shotName, string status) => $"Changed shot '{shotName}' status to {status}";
        public static string ShotBulkCreated(int count) => $"Created {count} shots";

        // Review activities
        public static string ReviewCreated(string title) => $"Started review: {title}";
        public static string ReviewCompleted(string title) => $"Completed review: {title}";
        public static string ReviewApproved(string title) => $"Approved review: {title}";
        public static string ReviewRejected(string title) => $"Requested changes for: {title}";

        // Comment activities
        public static string CommentAdded(string? timecode = null) => 
            timecode != null ? $"Added comment at {timecode}" : "Added comment";
        public static string CommentResolved() => "Resolved comment";

        // Version activities
        public static string VersionUploaded(string versionNumber) => $"Uploaded version {versionNumber}";
        public static string VersionApproved(string versionNumber) => $"Approved version {versionNumber}";
        public static string VersionRejected(string versionNumber) => $"Rejected version {versionNumber}";

        // Approval activities
        public static string ApprovalApproved(string entityName) => $"Approved {entityName}";
        public static string ApprovalRejected(string entityName) => $"Rejected {entityName}";

        // Team activities
        public static string MemberInvited(string email) => $"Invited {email} to project";
        public static string MemberJoined(string name) => $"{name} joined the project";
        public static string MemberRemoved(string name) => $"Removed {name} from project";
        public static string MemberRoleChanged(string name, string role) => $"Changed {name}'s role to {role}";

        // QC activities
        public static string QCIssueCreated(string severity) => $"Created {severity} QC issue";
        public static string QCIssueResolved() => "Resolved QC issue";
        public static string QCCheckCompleted(string checkType) => $"Completed {checkType} QC check";

        // Delivery activities
        public static string DeliveryCreated(string title) => $"Created delivery: {title}";
        public static string DeliveryCompleted(string title) => $"Completed delivery: {title}";
        public static string DeliveryExported(string format) => $"Exported delivery in {format}";
    }

    /// <summary>
    /// Constants for entity types
    /// </summary>
    public static class EntityTypes
    {
        public const string Project = "project";
        public const string Shot = "shot";
        public const string Sequence = "sequence";
        public const string Review = "review";
        public const string ReviewSession = "review_session";
        public const string Comment = "comment";
        public const string Version = "version";
        public const string Approval = "approval";
        public const string QCIssue = "qc_issue";
        public const string Delivery = "delivery";
        public const string Team = "team";
        public const string Member = "member";
        public const string File = "file";
        public const string Subtitle = "subtitle";
    }

    /// <summary>
    /// Constants for action types
    /// </summary>
    public static class ActionTypes
    {
        public const string Created = "created";
        public const string Updated = "updated";
        public const string Deleted = "deleted";
        public const string Approved = "approved";
        public const string Rejected = "rejected";
        public const string Commented = "commented";
        public const string Resolved = "resolved";
        public const string Uploaded = "uploaded";
        public const string Exported = "exported";
        public const string Invited = "invited";
        public const string Joined = "joined";
        public const string Removed = "removed";
        public const string StatusChanged = "status_changed";
        public const string RoleChanged = "role_changed";
        public const string Viewed = "viewed";
        public const string Downloaded = "downloaded";
    }
}
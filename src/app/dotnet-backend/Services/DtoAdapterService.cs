using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    /// <summary>
    /// Resolves Guid-based foreign keys to display-friendly string names
    /// for DTO fields that the frontend expects as strings.
    ///
    /// Key conversions:
    ///   - CommentDto.UserId (Guid) → StoreComment.author (string name)
    ///   - FileVersionDto.CreatedBy (Guid) → UnifiedVersion.createdBy (string name)
    ///   - ProjectFileDto.UploadedBy (Guid) → display name
    ///   - ApprovalRequestDto.RequestedBy (Guid) → display name
    ///   - ShotDto.CreatedBy (Guid) → display name
    ///   - ReviewSessionDto.CreatedBy (Guid) → display name
    /// </summary>
    public interface IDtoAdapterService
    {
        Task<string> ResolveUserName(SqlConnection conn, Guid userId);
        Task<Dictionary<Guid, string>> ResolveUserNames(SqlConnection conn, IEnumerable<Guid> userIds);
        CommentDto AdaptCommentForFrontend(CommentDto dto, string authorName);
        FileVersionDto AdaptFileVersionForFrontend(FileVersionDto dto, string createdByName);
        ProjectFileDto AdaptProjectFileForFrontend(ProjectFileDto dto, string uploadedByName);
    }

    public class DtoAdapterService : IDtoAdapterService
    {
        /// <summary>
        /// Resolves a single user ID to their full_name.
        /// Returns "Unknown User" if not found.
        /// </summary>
        public async Task<string> ResolveUserName(SqlConnection conn, Guid userId)
        {
            if (userId == Guid.Empty) return "Unknown User";

            var query = "SELECT full_name FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            return result?.ToString() ?? "Unknown User";
        }

        /// <summary>
        /// Batch-resolves multiple user IDs to names in a single query.
        /// </summary>
        public async Task<Dictionary<Guid, string>> ResolveUserNames(SqlConnection conn, IEnumerable<Guid> userIds)
        {
            var result = new Dictionary<Guid, string>();
            var idList = new List<Guid>(userIds);

            if (idList.Count == 0) return result;

            // Build parameterized IN clause
            var parameters = new List<string>();
            var cmd = new SqlCommand();
            for (int i = 0; i < idList.Count; i++)
            {
                var paramName = $"@id{i}";
                parameters.Add(paramName);
                cmd.Parameters.AddWithValue(paramName, idList[i]);
            }

            cmd.CommandText = $"SELECT id, full_name FROM users WHERE id IN ({string.Join(",", parameters)})";
            cmd.Connection = conn;

            await using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                var id = reader.GetGuid(0);
                var name = reader.GetString(1);
                result[id] = name;
            }

            // Fill in missing entries
            foreach (var id in idList)
            {
                if (!result.ContainsKey(id))
                    result[id] = "Unknown User";
            }

            return result;
        }

        /// <summary>
        /// Adapts a CommentDto for frontend consumption.
        /// Frontend StoreComment expects:
        ///   - author: string (display name, not Guid)
        ///   - message: string (not CommentText)
        ///   - timestamp: string (ISO date)
        /// The DTO retains its original field names, but the JSON serialization
        /// contract maps to frontend field expectations via [JsonPropertyName].
        /// </summary>
        public CommentDto AdaptCommentForFrontend(CommentDto dto, string authorName)
        {
            // The User property carries the resolved name for frontend
            dto.User ??= new UserDto();
            dto.User.FullName = authorName;
            return dto;
        }

        /// <summary>
        /// Adapts a FileVersionDto: ensures CreatedByUser.FullName is populated.
        /// Frontend UnifiedVersion.createdBy expects a string name.
        /// </summary>
        public FileVersionDto AdaptFileVersionForFrontend(FileVersionDto dto, string createdByName)
        {
            dto.CreatedByUser ??= new UserDto();
            dto.CreatedByUser.FullName = createdByName;
            return dto;
        }

        /// <summary>
        /// Adapts a ProjectFileDto: ensures UploadedByUser.FullName is populated.
        /// </summary>
        public ProjectFileDto AdaptProjectFileForFrontend(ProjectFileDto dto, string uploadedByName)
        {
            dto.UploadedByUser ??= new UserDto();
            dto.UploadedByUser.FullName = uploadedByName;
            return dto;
        }
    }
}

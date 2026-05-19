using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public class SearchService : ISearchService
    {
        private readonly string _connectionString;
        private readonly ILogger<SearchService> _logger;

        public SearchService(IConfiguration configuration, ILogger<SearchService> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
        }

        public async Task<SearchResultsDto> SearchAsync(
            string query, Guid? companyId, Guid? projectId,
            string[]? types = null, int limit = 50)
        {
            var results = new List<SearchResultDto>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var searchPattern = $"%{query}%";

                // Search projects
                if (types == null || Array.Exists(types, t => t == "project"))
                {
                    var projectQuery = @"
                        SELECT TOP (@limit) id, title AS name, description, 'project' AS entity_type,
                            status, created_at
                        FROM projects
                        WHERE (title LIKE @pattern OR description LIKE @pattern)
                        AND (@companyId IS NULL OR company_id = @companyId)
                        ORDER BY created_at DESC";

                    await using var cmd = new SqlCommand(projectQuery, conn);
                    cmd.Parameters.AddWithValue("limit", limit);
                    cmd.Parameters.AddWithValue("pattern", searchPattern);
                    cmd.Parameters.AddWithValue("companyId", (object?)companyId ?? DBNull.Value);

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        results.Add(new SearchResultDto
                        {
                            Id = reader.GetGuid(0).ToString(),
                            Name = reader.GetString(1),
                            Description = reader.IsDBNull(2) ? null : reader.GetString(2),
                            EntityType = "project",
                            Status = reader.IsDBNull(4) ? null : reader.GetString(4)
                        });
                    }
                }

                // Search files
                if (types == null || Array.Exists(types, t => t == "file"))
                {
                    var fileQuery = @"
                        SELECT TOP (@limit) pf.id, pf.file_name AS name, pf.file_type AS description,
                            'file' AS entity_type, pf.project_id, p.title AS project_name
                        FROM project_files pf
                        JOIN projects p ON p.id = pf.project_id
                        WHERE pf.file_name LIKE @pattern
                        AND (@companyId IS NULL OR p.company_id = @companyId)
                        AND (@projectId IS NULL OR pf.project_id = @projectId)
                        ORDER BY pf.created_at DESC";

                    await using var cmd = new SqlCommand(fileQuery, conn);
                    cmd.Parameters.AddWithValue("limit", limit);
                    cmd.Parameters.AddWithValue("pattern", searchPattern);
                    cmd.Parameters.AddWithValue("companyId", (object?)companyId ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("projectId", (object?)projectId ?? DBNull.Value);

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        results.Add(new SearchResultDto
                        {
                            Id = reader.GetGuid(0).ToString(),
                            Name = reader.GetString(1),
                            Description = reader.IsDBNull(2) ? null : reader.GetString(2),
                            EntityType = "file"
                        });
                    }
                }

                // Search comments
                if (types == null || Array.Exists(types, t => t == "comment"))
                {
                    var commentQuery = @"
                        SELECT TOP (@limit) fc.id, fc.comment_text AS name,
                            u.full_name AS description, 'comment' AS entity_type,
                            fc.timecode, fc.created_at
                        FROM file_comments fc
                        JOIN users u ON u.id = fc.user_id
                        JOIN project_files pf ON pf.id = fc.file_id
                        JOIN projects p ON p.id = pf.project_id
                        WHERE fc.comment_text LIKE @pattern
                        AND (@companyId IS NULL OR p.company_id = @companyId)
                        AND (@projectId IS NULL OR pf.project_id = @projectId)
                        ORDER BY fc.created_at DESC";

                    await using var cmd = new SqlCommand(commentQuery, conn);
                    cmd.Parameters.AddWithValue("limit", limit);
                    cmd.Parameters.AddWithValue("pattern", searchPattern);
                    cmd.Parameters.AddWithValue("companyId", (object?)companyId ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("projectId", (object?)projectId ?? DBNull.Value);

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        results.Add(new SearchResultDto
                        {
                            Id = reader.GetGuid(0).ToString(),
                            Name = reader.IsDBNull(1) ? "Comment" : reader.GetString(1),
                            Description = reader.IsDBNull(2) ? null : $"by {reader.GetString(2)}",
                            EntityType = "comment"
                        });
                    }
                }

                // Search shots
                if (types == null || Array.Exists(types, t => t == "shot"))
                {
                    var shotQuery = @"
                        SELECT TOP (@limit) s.id, s.shot_name AS name, s.shot_code AS description,
                            'shot' AS entity_type, s.status
                        FROM shots s
                        JOIN projects p ON p.id = s.project_id
                        WHERE (s.shot_name LIKE @pattern OR s.shot_code LIKE @pattern)
                        AND (@companyId IS NULL OR p.company_id = @companyId)
                        AND (@projectId IS NULL OR s.project_id = @projectId)
                        ORDER BY s.created_at DESC";

                    await using var cmd = new SqlCommand(shotQuery, conn);
                    cmd.Parameters.AddWithValue("limit", limit);
                    cmd.Parameters.AddWithValue("pattern", searchPattern);
                    cmd.Parameters.AddWithValue("companyId", (object?)companyId ?? DBNull.Value);
                    cmd.Parameters.AddWithValue("projectId", (object?)projectId ?? DBNull.Value);

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        results.Add(new SearchResultDto
                        {
                            Id = reader.GetGuid(0).ToString(),
                            Name = reader.GetString(1),
                            Description = reader.IsDBNull(2) ? null : reader.GetString(2),
                            EntityType = "shot",
                            Status = reader.IsDBNull(4) ? null : reader.GetString(4)
                        });
                    }
                }

                // Search users
                if (types == null || Array.Exists(types, t => t == "user"))
                {
                    var userQuery = @"
                        SELECT TOP (@limit) id, full_name AS name, email AS description,
                            'user' AS entity_type, global_role AS status
                        FROM users
                        WHERE (full_name LIKE @pattern OR email LIKE @pattern)
                        AND (@companyId IS NULL OR company_id = @companyId)
                        AND is_active = 1
                        ORDER BY full_name";

                    await using var cmd = new SqlCommand(userQuery, conn);
                    cmd.Parameters.AddWithValue("limit", limit);
                    cmd.Parameters.AddWithValue("pattern", searchPattern);
                    cmd.Parameters.AddWithValue("companyId", (object?)companyId ?? DBNull.Value);

                    await using var reader = await cmd.ExecuteReaderAsync();
                    while (await reader.ReadAsync())
                    {
                        results.Add(new SearchResultDto
                        {
                            Id = reader.GetGuid(0).ToString(),
                            Name = reader.GetString(1),
                            Description = reader.IsDBNull(2) ? null : reader.GetString(2),
                            EntityType = "user",
                            Status = reader.IsDBNull(4) ? null : reader.GetString(4)
                        });
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error executing search for query: {Query}", query);
            }

            return new SearchResultsDto
            {
                Query = query,
                Results = results,
                TotalCount = results.Count
            };
        }

        public async Task<List<SearchResultDto>> SearchAsync(
            Guid companyId, string query, List<string>? entityTypes, Guid? projectId, int limit)
        {
            var result = await SearchAsync(query, companyId, projectId, entityTypes?.ToArray(), limit);
            return result.Results ?? new List<SearchResultDto>();
        }

        public async Task<object> GetRecentSearchesAsync(Guid userId, int limit = 10)
        {
            var searches = new List<object>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT TOP (@limit) id, query, searched_at
                    FROM search_history
                    WHERE user_id = @userId
                    ORDER BY searched_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("limit", limit);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    searches.Add(new
                    {
                        id = reader.GetGuid(0),
                        query = reader.GetString(1),
                        searchedAt = reader.GetDateTime(2)
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // search_history table doesn't exist yet
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting recent searches for user {UserId}", userId);
            }

            return searches;
        }

        public async Task SaveSearchAsync(Guid userId, string query)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var sql = @"
                    INSERT INTO search_history (id, user_id, query, searched_at)
                    VALUES (NEWID(), @userId, @query, GETUTCDATE())";

                await using var cmd = new SqlCommand(sql, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                cmd.Parameters.AddWithValue("query", query);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // search_history table doesn't exist yet — silently skip
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error saving search for user {UserId}", userId);
            }
        }

        public async Task UpdateIndexAsync(
            string entityType, Guid entityId, Guid companyId,
            Guid? projectId, string title, string content,
            Dictionary<string, object>? metadata)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    MERGE search_index AS target
                    USING (SELECT @entityType AS entity_type, @entityId AS entity_id) AS source
                    ON target.entity_type = source.entity_type AND target.entity_id = source.entity_id
                    WHEN MATCHED THEN
                        UPDATE SET title = @title, content = @content, updated_at = GETUTCDATE()
                    WHEN NOT MATCHED THEN
                        INSERT (id, entity_type, entity_id, company_id, project_id, title, content, created_at, updated_at)
                        VALUES (NEWID(), @entityType, @entityId, @companyId, @projectId, @title, @content, GETUTCDATE(), GETUTCDATE());";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("entityType", entityType);
                cmd.Parameters.AddWithValue("entityId", entityId);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("projectId", (object?)projectId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("title", title);
                cmd.Parameters.AddWithValue("content", content ?? "");

                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // search_index table doesn't exist yet — silently skip
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating search index for {EntityType}/{EntityId}", entityType, entityId);
            }
        }
    }
}

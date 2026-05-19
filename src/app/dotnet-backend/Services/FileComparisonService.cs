using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public class FileComparisonService : IFileComparisonService
    {
        private readonly string _connectionString;
        private readonly ILogger<FileComparisonService> _logger;

        public FileComparisonService(IConfiguration configuration, ILogger<FileComparisonService> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
        }

        public async Task<object> CompareFilesAsync(Guid projectId, Guid file1Id, Guid file2Id, Guid userId)
        {
            var comparisonId = Guid.NewGuid();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get metadata for both files to compute diff summary
                var query = @"
                    SELECT id, file_name, file_type, file_size, duration_seconds, resolution, codec
                    FROM project_files WHERE id IN (@f1, @f2) AND project_id = @projectId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("f1", file1Id);
                cmd.Parameters.AddWithValue("f2", file2Id);
                cmd.Parameters.AddWithValue("projectId", projectId);

                var files = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    files.Add(new
                    {
                        id = reader.GetGuid(0),
                        fileName = reader.GetString(1),
                        fileType = reader.GetString(2),
                        fileSize = reader.IsDBNull(3) ? 0L : reader.GetInt64(3),
                        duration = reader.IsDBNull(4) ? (decimal?)null : reader.GetDecimal(4),
                        resolution = reader.IsDBNull(5) ? null : reader.GetString(5),
                        codec = reader.IsDBNull(6) ? null : reader.GetString(6)
                    });
                }

                return new { id = comparisonId, projectId, file1Id, file2Id, files, differences = new List<object>(), createdAt = DateTime.UtcNow };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error comparing files");
                return new { id = comparisonId, projectId, file1Id, file2Id, differences = new List<object>(), createdAt = DateTime.UtcNow };
            }
        }

        public async Task<List<object>> GetComparisonHistoryAsync(Guid projectId, Guid userId)
        {
            // CC-003 fix: Query persisted file_comparisons table for history
            var history = new List<object>();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT fc.id, fc.project_id, fc.file_id, fc.version1_id, fc.version2_id,
                           fc.comparison_type, fc.created_by, fc.created_at,
                           pf.file_name
                    FROM file_comparisons fc
                    LEFT JOIN project_files pf ON pf.id = fc.file_id
                    WHERE fc.project_id = @projectId
                    ORDER BY fc.created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    history.Add(new
                    {
                        id = reader.GetGuid(0),
                        projectId = reader.GetGuid(1),
                        fileId = reader.GetGuid(2),
                        version1Id = reader.GetGuid(3),
                        version2Id = reader.GetGuid(4),
                        comparisonType = reader.IsDBNull(5) ? "metadata" : reader.GetString(5),
                        createdBy = reader.IsDBNull(6) ? (Guid?)null : reader.GetGuid(6),
                        createdAt = reader.GetDateTime(7),
                        fileName = reader.IsDBNull(8) ? null : reader.GetString(8)
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_comparisons table not found — returning empty history");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching comparison history for project {ProjectId}", projectId);
            }

            return history;
        }

        public async Task<object> GetComparisonAsync(Guid comparisonId, Guid userId)
        {
            // CC-003 fix: Query persisted file_comparisons table by ID, then compute diff on demand
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT fc.id, fc.project_id, fc.file_id, fc.version1_id, fc.version2_id,
                           fc.comparison_type, fc.created_by, fc.created_at,
                           pf.file_name
                    FROM file_comparisons fc
                    LEFT JOIN project_files pf ON pf.id = fc.file_id
                    WHERE fc.id = @comparisonId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("comparisonId", comparisonId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    var fileId = reader.GetGuid(2);
                    var v1Id = reader.GetGuid(3);
                    var v2Id = reader.GetGuid(4);
                    var comparisonType = reader.IsDBNull(5) ? "metadata" : reader.GetString(5);

                    await reader.CloseAsync();

                    // Compute diff on demand
                    var diff = await CompareVersionsAsync(fileId, v1Id, v2Id, comparisonType);

                    return new
                    {
                        id = comparisonId,
                        status = "completed",
                        fileId,
                        version1Id = v1Id,
                        version2Id = v2Id,
                        comparisonType,
                        differences = diff.Differences,
                        visualChanges = diff.VisualChanges,
                        version1 = diff.Version1,
                        version2 = diff.Version2
                    };
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_comparisons table not found — returning placeholder");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching comparison {ComparisonId}", comparisonId);
            }

            return new { id = comparisonId, status = "not_found", differences = new List<object>() };
        }

        public async Task<List<FileComparisonDto>> GetComparisonsAsync(Guid companyId, Guid projectId)
        {
            // CC-003 fix: Query persisted file_comparisons table scoped by project
            var comparisons = new List<FileComparisonDto>();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT fc.id, fc.project_id, fc.file_id, fc.version1_id, fc.version2_id,
                           fc.comparison_type, fc.created_by, fc.created_at
                    FROM file_comparisons fc
                    JOIN project_files pf ON pf.id = fc.file_id
                    JOIN projects p ON p.id = pf.project_id
                    WHERE fc.project_id = @projectId AND p.company_id = @companyId
                    ORDER BY fc.created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("projectId", projectId);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    comparisons.Add(new FileComparisonDto
                    {
                        Id = reader.GetGuid(0),
                        ProjectId = reader.GetGuid(1),
                        FileId = reader.GetGuid(2),
                        Version1Id = reader.GetGuid(3),
                        Version2Id = reader.GetGuid(4),
                        ComparisonType = reader.IsDBNull(5) ? "metadata" : reader.GetString(5),
                        CreatedBy = reader.IsDBNull(6) ? Guid.Empty : reader.GetGuid(6),
                        CreatedAt = reader.GetDateTime(7)
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_comparisons table not found — returning empty list");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching comparisons for project {ProjectId}", projectId);
            }

            return comparisons;
        }

        public async Task<FileComparisonDto> CreateComparisonAsync(CreateComparisonDto dto, Guid? userId)
        {
            var comparison = new FileComparisonDto
            {
                Id = Guid.NewGuid(),
                ProjectId = dto.ProjectId,
                FileId = dto.FileId,
                Version1Id = dto.Version1Id,
                Version2Id = dto.Version2Id,
                ComparisonType = dto.ComparisonType,
                CreatedBy = userId ?? Guid.Empty,
                CreatedAt = DateTime.UtcNow
            };

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var insertQuery = @"
                    INSERT INTO file_comparisons (id, project_id, file_id, version1_id, version2_id, comparison_type, created_by, created_at)
                    VALUES (@id, @projectId, @fileId, @v1, @v2, @type, @createdBy, GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", comparison.Id);
                cmd.Parameters.AddWithValue("projectId", dto.ProjectId);
                cmd.Parameters.AddWithValue("fileId", dto.FileId);
                cmd.Parameters.AddWithValue("v1", dto.Version1Id);
                cmd.Parameters.AddWithValue("v2", dto.Version2Id);
                cmd.Parameters.AddWithValue("type", dto.ComparisonType ?? "metadata");
                cmd.Parameters.AddWithValue("createdBy", userId ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_comparisons table not found — returning in-memory comparison");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error persisting file comparison");
            }

            return comparison;
        }

        public async Task<ComparisonDiffDto> CompareVersionsAsync(Guid fileId, Guid version1Id, Guid version2Id, string comparisonType)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Fetch metadata from both versions
                var query = @"
                    SELECT id, version_number, file_size, change_description, created_at
                    FROM file_versions WHERE id IN (@v1, @v2) AND file_id = @fileId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("v1", version1Id);
                cmd.Parameters.AddWithValue("v2", version2Id);
                cmd.Parameters.AddWithValue("fileId", fileId);

                var versions = new Dictionary<Guid, (int num, long? size, string? desc)>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    versions[reader.GetGuid(0)] = (
                        reader.GetInt32(1),
                        reader.IsDBNull(2) ? null : reader.GetInt64(2),
                        reader.IsDBNull(3) ? null : reader.GetString(3)
                    );
                }

                var v1Data = versions.ContainsKey(version1Id) ? versions[version1Id] : (1, null, null);
                var v2Data = versions.ContainsKey(version2Id) ? versions[version2Id] : (2, null, null);

                // Build diff based on metadata changes
                var diffs = new List<DifferenceDto>();
                if (v1Data.size != v2Data.size)
                {
                    diffs.Add(new DifferenceDto
                    {
                        FieldName = "file_size",
                        OldValue = v1Data.size?.ToString() ?? "unknown",
                        NewValue = v2Data.size?.ToString() ?? "unknown",
                        ChangeType = "modified"
                    });
                }

                return new ComparisonDiffDto
                {
                    Version1 = new VersionInfoDto { Id = version1Id, VersionNumber = v1Data.num, Metadata = new Dictionary<string, object>() },
                    Version2 = new VersionInfoDto { Id = version2Id, VersionNumber = v2Data.num, Metadata = new Dictionary<string, object>() },
                    Differences = diffs,
                    VisualChanges = new List<VisualChangeDto>()
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error comparing versions");
                return new ComparisonDiffDto
                {
                    Version1 = new VersionInfoDto { Id = version1Id, VersionNumber = 1, Metadata = new Dictionary<string, object>() },
                    Version2 = new VersionInfoDto { Id = version2Id, VersionNumber = 2, Metadata = new Dictionary<string, object>() },
                    Differences = new List<DifferenceDto>(),
                    VisualChanges = new List<VisualChangeDto>()
                };
            }
        }

        public async Task DeleteComparisonAsync(Guid comparisonId, Guid? userId = null)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var deleteQuery = userId.HasValue
                    ? "DELETE FROM file_comparisons WHERE id = @id AND created_by = @userId"
                    : "DELETE FROM file_comparisons WHERE id = @id";
                await using var cmd = new SqlCommand(deleteQuery, conn);
                cmd.Parameters.AddWithValue("id", comparisonId);
                if (userId.HasValue) cmd.Parameters.AddWithValue("userId", userId.Value);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_comparisons table not found — skipping delete");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deleting comparison {ComparisonId}", comparisonId);
            }
        }

        public async Task<VisualDiffResponseDto> GetVisualDiffAsync(Guid version1Id, Guid version2Id)
        {
            var visualDiff = new VisualDiffResponseDto
            {
                DiffImageUrl = string.Empty,
                SideBySideUrls = new SideBySideUrlsDto
                {
                    Version1 = string.Empty,
                    Version2 = string.Empty
                },
                Changes = new List<VisualChangeDto>()
            };

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Fetch thumbnail/preview URLs for both versions to enable side-by-side comparison
                var query = @"
                    SELECT id, thumbnail_url, storage_path, file_size
                    FROM file_versions WHERE id IN (@v1, @v2)";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("v1", version1Id);
                cmd.Parameters.AddWithValue("v2", version2Id);

                var versionData = new Dictionary<Guid, (string thumbnailUrl, string storagePath, long? fileSize)>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var id = reader.GetGuid(0);
                    var thumbnail = reader.IsDBNull(1) ? null : reader.GetString(1);
                    var storagePath = reader.IsDBNull(2) ? null : reader.GetString(2);
                    var fileSize = reader.IsDBNull(3) ? (long?)null : reader.GetInt64(3);
                    versionData[id] = (thumbnail, storagePath, fileSize);
                }

                if (versionData.TryGetValue(version1Id, out var v1Data))
                {
                    visualDiff.SideBySideUrls.Version1 = v1Data.thumbnailUrl ?? $"/api/v1/files/versions/{version1Id}/preview";
                }
                if (versionData.TryGetValue(version2Id, out var v2Data))
                {
                    visualDiff.SideBySideUrls.Version2 = v2Data.thumbnailUrl ?? $"/api/v1/files/versions/{version2Id}/preview";
                }

                // Generate basic visual changes based on file size differences
                if (v1Data.fileSize.HasValue && v2Data.fileSize.HasValue)
                {
                    var sizeDiff = Math.Abs(v2Data.fileSize.Value - v1Data.fileSize.Value);
                    var pctChange = v1Data.fileSize.Value > 0
                        ? (double)sizeDiff / v1Data.fileSize.Value * 100
                        : 0;

                    if (pctChange > 1)
                    {
                        visualDiff.Changes.Add(new VisualChangeDto
                        {
                            ChangeType = "file_size",
                            Description = $"File size changed by {pctChange:F1}% ({v1Data.fileSize} -> {v2Data.fileSize} bytes)",
                            Severity = pctChange > 20 ? "major" : "minor"
                        });
                    }
                }

                // NOTE: For pixel-level visual diff (e.g., image overlay comparison),
                // integrate with an image processing library (ImageSharp, SkiaSharp) or
                // external service. The diff image URL would point to a generated composite.
                visualDiff.DiffImageUrl = $"/api/v1/file-comparison/visual-diff/{version1Id}/{version2Id}/diff.png";
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("file_versions table not found — returning empty visual diff");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating visual diff between {V1} and {V2}", version1Id, version2Id);
            }

            return visualDiff;
        }
    }
}
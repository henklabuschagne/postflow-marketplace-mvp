using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/version-dependencies")]
    public class VersionDependenciesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<VersionDependenciesController> _logger;

        public VersionDependenciesController(IConfiguration configuration, ILogger<VersionDependenciesController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        // POST: api/v1/version-dependencies
        [HttpPost]
        public async Task<ActionResult> AddDependency([FromBody] CreateVersionDependencyDto dto)
        {
            if (dto.VersionId == dto.DependsOnVersionId)
                return BadRequest(new { error = "A version cannot depend on itself" });

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check for duplicate
                var checkQuery = "SELECT COUNT(*) FROM version_dependencies WHERE version_id = @vId AND depends_on_version_id = @dId AND is_dismissed = 0";
                await using var checkCmd = new SqlCommand(checkQuery, conn);
                checkCmd.Parameters.AddWithValue("vId", dto.VersionId);
                checkCmd.Parameters.AddWithValue("dId", dto.DependsOnVersionId);
                if ((int)(await checkCmd.ExecuteScalarAsync() ?? 0) > 0)
                    return BadRequest(new { error = "Dependency already exists" });

                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO version_dependencies (id, version_id, depends_on_version_id, dependency_type, created_at)
                    VALUES (@id, @versionId, @dependsOn, @type, GETUTCDATE())";
                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("versionId", dto.VersionId);
                cmd.Parameters.AddWithValue("dependsOn", dto.DependsOnVersionId);
                cmd.Parameters.AddWithValue("type", dto.DependencyType);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { id });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // DELETE: api/v1/version-dependencies/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> RemoveDependency(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("DELETE FROM version_dependencies WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // PATCH: api/v1/version-dependencies/{id}/dismiss
        [HttpPatch("{id}/dismiss")]
        public async Task<ActionResult> DismissDependency(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("UPDATE version_dependencies SET is_dismissed = 1 WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { dismissed = true });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/version-dependencies/check-circular
        [HttpGet("check-circular")]
        public async Task<ActionResult> CheckCircularDependencies()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Use a recursive CTE to detect circular dependencies
                var recursiveQuery = @"
                    ;WITH DependencyChain AS (
                        SELECT version_id, depends_on_version_id, 1 AS depth
                        FROM version_dependencies
                        WHERE is_dismissed = 0

                        UNION ALL

                        SELECT vd.version_id, vd.depends_on_version_id, dc.depth + 1
                        FROM version_dependencies vd
                        INNER JOIN DependencyChain dc ON vd.depends_on_version_id = dc.version_id
                        WHERE vd.is_dismissed = 0 AND dc.depth < 10  -- prevent infinite recursion
                    )
                    SELECT DISTINCT version_id, MIN(depth) AS min_depth
                    FROM DependencyChain
                    GROUP BY version_id
                    HAVING COUNT(*) > 1";

                await using var cmd = new SqlCommand(recursiveQuery, conn);

                var circularDependencies = new List<string>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var depVersionId = reader.GetString(0);
                    circularDependencies.Add(depVersionId);
                }

                return Ok(new { circularDependencies });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/version-dependencies/{assetId}/graph
        [HttpGet("{assetId}/graph")]
        public async Task<ActionResult<VersionDependencyGraphDto>> GetGraph(string assetId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get all dependencies for versions belonging to this deliverable
                // DEP-017: Tenant-scoped through deliverables → projects
                var query = @"SELECT vd.* FROM version_dependencies vd
                    INNER JOIN unified_versions v ON v.id = CAST(vd.version_id AS UNIQUEIDENTIFIER)
                    INNER JOIN deliverables d ON d.id = v.deliverable_id
                    INNER JOIN projects p ON p.id = d.project_id
                    WHERE v.deliverable_id = @deliverableId AND vd.is_dismissed = 0
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", assetId);
                cmd.AddTenantParameter(HttpContext);

                var deps = new List<VersionDependencyDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    deps.Add(new VersionDependencyDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        VersionId = reader.GetString(reader.GetOrdinal("version_id")),
                        DependsOnVersionId = reader.GetString(reader.GetOrdinal("depends_on_version_id")),
                        DependencyType = reader.GetString(reader.GetOrdinal("dependency_type")),
                        IsDismissed = reader.GetBoolean(reader.GetOrdinal("is_dismissed")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    });
                }

                return Ok(new VersionDependencyGraphDto { DeliverableId = assetId, Dependencies = deps });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/version-dependencies/{assetId}/impact
        [HttpGet("{assetId}/impact")]
        public async Task<ActionResult<ImpactPreviewDto>> GetImpact(string assetId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Use a recursive CTE to resolve both direct and transitive dependents
                var recursiveQuery = @"
                    ;WITH DependencyChain AS (
                        -- Anchor: direct dependents
                        SELECT version_id, depends_on_version_id, 1 AS depth
                        FROM version_dependencies
                        WHERE depends_on_version_id = @vId AND is_dismissed = 0

                        UNION ALL

                        -- Recursive: transitive dependents (dependents of dependents)
                        SELECT vd.version_id, vd.depends_on_version_id, dc.depth + 1
                        FROM version_dependencies vd
                        INNER JOIN DependencyChain dc ON vd.depends_on_version_id = dc.version_id
                        WHERE vd.is_dismissed = 0 AND dc.depth < 10  -- prevent infinite recursion
                    )
                    SELECT DISTINCT version_id, MIN(depth) AS min_depth
                    FROM DependencyChain
                    GROUP BY version_id";

                await using var cmd = new SqlCommand(recursiveQuery, conn);
                cmd.Parameters.AddWithValue("vId", assetId);

                var directDependents = new List<string>();
                var transitiveDependents = new List<string>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var depVersionId = reader.GetString(0);
                    var minDepth = reader.GetInt32(1);

                    if (minDepth == 1)
                        directDependents.Add(depVersionId);
                    else
                        transitiveDependents.Add(depVersionId);
                }

                return Ok(new ImpactPreviewDto
                {
                    VersionId = assetId,
                    DirectDependents = directDependents,
                    TransitiveDependents = transitiveDependents,
                    TotalAffected = directDependents.Count + transitiveDependents.Count,
                });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/version-dependencies/stats
        [HttpGet("stats")]
        public async Task<ActionResult<VersionDependencyStatsDto>> GetStats()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get stats on version dependencies
                var query = @"
                    SELECT 
                        COUNT(*) AS total_dependencies,
                        SUM(CASE WHEN is_dismissed = 0 THEN 1 ELSE 0 END) AS active_dependencies,
                        SUM(CASE WHEN is_dismissed = 1 THEN 1 ELSE 0 END) AS dismissed_dependencies
                    FROM version_dependencies";

                await using var cmd = new SqlCommand(query, conn);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return Ok(new VersionDependencyStatsDto
                    {
                        TotalDependencies = reader.GetInt32(0),
                        ActiveDependencies = reader.GetInt32(1),
                        DismissedDependencies = reader.GetInt32(2),
                    });
                }

                return Ok(new VersionDependencyStatsDto
                {
                    TotalDependencies = 0,
                    ActiveDependencies = 0,
                    DismissedDependencies = 0,
                });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // POST: api/v1/version-dependencies/validate
        [HttpPost("validate")]
        public async Task<ActionResult> ValidateDependencies()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Use a recursive CTE to find all downstream dependents, then mark them stale
                var invalidateQuery = @"
                    ;WITH DependencyChain AS (
                        SELECT version_id
                        FROM version_dependencies
                        WHERE is_dismissed = 0

                        UNION ALL

                        SELECT vd.version_id
                        FROM version_dependencies vd
                        INNER JOIN DependencyChain dc ON vd.depends_on_version_id = dc.version_id
                        WHERE vd.is_dismissed = 0
                    )
                    SELECT DISTINCT version_id FROM DependencyChain";

                await using var findCmd = new SqlCommand(invalidateQuery, conn);

                var invalidatedVersions = new List<string>();
                await using var reader = await findCmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    invalidatedVersions.Add(reader.GetString(0));
                }
                await reader.CloseAsync();

                // Mark all affected versions as 'outdated' in unified_versions
                if (invalidatedVersions.Count > 0)
                {
                    for (int i = 0; i < invalidatedVersions.Count; i++)
                    {
                        var updateQuery = @"
                            UPDATE unified_versions SET status = 'outdated'
                            WHERE CAST(id AS NVARCHAR(100)) = @vid AND status != 'outdated'";
                        await using var updateCmd = new SqlCommand(updateQuery, conn);
                        updateCmd.Parameters.AddWithValue("vid", invalidatedVersions[i]);
                        await updateCmd.ExecuteNonQueryAsync();
                    }
                }

                _logger.LogInformation(
                    "Cascading invalidation from version {VersionId}: {Count} versions marked outdated",
                    "all", invalidatedVersions.Count);

                return Ok(new InvalidationResultDto
                {
                    VersionId = "all",
                    InvalidatedVersions = invalidatedVersions,
                    Count = invalidatedVersions.Count
                });
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }

        // GET: api/v1/version-dependencies/by-asset
        [HttpGet("by-asset")]
        public async Task<ActionResult<List<VersionDependencyByAssetDto>>> GetDependenciesByAsset()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get all dependencies grouped by asset
                var query = @"
                    SELECT 
                        d.name AS asset_name,
                        COUNT(vd.id) AS dependency_count
                    FROM version_dependencies vd
                    INNER JOIN unified_versions v ON v.id = CAST(vd.version_id AS UNIQUEIDENTIFIER)
                    INNER JOIN deliverables d ON d.id = v.deliverable_id
                    WHERE vd.is_dismissed = 0
                    GROUP BY d.name";

                await using var cmd = new SqlCommand(query, conn);

                var dependenciesByAsset = new List<VersionDependencyByAssetDto>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    dependenciesByAsset.Add(new VersionDependencyByAssetDto
                    {
                        AssetName = reader.GetString(0),
                        DependencyCount = reader.GetInt32(1),
                    });
                }

                return Ok(dependenciesByAsset);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error in version dependencies"); return StatusCode(500, new { error = "Operation failed" }); }
        }
    }
}
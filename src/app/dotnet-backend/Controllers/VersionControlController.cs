using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/version-control")]
    public class VersionControlController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<VersionControlController> _logger;

        public VersionControlController(IConfiguration configuration, ILogger<VersionControlController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
        }

        // GET: api/v1/version-control/assets
        [HttpGet("assets")]
        public async Task<ActionResult<List<VersionControlAssetDto>>> GetAssets()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // DEP-017: Tenant-scoped query through deliverables → projects
                var query = @"SELECT vca.* FROM version_control_assets vca
                    INNER JOIN deliverables d ON d.id = vca.deliverable_id
                    INNER JOIN projects p ON p.id = d.project_id
                    WHERE (@tenantId IS NULL OR p.company_id = @tenantId)
                    ORDER BY vca.created_at DESC";
                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);

                var assets = new List<VersionControlAssetDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    assets.Add(new VersionControlAssetDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        DeliverableId = reader.GetString(reader.GetOrdinal("deliverable_id")),
                        Name = reader.GetString(reader.GetOrdinal("name")),
                        AssetType = reader.GetString(reader.GetOrdinal("asset_type")),
                        CurrentVersionId = reader.IsDBNull(reader.GetOrdinal("current_version_id")) ? null : reader.GetString(reader.GetOrdinal("current_version_id")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                    });
                }
                return Ok(assets);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching version control assets");
                return StatusCode(500, new { error = "Failed to fetch assets" });
            }
        }

        // GET: api/v1/version-control/assets/by-deliverable/{deliverableId}
        [HttpGet("assets/by-deliverable/{deliverableId}")]
        public async Task<ActionResult<VersionControlAssetDto>> GetAssetByDeliverable(string deliverableId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT TOP 1 * FROM version_control_assets WHERE deliverable_id = @deliverableId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("deliverableId", deliverableId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return Ok((object?)null);

                return Ok(new VersionControlAssetDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    DeliverableId = reader.GetString(reader.GetOrdinal("deliverable_id")),
                    Name = reader.GetString(reader.GetOrdinal("name")),
                    AssetType = reader.GetString(reader.GetOrdinal("asset_type")),
                    CurrentVersionId = reader.IsDBNull(reader.GetOrdinal("current_version_id")) ? null : reader.GetString(reader.GetOrdinal("current_version_id")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching asset by deliverable");
                return StatusCode(500, new { error = "Failed to fetch asset" });
            }
        }

        // POST: api/v1/version-control/assets
        [HttpPost("assets")]
        public async Task<ActionResult> CreateAsset([FromBody] CreateVersionControlAssetDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var id = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO version_control_assets (id, deliverable_id, name, asset_type, metadata, created_at, updated_at)
                    VALUES (@id, @deliverableId, @name, @assetType, @metadata, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("deliverableId", dto.DeliverableId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("assetType", dto.AssetType);
                cmd.Parameters.AddWithValue("metadata", dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { id });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating version control asset");
                return StatusCode(500, new { error = "Failed to create asset" });
            }
        }

        // PUT: api/v1/version-control/assets/{id}
        [HttpPut("assets/{id}")]
        public async Task<ActionResult> UpdateAsset(Guid id, [FromBody] UpdateVersionControlAssetDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var updateQuery = @"UPDATE version_control_assets SET
                    name = COALESCE(@name, name), current_version_id = COALESCE(@currentVersionId, current_version_id),
                    metadata = COALESCE(@metadata, metadata), updated_at = GETUTCDATE() WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("currentVersionId", dto.CurrentVersionId ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("metadata", dto.Metadata != null ? JsonConvert.SerializeObject(dto.Metadata) : (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating asset {Id}", id);
                return StatusCode(500, new { error = "Failed to update asset" });
            }
        }

        // PUT: api/v1/version-control/assets (bulk set)
        [HttpPut("assets")]
        public async Task<ActionResult> SetAssets([FromBody] List<VersionControlAssetDto> assets)
        {
            // CC-004 fix: Implement actual bulk upsert against version_control_assets table
            if (assets == null || assets.Count == 0)
                return BadRequest(new { error = "No assets provided" });

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var transaction = conn.BeginTransaction();

                int upserted = 0;

                foreach (var asset in assets)
                {
                    var upsertQuery = @"
                        MERGE version_control_assets AS target
                        USING (SELECT @id AS id) AS source ON target.id = source.id
                        WHEN MATCHED THEN
                            UPDATE SET
                                name = @name,
                                asset_type = @assetType,
                                current_version_id = @currentVersionId,
                                updated_at = GETUTCDATE()
                        WHEN NOT MATCHED THEN
                            INSERT (id, deliverable_id, name, asset_type, current_version_id, created_at, updated_at)
                            VALUES (@id, @deliverableId, @name, @assetType, @currentVersionId, GETUTCDATE(), GETUTCDATE());";

                    await using var cmd = new SqlCommand(upsertQuery, conn, transaction);
                    cmd.Parameters.AddWithValue("id", asset.Id);
                    cmd.Parameters.AddWithValue("deliverableId", asset.DeliverableId ?? (object)DBNull.Value);
                    cmd.Parameters.AddWithValue("name", asset.Name ?? (object)DBNull.Value);
                    cmd.Parameters.AddWithValue("assetType", asset.AssetType ?? (object)DBNull.Value);
                    cmd.Parameters.AddWithValue("currentVersionId", asset.CurrentVersionId ?? (object)DBNull.Value);
                    await cmd.ExecuteNonQueryAsync();
                    upserted++;
                }

                await transaction.CommitAsync();
                _logger.LogInformation("Bulk upserted {Count} version control assets", upserted);

                return Ok(new { updated = true, count = upserted });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error bulk setting version control assets");
                return StatusCode(500, new { error = "Failed to set assets" });
            }
        }
    }
}
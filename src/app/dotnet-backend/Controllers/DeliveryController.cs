using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/delivery-packages")]
    public class DeliveryController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<DeliveryController> _logger;
        private readonly IUserContext _userContext;

        public DeliveryController(IConfiguration configuration, ILogger<DeliveryController> logger, IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException();
            _logger = logger;
            _userContext = userContext;
        }

        // POST: api/v1/delivery-packages
        [HttpPost]
        public async Task<ActionResult<DeliveryPackageDto>> CreatePackage([FromBody] CreateDeliveryPackageDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var id = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO delivery_packages (id, deliverable_id, name, description, recipient, delivery_date, specs, created_by, created_at, updated_at)
                    VALUES (@id, @deliverableId, @name, @description, @recipient, @deliveryDate, @specs, @createdBy, GETUTCDATE(), GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("deliverableId", dto.DeliverableId);
                cmd.Parameters.AddWithValue("name", dto.Name);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("recipient", dto.Recipient ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("deliveryDate", dto.DeliveryDate ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("specs", dto.Specs != null ? JsonConvert.SerializeObject(dto.Specs) : (object)DBNull.Value);
                cmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { id, status = "draft" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating delivery package");
                return StatusCode(500, new { error = "Failed to create delivery package" });
            }
        }

        // GET: api/v1/delivery-packages
        [HttpGet]
        public async Task<ActionResult<List<DeliveryPackageDto>>> GetPackages([FromQuery] string? deliverableId = null)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = deliverableId != null
                    ? @"SELECT dp.* FROM delivery_packages dp
                        INNER JOIN projects p ON p.id = dp.project_id
                        WHERE dp.deliverable_id = @deliverableId AND (@tenantId IS NULL OR p.company_id = @tenantId)
                        ORDER BY dp.created_at DESC"
                    : @"SELECT TOP 100 dp.* FROM delivery_packages dp
                        INNER JOIN projects p ON p.id = dp.project_id
                        WHERE (@tenantId IS NULL OR p.company_id = @tenantId)
                        ORDER BY dp.created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.AddTenantParameter(HttpContext);
                if (deliverableId != null) cmd.Parameters.AddWithValue("deliverableId", deliverableId);

                var packages = new List<DeliveryPackageDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    packages.Add(MapPackage(reader));
                }
                return Ok(packages);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching delivery packages");
                return StatusCode(500, new { error = "Failed to fetch delivery packages" });
            }
        }

        // GET: api/v1/delivery-packages/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult<DeliveryPackageDto>> GetPackage(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"SELECT dp.* FROM delivery_packages dp
                    INNER JOIN projects p ON p.id = dp.project_id
                    WHERE dp.id = @id AND (@tenantId IS NULL OR p.company_id = @tenantId)";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync()) return NotFound(new { error = "Delivery package not found" });

                var package = MapPackage(reader);
                await reader.CloseAsync();

                // Load assets
                var assetsQuery = "SELECT * FROM delivery_assets WHERE package_id = @packageId ORDER BY created_at ASC";
                await using var assetsCmd = new SqlCommand(assetsQuery, conn);
                assetsCmd.Parameters.AddWithValue("packageId", id);

                var assets = new List<DeliveryAssetDto>();
                await using var assetsReader = await assetsCmd.ExecuteReaderAsync();
                while (await assetsReader.ReadAsync())
                {
                    assets.Add(new DeliveryAssetDto
                    {
                        Id = assetsReader.GetGuid(assetsReader.GetOrdinal("id")),
                        PackageId = assetsReader.GetGuid(assetsReader.GetOrdinal("package_id")),
                        VersionId = assetsReader.GetString(assetsReader.GetOrdinal("version_id")),
                        AssetType = assetsReader.GetString(assetsReader.GetOrdinal("asset_type")),
                        FileName = assetsReader.IsDBNull(assetsReader.GetOrdinal("file_name")) ? null : assetsReader.GetString(assetsReader.GetOrdinal("file_name")),
                        FileSize = assetsReader.IsDBNull(assetsReader.GetOrdinal("file_size")) ? null : assetsReader.GetInt64(assetsReader.GetOrdinal("file_size")),
                        Format = assetsReader.IsDBNull(assetsReader.GetOrdinal("format")) ? null : assetsReader.GetString(assetsReader.GetOrdinal("format")),
                        QcStatus = assetsReader.GetString(assetsReader.GetOrdinal("qc_status")),
                        CreatedAt = assetsReader.GetDateTime(assetsReader.GetOrdinal("created_at")),
                    });
                }
                package.Assets = assets;

                return Ok(package);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching delivery package {Id}", id);
                return StatusCode(500, new { error = "Failed to fetch delivery package" });
            }
        }

        // PUT: api/v1/delivery-packages/{id}
        [HttpPut("{id}")]
        public async Task<ActionResult> UpdatePackage(Guid id, [FromBody] UpdateDeliveryPackageDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var updateQuery = @"UPDATE delivery_packages SET
                    name = COALESCE(@name, name),
                    description = COALESCE(@description, description),
                    status = COALESCE(@status, status),
                    recipient = COALESCE(@recipient, recipient),
                    delivery_date = COALESCE(@deliveryDate, delivery_date),
                    updated_at = GETUTCDATE()
                    WHERE id = @id";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("name", dto.Name ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("description", dto.Description ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("status", dto.Status ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("recipient", dto.Recipient ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("deliveryDate", dto.DeliveryDate ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { updated = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating delivery package {Id}", id);
                return StatusCode(500, new { error = "Failed to update delivery package" });
            }
        }

        // POST: api/v1/delivery-packages/{id}/assets
        [HttpPost("{id}/assets")]
        public async Task<ActionResult> AddAsset(Guid id, [FromBody] AddDeliveryAssetDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var assetId = Guid.NewGuid();
                var insertQuery = @"
                    INSERT INTO delivery_assets (id, package_id, version_id, asset_type, file_name, format, created_at)
                    VALUES (@id, @packageId, @versionId, @assetType, @fileName, @format, GETUTCDATE())";

                await using var cmd = new SqlCommand(insertQuery, conn);
                cmd.Parameters.AddWithValue("id", assetId);
                cmd.Parameters.AddWithValue("packageId", id);
                cmd.Parameters.AddWithValue("versionId", dto.VersionId);
                cmd.Parameters.AddWithValue("assetType", dto.AssetType);
                cmd.Parameters.AddWithValue("fileName", dto.FileName ?? (object)DBNull.Value);
                cmd.Parameters.AddWithValue("format", dto.Format ?? (object)DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                return Ok(new { id = assetId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error adding delivery asset");
                return StatusCode(500, new { error = "Failed to add delivery asset" });
            }
        }

        // DELETE: api/v1/delivery-packages/{id}/assets/{assetId}
        [HttpDelete("{id}/assets/{assetId}")]
        public async Task<ActionResult> RemoveAsset(Guid id, Guid assetId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                await using var cmd = new SqlCommand("DELETE FROM delivery_assets WHERE id = @assetId AND package_id = @packageId", conn);
                cmd.Parameters.AddWithValue("assetId", assetId);
                cmd.Parameters.AddWithValue("packageId", id);
                await cmd.ExecuteNonQueryAsync();
                return Ok(new { deleted = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing delivery asset");
                return StatusCode(500, new { error = "Failed to remove delivery asset" });
            }
        }

        // POST: api/v1/delivery-packages/{id}/generate-manifest
        [HttpPost("{id}/generate-manifest")]
        public async Task<ActionResult> GenerateManifest(Guid id)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // 1. Verify package exists and get metadata
                var pkgQuery = "SELECT name, deliverable_id, status, recipient, specs FROM delivery_packages WHERE id = @id";
                await using var pkgCmd = new SqlCommand(pkgQuery, conn);
                pkgCmd.Parameters.AddWithValue("id", id);

                string pkgName = "", deliverableId = "", pkgStatus = "", recipient = "";
                string specsJson = null;

                await using (var pkgReader = await pkgCmd.ExecuteReaderAsync())
                {
                    if (!await pkgReader.ReadAsync())
                        return NotFound(new { error = "Delivery package not found" });

                    pkgName = pkgReader.GetString(0);
                    deliverableId = pkgReader.GetString(1);
                    pkgStatus = pkgReader.GetString(2);
                    recipient = pkgReader.IsDBNull(3) ? "" : pkgReader.GetString(3);
                    specsJson = pkgReader.IsDBNull(4) ? null : pkgReader.GetString(4);
                }

                // 2. Gather all assets in this package with file metadata
                var assetsQuery = @"
                    SELECT da.id, da.version_id, da.asset_type, da.file_name, da.file_size, da.format, da.qc_status
                    FROM delivery_assets da
                    WHERE da.package_id = @packageId
                    ORDER BY da.created_at ASC";
                await using var assetsCmd = new SqlCommand(assetsQuery, conn);
                assetsCmd.Parameters.AddWithValue("packageId", id);

                var manifestAssets = new List<object>();
                var qcIssues = new List<object>();
                long totalSizeBytes = 0;
                int passedQc = 0;
                int failedQc = 0;
                int pendingQc = 0;

                await using (var ar = await assetsCmd.ExecuteReaderAsync())
                {
                    while (await ar.ReadAsync())
                    {
                        var assetId = ar.GetGuid(0);
                        var versionId = ar.GetString(1);
                        var assetType = ar.GetString(2);
                        var fileName = ar.IsDBNull(3) ? $"asset-{assetId}" : ar.GetString(3);
                        var fileSize = ar.IsDBNull(4) ? 0L : ar.GetInt64(4);
                        var format = ar.IsDBNull(5) ? "unknown" : ar.GetString(5);
                        var qcStatus = ar.GetString(6);

                        totalSizeBytes += fileSize;

                        switch (qcStatus)
                        {
                            case "passed": passedQc++; break;
                            case "failed":
                                failedQc++;
                                qcIssues.Add(new { assetId, fileName, issue = "QC check failed" });
                                break;
                            default: pendingQc++; break;
                        }

                        manifestAssets.Add(new
                        {
                            assetId,
                            versionId,
                            assetType,
                            fileName,
                            fileSize,
                            format,
                            qcStatus
                        });
                    }
                }

                // 3. Build the manifest object
                var manifest = new
                {
                    packageId = id,
                    packageName = pkgName,
                    deliverableId,
                    recipient,
                    generatedAt = DateTime.UtcNow,
                    assetCount = manifestAssets.Count,
                    totalSizeBytes,
                    totalSizeMb = Math.Round(totalSizeBytes / (1024.0 * 1024.0), 2),
                    assets = manifestAssets,
                    qcSummary = new
                    {
                        passed = passedQc,
                        failed = failedQc,
                        pending = pendingQc,
                        allPassed = failedQc == 0 && pendingQc == 0,
                        issues = qcIssues
                    },
                    specs = specsJson != null ? JsonConvert.DeserializeObject(specsJson) : null,
                    generated = true
                };

                // 4. Update package status to 'manifest_generated'
                var updateStatus = "UPDATE delivery_packages SET status = 'manifest_generated', updated_at = GETUTCDATE() WHERE id = @pkgId";
                await using var updateCmd = new SqlCommand(updateStatus, conn);
                updateCmd.Parameters.AddWithValue("pkgId", id);
                await updateCmd.ExecuteNonQueryAsync();

                _logger.LogInformation(
                    "Manifest generated for package {PackageId}: {AssetCount} assets, {TotalMb}MB, QC: {Passed}passed/{Failed}failed/{Pending}pending",
                    id, manifestAssets.Count, manifest.totalSizeMb, passedQc, failedQc, pendingQc);

                return Ok(new { packageId = id, manifest });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating manifest for package {Id}", id);
                return StatusCode(500, new { error = "Failed to generate manifest" });
            }
        }

        private DeliveryPackageDto MapPackage(SqlDataReader r) => new()
        {
            Id = r.GetGuid(r.GetOrdinal("id")),
            DeliverableId = r.GetString(r.GetOrdinal("deliverable_id")),
            ProjectId = r.IsDBNull(r.GetOrdinal("project_id")) ? null : r.GetString(r.GetOrdinal("project_id")),
            Name = r.GetString(r.GetOrdinal("name")),
            Description = r.IsDBNull(r.GetOrdinal("description")) ? null : r.GetString(r.GetOrdinal("description")),
            Status = r.GetString(r.GetOrdinal("status")),
            Recipient = r.IsDBNull(r.GetOrdinal("recipient")) ? null : r.GetString(r.GetOrdinal("recipient")),
            DeliveryDate = r.IsDBNull(r.GetOrdinal("delivery_date")) ? null : r.GetDateTime(r.GetOrdinal("delivery_date")),
            CreatedBy = r.GetString(r.GetOrdinal("created_by")),
            CreatedAt = r.GetDateTime(r.GetOrdinal("created_at")),
            UpdatedAt = r.GetDateTime(r.GetOrdinal("updated_at")),
        };
    }
}
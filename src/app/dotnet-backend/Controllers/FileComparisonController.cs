using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/file-comparison")]
    public class FileComparisonController : ControllerBase
    {
        private readonly IFileComparisonService _fileComparisonService;
        private readonly IUserContext _userContext;
        private readonly string _connectionString;

        public FileComparisonController(
            IFileComparisonService fileComparisonService,
            IUserContext userContext,
            IConfiguration configuration)
        {
            _fileComparisonService = fileComparisonService;
            _userContext = userContext;
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
        }

        /// <summary>
        /// Get comparison history for a file
        /// GET /api/file-comparison/{fileId}
        /// </summary>
        [HttpGet("{fileId}")]
        public async Task<ActionResult<List<FileComparisonDto>>> GetComparisons(Guid fileId)
        {
            var companyId = _userContext.GetCompanyId();
            var projectId = _userContext.GetProjectId();
            if (!companyId.HasValue)
                return Unauthorized();
                
            var comparisons = await _fileComparisonService.GetComparisonsAsync(companyId.Value, projectId ?? Guid.Empty);
            return Ok(comparisons);
        }

        /// <summary>
        /// Get specific comparison
        /// GET /api/file-comparison/detail/{comparisonId}
        /// </summary>
        [HttpGet("detail/{comparisonId}")]
        public async Task<ActionResult<FileComparisonDto>> GetComparison(Guid comparisonId)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var comparison = await _fileComparisonService.GetComparisonAsync(comparisonId, userId.Value);
            return Ok(comparison);
        }

        /// <summary>
        /// Create new comparison
        /// POST /api/file-comparison
        /// </summary>
        [HttpPost]
        public async Task<ActionResult<FileComparisonDto>> CreateComparison([FromBody] CreateComparisonDto dto)
        {
            var userId = _userContext.GetUserId();

            // DEP-017: Verify the project belongs to the caller's tenant
            if (dto.ProjectId != Guid.Empty)
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                if (!await TenantGuard.VerifyProjectTenantAsync(conn, dto.ProjectId, HttpContext))
                    return Forbid();
            }

            var comparison = await _fileComparisonService.CreateComparisonAsync(dto, userId);
            return Ok(comparison);
        }

        /// <summary>
        /// Compare two versions
        /// POST /api/file-comparison/compare
        /// </summary>
        [HttpPost("compare")]
        public async Task<ActionResult<ComparisonDiffDto>> CompareVersions([FromBody] CompareVersionsDto dto)
        {
            // DEP-017: Verify the file belongs to a tenant-owned project
            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();
            if (!await VerifyFileTenantAsync(conn, dto.FileId))
                return Forbid();

            var diff = await _fileComparisonService.CompareVersionsAsync(
                dto.FileId,
                dto.Version1Id,
                dto.Version2Id,
                dto.ComparisonType
            );
            return Ok(diff);
        }

        /// <summary>
        /// Delete comparison
        /// DELETE /api/file-comparison/{comparisonId}
        /// </summary>
        [HttpDelete("{comparisonId}")]
        public async Task<ActionResult> DeleteComparison(Guid comparisonId)
        {
            var userId = _userContext.GetUserId();
            await _fileComparisonService.DeleteComparisonAsync(comparisonId, userId);
            return Ok(new { message = "Comparison deleted" });
        }

        /// <summary>
        /// Get visual diff (for images/videos)
        /// POST /api/file-comparison/visual-diff
        /// </summary>
        [HttpPost("visual-diff")]
        public async Task<ActionResult<VisualDiffResponseDto>> GetVisualDiff([FromBody] VisualDiffRequestDto dto)
        {
            // DEP-017: Verify both versions belong to a tenant-owned file → project
            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();
            if (!await VerifyVersionTenantAsync(conn, dto.Version1Id) ||
                !await VerifyVersionTenantAsync(conn, dto.Version2Id))
                return Forbid();

            var result = await _fileComparisonService.GetVisualDiffAsync(dto.Version1Id, dto.Version2Id);
            return Ok(result);
        }

        // ─── DEP-017 Helpers ─────────────────────────────────────────────

        /// <summary>
        /// Verify that a project_files record belongs to a tenant-owned project.
        /// </summary>
        private async Task<bool> VerifyFileTenantAsync(SqlConnection conn, Guid fileId)
        {
            var tenantId = TenantGuard.GetTenantId(HttpContext);
            if (!tenantId.HasValue) return true; // super_admin bypass

            var query = @"SELECT COUNT(*) FROM project_files pf
                INNER JOIN projects p ON p.id = pf.project_id
                WHERE pf.id = @fileId AND p.company_id = @tenantId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("fileId", fileId);
            cmd.Parameters.AddWithValue("tenantId", tenantId.Value);
            return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
        }

        /// <summary>
        /// Verify that a file_versions record belongs to a tenant-owned file → project.
        /// </summary>
        private async Task<bool> VerifyVersionTenantAsync(SqlConnection conn, Guid versionId)
        {
            var tenantId = TenantGuard.GetTenantId(HttpContext);
            if (!tenantId.HasValue) return true; // super_admin bypass

            var query = @"SELECT COUNT(*) FROM file_versions fv
                INNER JOIN project_files pf ON pf.id = fv.file_id
                INNER JOIN projects p ON p.id = pf.project_id
                WHERE fv.id = @versionId AND p.company_id = @tenantId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("versionId", versionId);
            cmd.Parameters.AddWithValue("tenantId", tenantId.Value);
            return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
        }
    }
}
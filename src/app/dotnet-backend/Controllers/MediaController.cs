using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using PostFlow.API.Helpers;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/media")]
    public class MediaController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<MediaController> _logger;

        public MediaController(IConfiguration configuration, ILogger<MediaController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
        }

        /// <summary>
        /// Analyze media file metadata.
        /// In production, this would invoke FFmpeg/MediaInfo on the actual file.
        /// For now, returns stored metadata from the database if available,
        /// or a best-guess based on file extension.
        /// </summary>
        [HttpPost("analyze")]
        public async Task<ActionResult> AnalyzeMedia([FromBody] AnalyzeMediaDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Try to find stored metadata for this file — DEP-017: tenant-scoped
                var query = @"
                    SELECT pf.file_name, pf.file_type, pf.file_size, pf.duration_seconds,
                           pf.resolution, pf.codec, pf.frame_rate, pf.audio_channels, pf.bitrate
                    FROM project_files pf
                    INNER JOIN projects p ON p.id = pf.project_id
                    WHERE (pf.id = @fileId OR pf.file_name = @filePath)
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("fileId", Guid.TryParse(dto.FilePath, out var fileId) ? fileId : Guid.Empty);
                cmd.Parameters.AddWithValue("filePath", dto.FilePath ?? "");
                cmd.AddTenantParameter(HttpContext);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return Ok(new
                    {
                        fileName = reader.GetString(0),
                        fileType = reader.GetString(1),
                        fileSize = reader.IsDBNull(2) ? 0L : reader.GetInt64(2),
                        duration = reader.IsDBNull(3) ? (decimal?)null : reader.GetDecimal(3),
                        resolution = reader.IsDBNull(4) ? "unknown" : reader.GetString(4),
                        codec = reader.IsDBNull(5) ? "unknown" : reader.GetString(5),
                        frameRate = reader.IsDBNull(6) ? (decimal?)null : reader.GetDecimal(6),
                        audioChannels = reader.IsDBNull(7) ? 2 : reader.GetInt32(7),
                        bitrate = reader.IsDBNull(8) ? "unknown" : reader.GetString(8),
                        source = "database"
                    });
                }

                // Fallback: return best-guess based on file extension
                var ext = System.IO.Path.GetExtension(dto.FilePath ?? "").ToLowerInvariant();
                var isVideo = ext is ".mp4" or ".mov" or ".avi" or ".mkv" or ".mxf" or ".prores";
                var isAudio = ext is ".wav" or ".mp3" or ".aac" or ".flac" or ".aiff";

                return Ok(new
                {
                    fileName = System.IO.Path.GetFileName(dto.FilePath ?? "unknown"),
                    fileType = isVideo ? "video" : isAudio ? "audio" : "image",
                    fileSize = 0L,
                    duration = isVideo ? "00:00:00" : (string?)null,
                    resolution = isVideo ? "1920x1080" : null,
                    codec = isVideo ? "H.264" : isAudio ? "PCM" : null,
                    frameRate = isVideo ? 24 : (int?)null,
                    audioChannels = (isVideo || isAudio) ? 2 : (int?)null,
                    bitrate = (string?)null,
                    source = "estimated",
                    note = "Install FFmpeg on the server for accurate media analysis. See: https://ffmpeg.org"
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error analyzing media");
                return StatusCode(500, new { error = "Failed to analyze media" });
            }
        }

        /// <summary>
        /// Generate thumbnail for a media file.
        /// Requires FFmpeg to be installed on the server.
        /// Returns the URL path of the generated thumbnail.
        /// </summary>
        [HttpPost("generate-thumbnail")]
        public async Task<ActionResult> GenerateThumbnail([FromBody] GenerateThumbnailDto dto)
        {
            try
            {
                // Check if a thumbnail already exists for this file — DEP-017: tenant-scoped
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"SELECT pf.thumbnail_url FROM project_files pf
                    INNER JOIN projects p ON p.id = pf.project_id
                    WHERE pf.id = @fileId AND pf.thumbnail_url IS NOT NULL
                    AND (@tenantId IS NULL OR p.company_id = @tenantId)";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("fileId", Guid.TryParse(dto.FilePath, out var fileId) ? fileId : Guid.Empty);
                cmd.AddTenantParameter(HttpContext);

                var existing = await cmd.ExecuteScalarAsync();
                if (existing != null && existing != DBNull.Value)
                {
                    return Ok(new { thumbnailUrl = (string)existing, source = "cached" });
                }

                // In production: call FFmpeg to extract frame at timecode
                // ffmpeg -i {input} -ss {timecode} -vframes 1 -f image2 {output}
                _logger.LogInformation(
                    "Thumbnail generation requested for {FilePath} at {Timecode}. " +
                    "FFmpeg integration required for actual generation.",
                    dto.FilePath, dto.Timecode);

                return Ok(new
                {
                    thumbnailUrl = $"/api/v1/media/thumbnails/{fileId}",
                    source = "pending",
                    note = "FFmpeg required for thumbnail generation. Install and configure FFmpeg path in appsettings.json."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating thumbnail");
                return StatusCode(500, new { error = "Failed to generate thumbnail" });
            }
        }

        /// <summary>
        /// Generate a proxy (lower-quality) version of a media file.
        /// Requires FFmpeg to be installed on the server.
        /// </summary>
        [HttpPost("generate-proxy")]
        public async Task<ActionResult> GenerateProxy([FromBody] GenerateProxyDto dto)
        {
            try
            {
                _logger.LogInformation(
                    "Proxy generation requested for {FilePath} at quality {Quality}. " +
                    "FFmpeg integration required for actual generation.",
                    dto.FilePath, dto.Quality);

                // In production: call FFmpeg to transcode
                // ffmpeg -i {input} -vf scale=-1:720 -c:v libx264 -preset fast -crf 28 {output}
                var proxyId = Guid.NewGuid();

                return Ok(new
                {
                    proxyId = proxyId.ToString(),
                    proxyUrl = $"/api/v1/media/proxies/{proxyId}",
                    status = "pending",
                    quality = dto.Quality ?? "720p",
                    note = "FFmpeg required for proxy generation. Install and configure FFmpeg path in appsettings.json."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating proxy");
                return StatusCode(500, new { error = "Failed to generate proxy" });
            }
        }
    }

    public class AnalyzeMediaDto
    {
        public string? FilePath { get; set; }
    }

    public class GenerateThumbnailDto
    {
        public string? FilePath { get; set; }
        public string? Timecode { get; set; }
    }

    public class GenerateProxyDto
    {
        public string? FilePath { get; set; }
        public string? Quality { get; set; }
    }
}
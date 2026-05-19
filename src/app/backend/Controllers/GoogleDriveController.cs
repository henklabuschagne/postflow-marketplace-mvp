using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PostFlow.API.Models.DTOs;
using PostFlow.API.Services;

namespace PostFlow.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class GoogleDriveController : ControllerBase
    {
        private readonly IGoogleDriveService _googleDriveService;
        private readonly ILogger<GoogleDriveController> _logger;

        public GoogleDriveController(
            IGoogleDriveService googleDriveService,
            ILogger<GoogleDriveController> logger)
        {
            _googleDriveService = googleDriveService;
            _logger = logger;
        }

        /// <summary>
        /// Get Google Drive OAuth authorization URL
        /// </summary>
        [HttpGet("auth/url")]
        public async Task<ActionResult<string>> GetAuthUrl([FromQuery] int userId)
        {
            try
            {
                var authUrl = await _googleDriveService.GetAuthorizationUrl(userId);
                return Ok(new { authUrl });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting Google Drive auth URL");
                return StatusCode(500, new { message = "Failed to generate authorization URL" });
            }
        }

        /// <summary>
        /// Handle Google Drive OAuth callback
        /// </summary>
        [HttpGet("auth/callback")]
        public async Task<IActionResult> HandleCallback([FromQuery] string code, [FromQuery] string state, [FromQuery] string error)
        {
            try
            {
                if (!string.IsNullOrEmpty(error))
                {
                    _logger.LogWarning($"OAuth callback error: {error}");
                    return Redirect($"http://localhost:5173/settings/integrations?error={error}");
                }

                var response = await _googleDriveService.HandleOAuthCallback(code, state);

                if (response.IsConnected)
                {
                    return Redirect($"http://localhost:5173/settings/integrations?success=true&provider=googledrive");
                }
                else
                {
                    return Redirect($"http://localhost:5173/settings/integrations?error=auth_failed");
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error handling OAuth callback");
                return Redirect($"http://localhost:5173/settings/integrations?error=server_error");
            }
        }

        /// <summary>
        /// Link a Google Drive file to a project version
        /// </summary>
        [HttpPost("link")]
        public async Task<ActionResult<GoogleDriveFileDto>> LinkFile([FromBody] LinkGoogleDriveFileDto request)
        {
            try
            {
                var file = await _googleDriveService.LinkFile(request);
                return Ok(file);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error linking Google Drive file");
                return StatusCode(500, new { message = ex.Message });
            }
        }

        /// <summary>
        /// Stream a file from Google Drive
        /// </summary>
        [HttpGet("stream/{fileId}")]
        public async Task<IActionResult> StreamFile(int fileId, [FromQuery] int userId)
        {
            try
            {
                var fileInfo = await _googleDriveService.GetFileInfo(fileId);
                if (fileInfo == null)
                {
                    return NotFound(new { message = "File not found" });
                }

                var stream = await _googleDriveService.GetFileStream(fileId, userId);
                
                // Determine content type
                var contentType = fileInfo.MimeType ?? "application/octet-stream";
                
                // Return file stream with proper headers for video/audio streaming
                Response.Headers.Add("Accept-Ranges", "bytes");
                Response.Headers.Add("Content-Disposition", $"inline; filename=\"{fileInfo.FileName}\"");
                
                return File(stream, contentType, enableRangeProcessing: true);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error streaming file {fileId}");
                return StatusCode(500, new { message = "Failed to stream file" });
            }
        }

        /// <summary>
        /// Get file information
        /// </summary>
        [HttpGet("file/{fileId}")]
        public async Task<ActionResult<GoogleDriveFileDto>> GetFileInfo(int fileId)
        {
            try
            {
                var file = await _googleDriveService.GetFileInfo(fileId);
                if (file == null)
                {
                    return NotFound(new { message = "File not found" });
                }
                return Ok(file);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting file info for {fileId}");
                return StatusCode(500, new { message = "Failed to get file information" });
            }
        }

        /// <summary>
        /// Get all files for a version
        /// </summary>
        [HttpGet("version/{versionId}/files")]
        public async Task<ActionResult<List<GoogleDriveFileDto>>> GetVersionFiles(int versionId)
        {
            try
            {
                var files = await _googleDriveService.GetVersionFiles(versionId);
                return Ok(files);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error getting files for version {versionId}");
                return StatusCode(500, new { message = "Failed to get version files" });
            }
        }
    }
}

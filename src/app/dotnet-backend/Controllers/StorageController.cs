using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PostFlow.API.DTOs;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/storage")]
    public class StorageController : ControllerBase
    {
        private readonly IStorageBrowserService _storageBrowserService;
        private readonly IUserContext _userContext;

        public StorageController(IStorageBrowserService storageBrowserService, IUserContext userContext)
        {
            _storageBrowserService = storageBrowserService;
            _userContext = userContext;
        }

        // ============================================
        // Storage Providers
        // ============================================

        /// <summary>
        /// Get all storage providers
        /// GET /api/storage/providers
        /// </summary>
        [HttpGet("providers")]
        public async Task<ActionResult<List<StorageProviderDto>>> GetProviders()
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return BadRequest(new { error = "User not associated with a company" });
            }
            var providers = await _storageBrowserService.GetProvidersAsync(companyId.Value);
            return Ok(providers);
        }

        /// <summary>
        /// Get provider by ID
        /// GET /api/storage/providers/{id}
        /// </summary>
        [HttpGet("providers/{id}")]
        public async Task<ActionResult<StorageProviderDto>> GetProvider(Guid id)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var provider = await _storageBrowserService.GetProviderAsync(companyId.Value, id);
            return Ok(provider);
        }

        /// <summary>
        /// Create storage provider
        /// POST /api/storage/providers
        /// </summary>
        [HttpPost("providers")]
        [Authorize(Roles = "Owner,CoOwner")]
        public async Task<ActionResult<StorageProviderDto>> CreateProvider([FromBody] CreateStorageProviderDto dto)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var provider = await _storageBrowserService.CreateProviderAsync(companyId.Value, dto);
            return Ok(provider);
        }

        /// <summary>
        /// Update storage provider
        /// PATCH /api/storage/providers/{id}
        /// </summary>
        [HttpPatch("providers/{id}")]
        [Authorize(Roles = "Owner,CoOwner")]
        public async Task<ActionResult<StorageProviderDto>> UpdateProvider(
            Guid id,
            [FromBody] UpdateStorageProviderDto dto)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var provider = await _storageBrowserService.UpdateProviderAsync(companyId.Value, id, dto);
            return Ok(provider);
        }

        /// <summary>
        /// Delete storage provider
        /// DELETE /api/storage/providers/{id}
        /// </summary>
        [HttpDelete("providers/{id}")]
        [Authorize(Roles = "Owner,CoOwner")]
        public async Task<ActionResult> DeleteProvider(Guid id)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            await _storageBrowserService.DeleteProviderAsync(companyId.Value, id);
            return Ok(new { message = "Storage provider deleted" });
        }

        /// <summary>
        /// Set default provider
        /// POST /api/storage/providers/{id}/set-default
        /// </summary>
        [HttpPost("providers/{id}/set-default")]
        [Authorize(Roles = "Owner,CoOwner")]
        public async Task<ActionResult> SetDefaultProvider(Guid id)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            await _storageBrowserService.SetDefaultProviderAsync(companyId.Value, id);
            return Ok(new { message = "Default provider set" });
        }

        /// <summary>
        /// Test provider connection
        /// POST /api/storage/providers/{id}/test
        /// </summary>
        [HttpPost("providers/{id}/test")]
        public async Task<ActionResult<TestProviderResponseDto>> TestProvider(Guid id)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var result = await _storageBrowserService.TestProviderAsync(companyId.Value, id);
            return Ok(result);
        }

        // ============================================
        // Storage Browser
        // ============================================

        /// <summary>
        /// Browse files in storage provider
        /// GET /api/storage/browse/{providerId}?path=xxx
        /// </summary>
        [HttpGet("browse/{providerId}")]
        public async Task<ActionResult<BrowseStorageResponseDto>> Browse(
            Guid providerId,
            [FromQuery] string path = "")
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
                return Unauthorized();
                
            var result = await _storageBrowserService.BrowseAsync(companyId.Value, "provider", path);
            return Ok(result);
        }

        /// <summary>
        /// Search in storage
        /// GET /api/storage/search/{providerId}?query=xxx&path=xxx
        /// </summary>
        [HttpGet("search/{providerId}")]
        public async Task<ActionResult<List<StorageItemDto>>> SearchStorage(
            Guid providerId,
            [FromQuery] string query,
            [FromQuery] string? path = null)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var results = await _storageBrowserService.SearchAsync(companyId.Value, providerId, query, path);
            return Ok(results);
        }

        /// <summary>
        /// Get file/folder info
        /// GET /api/storage/providers/{providerId}/items/{itemId}
        /// </summary>
        [HttpGet("providers/{providerId}/items/{itemId}")]
        public async Task<ActionResult<StorageItemDto>> GetItemInfo(Guid providerId, string itemId)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var item = await _storageBrowserService.GetItemInfoAsync(companyId.Value, providerId, itemId);
            return Ok(item);
        }

        /// <summary>
        /// Create folder
        /// POST /api/storage/providers/{providerId}/create-folder
        /// </summary>
        [HttpPost("providers/{providerId}/create-folder")]
        public async Task<ActionResult<StorageItemDto>> CreateFolder(
            Guid providerId,
            [FromBody] CreateFolderDto dto)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
            {
                return Unauthorized(new { error = "Company ID not found" });
            }
            var folder = await _storageBrowserService.CreateFolderAsync(companyId.Value, providerId, dto.Path, dto.FolderName);
            return Ok(folder);
        }

        // ============================================
        // OAuth Flows
        // ============================================

        /// <summary>
        /// Get OAuth URL for provider
        /// GET /api/storage/oauth/{providerType}/url
        /// </summary>
        [HttpGet("oauth/{providerType}/url")]
        public async Task<ActionResult<OAuthUrlResponseDto>> GetOAuthUrl(string providerType)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var redirectUrl = $"{Request.Scheme}://{Request.Host}/api/storage/oauth/{providerType}/callback";
            var authUrl = await _storageBrowserService.GetOAuthUrlAsync(providerType, userId.Value, redirectUrl);
            return Ok(new OAuthUrlResponseDto { AuthUrl = authUrl });
        }

        /// <summary>
        /// Complete OAuth flow
        /// POST /api/storage/oauth/{providerType}/callback
        /// </summary>
        [HttpPost("oauth/{providerType}/callback")]
        public async Task<ActionResult<StorageProviderDto>> CompleteOAuth(
            string providerType,
            [FromBody] OAuthCallbackDto dto)
        {
            var companyId = _userContext.GetCompanyId();
            var userId = _userContext.GetUserId();
            if (!companyId.HasValue || !userId.HasValue)
                return Unauthorized();
                
            var success = await _storageBrowserService.CompleteOAuthAsync(
                providerType, dto.Code, companyId.Value, userId.Value, dto.State);
            return Ok(new { success });
        }
    }
}
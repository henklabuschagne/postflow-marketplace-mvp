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
    [Route("api/v1/search")]
    public class SearchController : ControllerBase
    {
        private readonly ISearchService _searchService;
        private readonly IUserContext _userContext;

        public SearchController(ISearchService searchService, IUserContext userContext)
        {
            _searchService = searchService;
            _userContext = userContext;
        }

        /// <summary>
        /// Global search across all entities
        /// GET /api/search?query=test&entityTypes=project&entityTypes=shot&projectId=xxx&limit=50
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<SearchResultDto>>> Search(
            [FromQuery] string query,
            [FromQuery] List<string>? entityTypes = null,
            [FromQuery] Guid? projectId = null,
            [FromQuery] int limit = 50)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
                return Unauthorized();
                
            var results = await _searchService.SearchAsync(companyId.Value, query, entityTypes, projectId, limit);
            return Ok(results);
        }

        /// <summary>
        /// Update search index for an entity
        /// POST /api/search/index
        /// </summary>
        [HttpPost("index")]
        public async Task<ActionResult> UpdateIndex([FromBody] UpdateSearchIndexDto dto)
        {
            var companyId = _userContext.GetCompanyId();
            if (!companyId.HasValue)
                return Unauthorized();
                
            var projectId = _userContext.GetProjectId();
            
            await _searchService.UpdateIndexAsync(
                dto.EntityType,
                dto.EntityId,
                companyId.Value,
                projectId,
                dto.Title,
                dto.Content,
                dto.Metadata
            );

            return Ok(new { message = "Search index updated" });
        }
    }
}
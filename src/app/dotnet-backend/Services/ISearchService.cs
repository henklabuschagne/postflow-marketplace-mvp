using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface ISearchService
    {
        Task<SearchResultsDto> SearchAsync(string query, Guid? companyId, Guid? projectId, string[]? types = null, int limit = 50);
        Task<List<SearchResultDto>> SearchAsync(Guid companyId, string query, List<string>? entityTypes, Guid? projectId, int limit);
        Task<object> GetRecentSearchesAsync(Guid userId, int limit = 10);
        Task SaveSearchAsync(Guid userId, string query);
        Task UpdateIndexAsync(string entityType, Guid entityId, Guid companyId, Guid? projectId, string title, string content, Dictionary<string, object>? metadata);
    }
}
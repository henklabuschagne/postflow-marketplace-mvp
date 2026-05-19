using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface IStorageBrowserService
    {
        Task<List<StorageItemDto>> BrowseAsync(Guid companyId, string provider, string path);
        Task<List<StorageConnectionDto>> GetStorageConnectionsAsync(Guid companyId);
        Task<StorageConnectionDto> ConnectStorageAsync(Guid companyId, ConnectStorageDto dto);
        Task DisconnectStorageAsync(Guid companyId, Guid connectionId);
        Task<string> GetStreamingUrlAsync(string provider, string externalFileId, Guid companyId);
        Task<string> GetOAuthUrlAsync(string provider, Guid userId, string redirectUrl);
        Task<bool> CompleteOAuthAsync(string provider, string code, Guid companyId, Guid userId, string? metadata = null);
        
        Task<List<StorageProviderDto>> GetProvidersAsync(Guid companyId);
        Task<StorageProviderDto> GetProviderAsync(Guid companyId, Guid providerId);
        Task<StorageProviderDto> CreateProviderAsync(Guid companyId, CreateStorageProviderDto dto);
        Task<StorageProviderDto> UpdateProviderAsync(Guid companyId, Guid providerId, UpdateStorageProviderDto dto);
        Task DeleteProviderAsync(Guid companyId, Guid providerId);
        Task<TestProviderResultDto> TestProviderAsync(Guid companyId, Guid providerId);
        Task SetDefaultProviderAsync(Guid companyId, Guid providerId);
        Task<List<SearchResultDto>> SearchAsync(Guid companyId, Guid providerId, string query, string? path);
        Task<StorageItemDto> GetItemInfoAsync(Guid companyId, Guid providerId, string path);
        Task<StorageItemDto> CreateFolderAsync(Guid companyId, Guid providerId, string path, string folderName);
    }
}
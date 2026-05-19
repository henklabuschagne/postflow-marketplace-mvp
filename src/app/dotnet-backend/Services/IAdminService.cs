using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface IAdminService
    {
        // Platform Settings
        Task<List<PlatformSettingsDto>> GetSettingsAsync(string? category = null);
        Task<PlatformSettingsDto> GetSettingAsync(string key);
        Task<PlatformSettingsDto> CreateSettingAsync(CreatePlatformSettingDto dto);
        Task<PlatformSettingsDto> UpdateSettingAsync(string key, UpdatePlatformSettingDto dto);

        // Feature Flags
        Task<List<FeatureFlagDto>> GetFeatureFlagsAsync();
        Task<FeatureFlagDto> GetFeatureFlagAsync(string key);
        Task<FeatureFlagDto> UpdateFeatureFlagAsync(string key, UpdateFeatureFlagDto dto);
        Task<FeatureFlagDto> ToggleFeatureFlagAsync(string key, bool enabled);

        // Platform Analytics
        Task<PlatformStatsDto> GetPlatformStatsAsync();
        Task<List<PlatformMetricsDto>> GetMetricsAsync(string? metricKey, DateTime? startDate, DateTime? endDate);
        Task RecordMetricAsync(string metricKey, decimal metricValue, Dictionary<string, object>? metadata);

        // Company Management
        Task<CompanyListDto> GetCompaniesAsync(int page, int pageSize);
        Task SuspendCompanyAsync(Guid companyId, string reason);
        Task ReactivateCompanyAsync(Guid companyId);
    }
}

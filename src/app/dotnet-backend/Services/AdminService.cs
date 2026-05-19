using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public class AdminService : IAdminService
    {
        private readonly string _connectionString;
        private readonly ILogger<AdminService> _logger;

        public AdminService(IConfiguration configuration, ILogger<AdminService> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
        }

        public async Task<List<PlatformSettingsDto>> GetSettingsAsync(string? category = null)
        {
            var settings = new List<PlatformSettingsDto>();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = "SELECT * FROM platform_settings" +
                    (category != null ? " WHERE category = @category" : "") +
                    " ORDER BY setting_key";

                await using var cmd = new SqlCommand(query, conn);
                if (category != null) cmd.Parameters.AddWithValue("category", category);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    settings.Add(new PlatformSettingsDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        Key = reader.GetString(reader.GetOrdinal("setting_key")),
                        Value = reader.GetString(reader.GetOrdinal("setting_value")),
                        Category = reader.IsDBNull(reader.GetOrdinal("category")) ? null : reader.GetString(reader.GetOrdinal("category")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208) { /* table missing */ }
            catch (Exception ex) { _logger.LogError(ex, "Error getting settings"); }
            return settings;
        }

        public async Task<PlatformSettingsDto> GetSettingAsync(string key)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("SELECT * FROM platform_settings WHERE setting_key = @key", conn);
                cmd.Parameters.AddWithValue("key", key);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new PlatformSettingsDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        Key = reader.GetString(reader.GetOrdinal("setting_key")),
                        Value = reader.GetString(reader.GetOrdinal("setting_value")),
                        Category = reader.IsDBNull(reader.GetOrdinal("category")) ? null : reader.GetString(reader.GetOrdinal("category")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                    };
                }
            }
            catch (Exception ex) { _logger.LogError(ex, "Error getting setting {Key}", key); }

            return new PlatformSettingsDto { Key = key, Value = "" };
        }

        public async Task<PlatformSettingsDto> CreateSettingAsync(CreatePlatformSettingDto dto)
        {
            var id = Guid.NewGuid();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"INSERT INTO platform_settings (id, setting_key, setting_value, category, description, updated_at)
                              VALUES (@id, @key, @value, @category, @description, GETUTCDATE())";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("key", dto.Key);
                cmd.Parameters.AddWithValue("value", dto.Value);
                cmd.Parameters.AddWithValue("category", (object?)dto.Category ?? DBNull.Value);
                cmd.Parameters.AddWithValue("description", (object?)dto.Description ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex) { _logger.LogError(ex, "Error creating setting"); }

            return new PlatformSettingsDto { Id = id, Key = dto.Key, Value = dto.Value, Category = dto.Category, UpdatedAt = DateTime.UtcNow };
        }

        public async Task<PlatformSettingsDto> UpdateSettingAsync(string key, UpdatePlatformSettingDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"UPDATE platform_settings SET setting_value = @value, updated_by = @updatedBy, updated_at = GETUTCDATE()
                              WHERE setting_key = @key";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("key", key);
                cmd.Parameters.AddWithValue("value", dto.Value);
                cmd.Parameters.AddWithValue("updatedBy", (object?)dto.UpdatedBy ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex) { _logger.LogError(ex, "Error updating setting {Key}", key); }

            return await GetSettingAsync(key);
        }

        public async Task<List<FeatureFlagDto>> GetFeatureFlagsAsync()
        {
            var flags = new List<FeatureFlagDto>();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("SELECT * FROM feature_flags ORDER BY flag_key", conn);
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    flags.Add(new FeatureFlagDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        Key = reader.GetString(reader.GetOrdinal("flag_key")),
                        IsEnabled = reader.GetBoolean(reader.GetOrdinal("is_enabled")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                    });
                }
            }
            catch (SqlException ex) when (ex.Number == 208) { /* table missing */ }
            catch (Exception ex) { _logger.LogError(ex, "Error getting feature flags"); }
            return flags;
        }

        public async Task<FeatureFlagDto> GetFeatureFlagAsync(string key)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("SELECT * FROM feature_flags WHERE flag_key = @key", conn);
                cmd.Parameters.AddWithValue("key", key);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new FeatureFlagDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        Key = reader.GetString(reader.GetOrdinal("flag_key")),
                        IsEnabled = reader.GetBoolean(reader.GetOrdinal("is_enabled")),
                        Description = reader.IsDBNull(reader.GetOrdinal("description")) ? null : reader.GetString(reader.GetOrdinal("description")),
                        UpdatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at"))
                    };
                }
            }
            catch (Exception ex) { _logger.LogError(ex, "Error getting flag {Key}", key); }

            return new FeatureFlagDto { Key = key, IsEnabled = false };
        }

        public async Task<FeatureFlagDto> UpdateFeatureFlagAsync(string key, UpdateFeatureFlagDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"UPDATE feature_flags SET is_enabled = @enabled, description = ISNULL(@desc, description),
                              updated_by = @updatedBy, updated_at = GETUTCDATE() WHERE flag_key = @key";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("key", key);
                cmd.Parameters.AddWithValue("enabled", dto.IsEnabled);
                cmd.Parameters.AddWithValue("desc", (object?)dto.Description ?? DBNull.Value);
                cmd.Parameters.AddWithValue("updatedBy", (object?)dto.UpdatedBy ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex) { _logger.LogError(ex, "Error updating flag {Key}", key); }

            return await GetFeatureFlagAsync(key);
        }

        public async Task<FeatureFlagDto> ToggleFeatureFlagAsync(string key, bool enabled)
        {
            return await UpdateFeatureFlagAsync(key, new UpdateFeatureFlagDto { IsEnabled = enabled });
        }

        public async Task<PlatformStatsDto> GetPlatformStatsAsync()
        {
            var stats = new PlatformStatsDto();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT
                        (SELECT COUNT(*) FROM companies WHERE is_active = 1) AS total_companies,
                        (SELECT COUNT(*) FROM users WHERE is_active = 1) AS total_users,
                        (SELECT COUNT(*) FROM projects) AS total_projects,
                        (SELECT COUNT(*) FROM projects WHERE status = 'active') AS active_projects,
                        (SELECT COUNT(*) FROM company_subscriptions WHERE is_active = 1) AS active_subs,
                        (SELECT ISNULL(SUM(total_amount), 0) FROM invoices WHERE status = 'paid') AS total_revenue,
                        (SELECT ISNULL(SUM(pt.price), 0) FROM company_subscriptions cs JOIN pricing_tiers pt ON pt.tier = cs.tier WHERE cs.is_active = 1) AS mrr";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    stats.TotalCompanies = reader.GetInt32(0);
                    stats.TotalUsers = reader.GetInt32(1);
                    stats.TotalProjects = reader.GetInt32(2);
                    stats.ActiveProjects = reader.GetInt32(3);
                    stats.ActiveSubscriptions = reader.GetInt32(4);
                    stats.TotalRevenue = reader.GetDecimal(5);
                    stats.Mrr = reader.GetDecimal(6);
                    stats.Arr = stats.Mrr * 12;
                    stats.Revenue30d = stats.Mrr; // Approximation
                }
            }
            catch (Exception ex) { _logger.LogError(ex, "Error getting platform stats"); }
            return stats;
        }

        public async Task<List<PlatformMetricsDto>> GetMetricsAsync(string? metricKey, DateTime? startDate, DateTime? endDate)
        {
            var metrics = new List<PlatformMetricsDto>();
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"SELECT * FROM platform_revenue_stats WHERE 1=1";
                if (startDate.HasValue) query += " AND period_date >= @start";
                if (endDate.HasValue) query += " AND period_date <= @end";
                query += " ORDER BY period_date DESC";

                await using var cmd = new SqlCommand(query, conn);
                if (startDate.HasValue) cmd.Parameters.AddWithValue("start", startDate.Value);
                if (endDate.HasValue) cmd.Parameters.AddWithValue("end", endDate.Value);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    metrics.Add(new PlatformMetricsDto
                    {
                        MetricKey = metricKey ?? "revenue",
                        MetricValue = reader.GetDecimal(reader.GetOrdinal("total_revenue")),
                        RecordedAt = reader.GetDateTime(reader.GetOrdinal("period_date"))
                    });
                }
            }
            catch (Exception ex) { _logger.LogError(ex, "Error getting metrics"); }
            return metrics;
        }

        public async Task RecordMetricAsync(string metricKey, decimal metricValue, Dictionary<string, object>? metadata)
        {
            // Revenue metrics are handled by the update_platform_revenue_stats SP
            _logger.LogInformation("Metric recorded: {Key}={Value}", metricKey, metricValue);
            await Task.CompletedTask;
        }

        public async Task<CompanyListDto> GetCompaniesAsync(int page, int pageSize)
        {
            var companies = new List<CompanyAdminDto>();
            var totalCount = 0;
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get total count
                await using (var countCmd = new SqlCommand("SELECT COUNT(*) FROM companies", conn))
                {
                    totalCount = (int)await countCmd.ExecuteScalarAsync();
                }

                var offset = (page - 1) * pageSize;
                var query = @"
                    SELECT c.id, c.name, c.is_active, c.created_at,
                           (SELECT COUNT(*) FROM users WHERE company_id = c.id AND is_active = 1) AS user_count,
                           (SELECT COUNT(*) FROM projects WHERE company_id = c.id) AS project_count
                    FROM companies c
                    ORDER BY c.created_at DESC
                    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("offset", offset);
                cmd.Parameters.AddWithValue("pageSize", pageSize);

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    companies.Add(new CompanyAdminDto
                    {
                        Id = reader.GetGuid(0),
                        Name = reader.GetString(1),
                        IsActive = reader.GetBoolean(2),
                        CreatedAt = reader.GetDateTime(3),
                        UserCount = reader.GetInt32(4),
                        ProjectCount = reader.GetInt32(5)
                    });
                }
            }
            catch (Exception ex) { _logger.LogError(ex, "Error getting companies"); }

            return new CompanyListDto
            {
                Companies = companies,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize
            };
        }

        public async Task SuspendCompanyAsync(Guid companyId, string reason)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand(
                    "UPDATE companies SET is_active = 0, updated_at = GETUTCDATE() WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", companyId);
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("Company {CompanyId} suspended. Reason: {Reason}", companyId, reason);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error suspending company {CompanyId}", companyId); }
        }

        public async Task ReactivateCompanyAsync(Guid companyId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand(
                    "UPDATE companies SET is_active = 1, updated_at = GETUTCDATE() WHERE id = @id", conn);
                cmd.Parameters.AddWithValue("id", companyId);
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("Company {CompanyId} reactivated", companyId);
            }
            catch (Exception ex) { _logger.LogError(ex, "Error reactivating company {CompanyId}", companyId); }
        }
    }
}

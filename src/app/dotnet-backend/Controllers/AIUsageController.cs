using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// AI Usage Controller — tracks token consumption, cost analytics,
    /// and budget management for BYOK AI features.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/ai")]
    public class AIUsageController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<AIUsageController> _logger;
        private readonly IUserContext _userContext;

        public AIUsageController(
            IConfiguration configuration,
            ILogger<AIUsageController> logger,
            IUserContext userContext)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _userContext = userContext;
        }

        // GET: api/v1/ai/usage?period=month
        [HttpGet("usage")]
        public async Task<ActionResult> GetUsageSummary([FromQuery] string period = "month")
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var tenantId = await GetTenantId(conn, userId);
                int days = period switch { "day" => 1, "week" => 7, _ => 30 };
                var periodStart = DateTime.UtcNow.AddDays(-days);

                // Aggregate usage by feature
                var featureQuery = @"
                    SELECT feature_id,
                        COUNT(*) AS requests,
                        SUM(input_tokens) AS total_input,
                        SUM(output_tokens) AS total_output,
                        SUM(input_tokens + output_tokens) AS total_tokens,
                        SUM(estimated_cost_usd) AS total_cost,
                        AVG(latency_ms) AS avg_latency,
                        CAST(SUM(CASE WHEN success = 1 THEN 1 ELSE 0 END) AS FLOAT) / NULLIF(COUNT(*), 0) AS success_rate
                    FROM ai_usage_records
                    WHERE tenant_id = @tenantId AND created_at >= @periodStart
                    GROUP BY feature_id";
                await using var featureCmd = new SqlCommand(featureQuery, conn);
                featureCmd.Parameters.AddWithValue("tenantId", tenantId);
                featureCmd.Parameters.AddWithValue("periodStart", periodStart);

                var byFeature = new List<object>();
                long totalRequests = 0, totalInput = 0, totalOutput = 0, totalTokens = 0;
                decimal totalCost = 0;
                double totalLatencyWeighted = 0;

                await using (var reader = await featureCmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        var requests = reader.GetInt32(1);
                        var input = reader.GetInt64(2);
                        var output = reader.GetInt64(3);
                        var tokens = reader.GetInt64(4);
                        var cost = reader.GetDecimal(5);
                        var avgLatency = reader.GetInt32(6);
                        var successRate = reader.GetDouble(7);

                        totalRequests += requests;
                        totalInput += input;
                        totalOutput += output;
                        totalTokens += tokens;
                        totalCost += cost;
                        totalLatencyWeighted += avgLatency * requests;

                        byFeature.Add(new
                        {
                            featureId = reader.GetString(0),
                            featureName = reader.GetString(0).Replace("_", " "),
                            requests,
                            tokens,
                            estimatedCostUsd = Math.Round((double)cost, 2),
                            avgLatencyMs = avgLatency,
                            successRate = Math.Round(successRate, 3),
                        });
                    }
                }

                // Aggregate usage by day
                var dailyQuery = @"
                    SELECT CAST(created_at AS DATE) AS day,
                        COUNT(*) AS requests,
                        SUM(input_tokens + output_tokens) AS tokens,
                        SUM(estimated_cost_usd) AS cost
                    FROM ai_usage_records
                    WHERE tenant_id = @tenantId AND created_at >= @periodStart
                    GROUP BY CAST(created_at AS DATE)
                    ORDER BY day";
                await using var dailyCmd = new SqlCommand(dailyQuery, conn);
                dailyCmd.Parameters.AddWithValue("tenantId", tenantId);
                dailyCmd.Parameters.AddWithValue("periodStart", periodStart);

                var byDay = new List<object>();
                await using (var dailyReader = await dailyCmd.ExecuteReaderAsync())
                {
                    while (await dailyReader.ReadAsync())
                    {
                        byDay.Add(new
                        {
                            date = dailyReader.GetDateTime(0).ToString("yyyy-MM-dd"),
                            requests = dailyReader.GetInt32(1),
                            tokens = dailyReader.GetInt64(2),
                            estimatedCostUsd = Math.Round((double)dailyReader.GetDecimal(3), 2),
                        });
                    }
                }

                // Aggregate by model
                var modelQuery = @"
                    SELECT model_id,
                        COUNT(*) AS requests,
                        SUM(input_tokens) AS input_tokens,
                        SUM(output_tokens) AS output_tokens,
                        SUM(estimated_cost_usd) AS cost
                    FROM ai_usage_records
                    WHERE tenant_id = @tenantId AND created_at >= @periodStart
                    GROUP BY model_id";
                await using var modelCmd = new SqlCommand(modelQuery, conn);
                modelCmd.Parameters.AddWithValue("tenantId", tenantId);
                modelCmd.Parameters.AddWithValue("periodStart", periodStart);

                var byModel = new List<object>();
                await using (var modelReader = await modelCmd.ExecuteReaderAsync())
                {
                    while (await modelReader.ReadAsync())
                    {
                        byModel.Add(new
                        {
                            modelId = modelReader.GetString(0),
                            modelName = modelReader.GetString(0),
                            requests = modelReader.GetInt32(1),
                            inputTokens = modelReader.GetInt64(2),
                            outputTokens = modelReader.GetInt64(3),
                            estimatedCostUsd = Math.Round((double)modelReader.GetDecimal(4), 2),
                        });
                    }
                }

                var avgLatency = totalRequests > 0 ? (int)(totalLatencyWeighted / totalRequests) : 0;
                var failedRequests = totalRequests > 0
                    ? totalRequests - byFeature.Cast<dynamic>()
                        .Sum(f => (int)(f.requests * f.successRate))
                    : 0;

                return Ok(new
                {
                    period,
                    periodStart = periodStart.ToString("o"),
                    periodEnd = DateTime.UtcNow.ToString("o"),
                    totalRequests,
                    successfulRequests = totalRequests - failedRequests,
                    failedRequests,
                    totalInputTokens = totalInput,
                    totalOutputTokens = totalOutput,
                    totalTokens,
                    estimatedTotalCostUsd = Math.Round((double)totalCost, 2),
                    avgLatencyMs = avgLatency,
                    byFeature,
                    byModel,
                    byDay,
                });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                // Table doesn't exist yet — return empty summary
                return Ok(new
                {
                    period,
                    totalRequests = 0,
                    totalTokens = 0L,
                    estimatedTotalCostUsd = 0.0,
                    byFeature = new List<object>(),
                    byModel = new List<object>(),
                    byDay = new List<object>(),
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting AI usage summary");
                return StatusCode(500, new { error = "Failed to fetch AI usage" });
            }
        }

        // GET: api/v1/ai/budget
        [HttpGet("budget")]
        public async Task<ActionResult> GetBudgetConfig()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                var query = @"SELECT monthly_budget_usd, alert_threshold_percent,
                    hard_limit_enabled, current_month_spend_usd, projected_month_spend_usd
                    FROM ai_budget_configs WHERE tenant_id = @tenantId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return Ok(new
                    {
                        monthlyBudgetUsd = (decimal?)null,
                        alertThresholdPercent = 80,
                        hardLimitEnabled = false,
                        currentMonthSpendUsd = 0m,
                        projectedMonthSpendUsd = 0m,
                        budgetAlert = (object?)null,
                    });
                }

                var budget = reader.IsDBNull(0) ? (decimal?)null : reader.GetDecimal(0);
                var threshold = reader.GetInt32(1);
                var hardLimit = reader.GetBoolean(2);
                var currentSpend = reader.GetDecimal(3);
                await reader.CloseAsync();

                // Fix #14: Calculate projected monthly spend from current velocity
                decimal projectedSpend = 0m;
                try
                {
                    var monthStart = new DateTime(DateTime.UtcNow.Year, DateTime.UtcNow.Month, 1);
                    var daysElapsed = Math.Max(1, (DateTime.UtcNow - monthStart).TotalDays);
                    var daysInMonth = DateTime.DaysInMonth(DateTime.UtcNow.Year, DateTime.UtcNow.Month);
                    projectedSpend = Math.Round(currentSpend * (decimal)(daysInMonth / daysElapsed), 2);

                    // Update projected spend in DB
                    var updateQuery = "UPDATE ai_budget_configs SET projected_month_spend_usd = @projected WHERE tenant_id = @tenantId";
                    await using var updateCmd = new SqlCommand(updateQuery, conn);
                    updateCmd.Parameters.AddWithValue("projected", projectedSpend);
                    updateCmd.Parameters.AddWithValue("tenantId", tenantId);
                    await updateCmd.ExecuteNonQueryAsync();
                }
                catch (SqlException) { /* non-fatal */ }

                // Fix #6: Generate budget alert if threshold exceeded
                object? budgetAlert = null;
                if (budget.HasValue && budget.Value > 0)
                {
                    var percentUsed = (double)(currentSpend / budget.Value * 100);
                    if (percentUsed >= 100 && hardLimit)
                    {
                        budgetAlert = new { level = "critical", message = $"AI budget exceeded (${currentSpend:F2}/${budget.Value:F2}). AI calls are blocked.", percentUsed = Math.Round(percentUsed, 1) };
                    }
                    else if (percentUsed >= 100)
                    {
                        budgetAlert = new { level = "error", message = $"AI budget exceeded (${currentSpend:F2}/${budget.Value:F2}). Consider increasing your budget.", percentUsed = Math.Round(percentUsed, 1) };
                    }
                    else if (percentUsed >= threshold)
                    {
                        budgetAlert = new { level = "warning", message = $"AI spending at {percentUsed:F0}% of monthly budget (${currentSpend:F2}/${budget.Value:F2}).", percentUsed = Math.Round(percentUsed, 1) };
                    }
                    else if ((double)(projectedSpend / budget.Value * 100) >= threshold)
                    {
                        budgetAlert = new { level = "info", message = $"Projected spend ${projectedSpend:F2} may exceed budget ${budget.Value:F2} by end of month.", percentUsed = Math.Round(percentUsed, 1) };
                    }
                }

                return Ok(new
                {
                    monthlyBudgetUsd = budget,
                    alertThresholdPercent = threshold,
                    hardLimitEnabled = hardLimit,
                    currentMonthSpendUsd = currentSpend,
                    projectedMonthSpendUsd = projectedSpend,
                    budgetAlert,
                });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new { monthlyBudgetUsd = (decimal?)null, alertThresholdPercent = 80, hardLimitEnabled = false, currentMonthSpendUsd = 0, projectedMonthSpendUsd = 0, budgetAlert = (object?)null });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting AI budget config");
                return StatusCode(500, new { error = "Failed to fetch AI budget" });
            }
        }

        // PUT: api/v1/ai/budget
        [HttpPut("budget")]
        public async Task<ActionResult> UpdateBudgetConfig([FromBody] UpdateAIBudgetDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                var query = @"
                    MERGE INTO ai_budget_configs AS target
                    USING (SELECT @tenantId AS tenant_id) AS source ON target.tenant_id = source.tenant_id
                    WHEN MATCHED THEN UPDATE SET
                        monthly_budget_usd = @budget, alert_threshold_percent = @threshold,
                        hard_limit_enabled = @hardLimit, updated_at = GETUTCDATE()
                    WHEN NOT MATCHED THEN INSERT
                        (id, tenant_id, monthly_budget_usd, alert_threshold_percent,
                         hard_limit_enabled, current_month_spend_usd, projected_month_spend_usd, created_at, updated_at)
                        VALUES (NEWID(), @tenantId, @budget, @threshold, @hardLimit, 0, 0, GETUTCDATE(), GETUTCDATE());";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);
                cmd.Parameters.AddWithValue("budget", (object?)dto.MonthlyBudgetUsd ?? DBNull.Value);
                cmd.Parameters.AddWithValue("threshold", dto.AlertThresholdPercent);
                cmd.Parameters.AddWithValue("hardLimit", dto.HardLimitEnabled);
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("AI budget updated for tenant {TenantId}: ${Budget}/mo, threshold={Threshold}%, hardLimit={HardLimit}",
                    tenantId, dto.MonthlyBudgetUsd, dto.AlertThresholdPercent, dto.HardLimitEnabled);

                return Ok(new
                {
                    monthlyBudgetUsd = dto.MonthlyBudgetUsd,
                    alertThresholdPercent = dto.AlertThresholdPercent,
                    hardLimitEnabled = dto.HardLimitEnabled,
                    currentMonthSpendUsd = 0m,
                    projectedMonthSpendUsd = 0m,
                });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new { monthlyBudgetUsd = dto.MonthlyBudgetUsd, alertThresholdPercent = dto.AlertThresholdPercent, hardLimitEnabled = dto.HardLimitEnabled });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating AI budget");
                return StatusCode(500, new { error = "Failed to update AI budget" });
            }
        }

        // POST: api/v1/ai/usage/record (internal — called by AI feature services)
        [HttpPost("usage/record")]
        public async Task<ActionResult> RecordUsage([FromBody] RecordAIUsageDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Derive server-side context if not provided by the client
                var userId = _userContext.GetUserId();
                var tenantId = !string.IsNullOrEmpty(dto.TenantId) ? dto.TenantId : await GetTenantId(conn, userId);
                var providerId = dto.ProviderId;
                var modelId = dto.ModelId;

                // If provider/model not sent by client, look up from active config
                if (string.IsNullOrEmpty(providerId) || string.IsNullOrEmpty(modelId))
                {
                    try
                    {
                        await using var configCmd = new SqlCommand(
                            "SELECT provider_id, default_model_id FROM ai_configurations WHERE tenant_id = @tenantId AND is_active = 1", conn);
                        configCmd.Parameters.AddWithValue("tenantId", tenantId);
                        await using var configReader = await configCmd.ExecuteReaderAsync();
                        if (await configReader.ReadAsync())
                        {
                            if (string.IsNullOrEmpty(providerId)) providerId = configReader.GetString(0);
                            if (string.IsNullOrEmpty(modelId)) modelId = configReader.GetString(1);
                        }
                        await configReader.CloseAsync();
                    }
                    catch (SqlException) { /* config table may not exist */ }
                }

                var query = @"INSERT INTO ai_usage_records
                    (id, tenant_id, feature_id, provider_id, model_id,
                     input_tokens, output_tokens, estimated_cost_usd,
                     latency_ms, success, error_message, user_id, project_id, created_at)
                    VALUES (@id, @tenantId, @featureId, @providerId, @modelId,
                            @inputTokens, @outputTokens, @cost,
                            @latency, @success, @error, @userId, @projectId, GETUTCDATE())";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", Guid.NewGuid());
                cmd.Parameters.AddWithValue("tenantId", tenantId);
                cmd.Parameters.AddWithValue("featureId", dto.FeatureId);
                cmd.Parameters.AddWithValue("providerId", providerId ?? "unknown");
                cmd.Parameters.AddWithValue("modelId", modelId ?? "unknown");
                cmd.Parameters.AddWithValue("inputTokens", dto.InputTokens);
                cmd.Parameters.AddWithValue("outputTokens", dto.OutputTokens);
                cmd.Parameters.AddWithValue("cost", dto.EstimatedCostUsd);
                cmd.Parameters.AddWithValue("latency", dto.LatencyMs);
                cmd.Parameters.AddWithValue("success", dto.Success);
                cmd.Parameters.AddWithValue("error", (object?)dto.ErrorMessage ?? DBNull.Value);
                cmd.Parameters.AddWithValue("userId", userId?.ToString() ?? dto.UserId ?? "system");
                cmd.Parameters.AddWithValue("projectId", (object?)dto.ProjectId ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                // Update running totals on the feature config
                var updateFeature = @"UPDATE ai_feature_configs
                    SET current_month_usage = current_month_usage + @tokens
                    WHERE tenant_id = @tenantId AND feature_id = @featureId";
                await using var updateCmd = new SqlCommand(updateFeature, conn);
                updateCmd.Parameters.AddWithValue("tenantId", dto.TenantId);
                updateCmd.Parameters.AddWithValue("featureId", dto.FeatureId);
                updateCmd.Parameters.AddWithValue("tokens", dto.InputTokens + dto.OutputTokens);
                await updateCmd.ExecuteNonQueryAsync();

                // Update budget spend
                var updateBudget = @"UPDATE ai_budget_configs
                    SET current_month_spend_usd = current_month_spend_usd + @cost
                    WHERE tenant_id = @tenantId";
                await using var budgetCmd = new SqlCommand(updateBudget, conn);
                budgetCmd.Parameters.AddWithValue("tenantId", dto.TenantId);
                budgetCmd.Parameters.AddWithValue("cost", dto.EstimatedCostUsd);
                await budgetCmd.ExecuteNonQueryAsync();

                return Ok(new { recorded = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error recording AI usage");
                return StatusCode(500, new { error = "Failed to record AI usage" });
            }
        }

        // GET: api/v1/ai/usage/records — Fix #5: Individual usage record listing
        [HttpGet("usage/records")]
        public async Task<ActionResult> GetUsageRecords(
            [FromQuery] string? featureId = null,
            [FromQuery] string? startDate = null,
            [FromQuery] string? endDate = null,
            [FromQuery] int limit = 50,
            [FromQuery] int offset = 0)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                var where = "WHERE tenant_id = @tenantId";
                if (!string.IsNullOrEmpty(featureId)) where += " AND feature_id = @featureId";
                if (!string.IsNullOrEmpty(startDate)) where += " AND created_at >= @startDate";
                if (!string.IsNullOrEmpty(endDate)) where += " AND created_at <= @endDate";

                // Count total
                var countQuery = $"SELECT COUNT(*) FROM ai_usage_records {where}";
                await using var countCmd = new SqlCommand(countQuery, conn);
                countCmd.Parameters.AddWithValue("tenantId", tenantId);
                if (!string.IsNullOrEmpty(featureId)) countCmd.Parameters.AddWithValue("featureId", featureId);
                if (!string.IsNullOrEmpty(startDate)) countCmd.Parameters.AddWithValue("startDate", DateTime.Parse(startDate));
                if (!string.IsNullOrEmpty(endDate)) countCmd.Parameters.AddWithValue("endDate", DateTime.Parse(endDate));
                var total = (int)(await countCmd.ExecuteScalarAsync() ?? 0);

                // Fetch page
                var query = $@"SELECT id, feature_id, provider_id, model_id,
                    input_tokens, output_tokens, estimated_cost_usd,
                    latency_ms, success, error_message, user_id, project_id, created_at
                    FROM ai_usage_records {where}
                    ORDER BY created_at DESC
                    OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);
                cmd.Parameters.AddWithValue("offset", offset);
                cmd.Parameters.AddWithValue("limit", Math.Min(limit, 200));
                if (!string.IsNullOrEmpty(featureId)) cmd.Parameters.AddWithValue("featureId", featureId);
                if (!string.IsNullOrEmpty(startDate)) cmd.Parameters.AddWithValue("startDate", DateTime.Parse(startDate));
                if (!string.IsNullOrEmpty(endDate)) cmd.Parameters.AddWithValue("endDate", DateTime.Parse(endDate));

                var records = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    records.Add(new
                    {
                        id = reader.GetGuid(0).ToString(),
                        featureId = reader.GetString(1),
                        providerId = reader.GetString(2),
                        modelId = reader.GetString(3),
                        inputTokens = reader.GetInt64(4),
                        outputTokens = reader.GetInt64(5),
                        totalTokens = reader.GetInt64(4) + reader.GetInt64(5),
                        estimatedCostUsd = Math.Round((double)reader.GetDecimal(6), 4),
                        latencyMs = reader.GetInt32(7),
                        success = reader.GetBoolean(8),
                        errorMessage = reader.IsDBNull(9) ? null : reader.GetString(9),
                        userId = reader.GetString(10),
                        projectId = reader.IsDBNull(11) ? null : reader.GetString(11),
                        createdAt = reader.GetDateTime(12).ToString("o"),
                    });
                }

                return Ok(new { records, total, offset, limit });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new { records = new List<object>(), total = 0, offset, limit });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting AI usage records");
                return StatusCode(500, new { error = "Failed to fetch AI usage records" });
            }
        }

        private async Task<string> GetTenantId(SqlConnection conn, Guid? userId)
        {
            if (userId == null) return "default";
            try
            {
                var query = "SELECT TOP 1 tenant_id FROM users WHERE id = @userId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("userId", userId);
                var result = await cmd.ExecuteScalarAsync();
                var tenantId = result?.ToString() ?? "default";

                // DEP-017: Cross-validate against JWT tenant claim
                var jwtTenant = PostFlow.API.Helpers.TenantGuard.GetTenantId(HttpContext);
                if (jwtTenant.HasValue && tenantId != "default" && tenantId != jwtTenant.Value.ToString())
                {
                    _logger.LogWarning("AI usage tenant mismatch: resolved {TenantId} vs JWT {JwtTenant}", tenantId, jwtTenant.Value);
                    return "invalid";
                }

                return tenantId;
            }
            catch { return "default"; }
        }
    }

    // ─── DTOs ───────────────────────────────────────────────────────

    public class UpdateAIBudgetDto
    {
        public decimal? MonthlyBudgetUsd { get; set; }
        public int AlertThresholdPercent { get; set; } = 80;
        public bool HardLimitEnabled { get; set; }
    }

    public class RecordAIUsageDto
    {
        public string TenantId { get; set; } = "";
        public string FeatureId { get; set; } = "";
        public string ProviderId { get; set; } = "";
        public string ModelId { get; set; } = "";
        public long InputTokens { get; set; }
        public long OutputTokens { get; set; }
        public decimal EstimatedCostUsd { get; set; }
        public int LatencyMs { get; set; }
        public bool Success { get; set; }
        public string? ErrorMessage { get; set; }
        public string UserId { get; set; } = "";
        public string? ProjectId { get; set; }
    }
}
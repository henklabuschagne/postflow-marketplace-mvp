using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    /// <summary>
    /// AI Configuration Controller — BYOK (Bring Your Own Key) management.
    /// Handles tenant AI provider setup, credential storage (encrypted),
    /// connection testing, and per-feature enablement.
    /// </summary>
    [Authorize]
    [ApiController]
    [Route("api/v1/ai")]
    public class AIConfigurationController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<AIConfigurationController> _logger;
        private readonly IUserContext _userContext;
        private readonly IAIProviderService _aiProviderService;
        private readonly IAICredentialEncryptionService _encryptionService;

        // In production, use Azure Key Vault or AWS KMS for key management.
        // Encryption is now handled by IAICredentialEncryptionService (AES-256-GCM).

        public AIConfigurationController(
            IConfiguration configuration,
            ILogger<AIConfigurationController> logger,
            IUserContext userContext,
            IAIProviderService aiProviderService,
            IAICredentialEncryptionService encryptionService)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _userContext = userContext;
            _aiProviderService = aiProviderService;
            _encryptionService = encryptionService;
        }

        // GET: api/v1/ai/providers — static provider definitions
        [HttpGet("providers")]
        public ActionResult GetProviders()
        {
            // Provider definitions are static — no DB call needed.
            // This mirrors the frontend PROVIDER_DEFINITIONS in /lib/api/ai.ts
            var providers = new[]
            {
                new { id = "openai", name = "OpenAI", description = "GPT-4o, GPT-4, Whisper, and DALL-E models.", capabilities = new[] { "text_generation", "embeddings", "transcription", "vision", "code_generation" } },
                new { id = "anthropic", name = "Anthropic", description = "Claude 3.5 Sonnet, Claude 3 Opus, and Claude 3 Haiku.", capabilities = new[] { "text_generation", "vision", "code_generation" } },
                new { id = "google", name = "Google AI", description = "Gemini 2.0, 1.5 Pro, and 1.5 Flash models.", capabilities = new[] { "text_generation", "embeddings", "vision", "code_generation" } },
                new { id = "aws_bedrock", name = "AWS Bedrock", description = "Claude, Titan, Llama 3 via AWS with IAM integration.", capabilities = new[] { "text_generation", "embeddings", "vision", "code_generation" } },
                new { id = "azure_openai", name = "Azure OpenAI", description = "OpenAI models on Azure with enterprise compliance.", capabilities = new[] { "text_generation", "embeddings", "transcription", "vision", "code_generation" } },
                new { id = "grok", name = "Grok (xAI)", description = "Grok-3 and Grok-3 Mini with strong reasoning and vision.", capabilities = new[] { "text_generation", "vision", "code_generation" } },
            };
            return Ok(providers);
        }

        // GET: api/v1/ai/configuration
        [HttpGet("configuration")]
        public async Task<ActionResult> GetConfiguration()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get tenant ID for the current user
                var tenantId = await GetTenantId(conn, userId);

                var query = @"SELECT id, tenant_id, provider_id, provider_name, is_active,
                    is_connected, connection_tested_at, connection_status, default_model_id,
                    credentials_encrypted, created_at, updated_at, created_by
                    FROM ai_configurations WHERE tenant_id = @tenantId AND is_active = 1";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                    return Ok((object?)null);

                return Ok(new
                {
                    id = reader.GetGuid(reader.GetOrdinal("id")),
                    tenantId = reader.GetString(reader.GetOrdinal("tenant_id")),
                    providerId = reader.GetString(reader.GetOrdinal("provider_id")),
                    providerName = reader.GetString(reader.GetOrdinal("provider_name")),
                    isActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
                    isConnected = reader.GetBoolean(reader.GetOrdinal("is_connected")),
                    connectionTestedAt = reader.IsDBNull(reader.GetOrdinal("connection_tested_at"))
                        ? null : (DateTime?)reader.GetDateTime(reader.GetOrdinal("connection_tested_at")),
                    connectionStatus = reader.GetString(reader.GetOrdinal("connection_status")),
                    defaultModelId = reader.GetString(reader.GetOrdinal("default_model_id")),
                    credentials = MaskCredentials(
                        DecryptCredentials(reader.GetString(reader.GetOrdinal("credentials_encrypted")))),
                    createdAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    updatedAt = reader.GetDateTime(reader.GetOrdinal("updated_at")),
                });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("ai_configurations table not found");
                return Ok((object?)null);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting AI configuration");
                return StatusCode(500, new { error = "Failed to fetch AI configurations" });
            }
        }

        // POST: api/v1/ai/configuration
        [HttpPost("configuration")]
        public async Task<ActionResult> SaveConfiguration([FromBody] SaveAIConfigurationDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var tenantId = await GetTenantId(conn, userId);
                var encryptedCredentials = EncryptCredentials(dto.Credentials);

                var providerNames = new Dictionary<string, string>
                {
                    {"openai", "OpenAI"}, {"anthropic", "Anthropic"}, {"google", "Google AI"},
                    {"aws_bedrock", "AWS Bedrock"}, {"azure_openai", "Azure OpenAI"}, {"grok", "Grok (xAI)"}
                };
                var providerName = providerNames.GetValueOrDefault(dto.ProviderId, dto.ProviderId);

                // Upsert: deactivate existing, then insert new
                var deactivateQuery = "UPDATE ai_configurations SET is_active = 0 WHERE tenant_id = @tenantId";
                await using var deactivateCmd = new SqlCommand(deactivateQuery, conn);
                deactivateCmd.Parameters.AddWithValue("tenantId", tenantId);
                await deactivateCmd.ExecuteNonQueryAsync();

                var id = Guid.NewGuid();
                var insertQuery = @"INSERT INTO ai_configurations
                    (id, tenant_id, provider_id, provider_name, is_active, is_connected,
                     connection_status, default_model_id, credentials_encrypted,
                     created_at, updated_at, created_by)
                    VALUES (@id, @tenantId, @providerId, @providerName, 1, 0,
                            'untested', @defaultModelId, @credentials,
                            GETUTCDATE(), GETUTCDATE(), @createdBy)";
                await using var insertCmd = new SqlCommand(insertQuery, conn);
                insertCmd.Parameters.AddWithValue("id", id);
                insertCmd.Parameters.AddWithValue("tenantId", tenantId);
                insertCmd.Parameters.AddWithValue("providerId", dto.ProviderId);
                insertCmd.Parameters.AddWithValue("providerName", providerName);
                insertCmd.Parameters.AddWithValue("defaultModelId", dto.DefaultModelId);
                insertCmd.Parameters.AddWithValue("credentials", encryptedCredentials);
                insertCmd.Parameters.AddWithValue("createdBy", userId?.ToString() ?? "system");
                await insertCmd.ExecuteNonQueryAsync();

                // #4: Auto-seed feature configs for this tenant if none exist
                await EnsureTenantFeaturesSeeded(conn, tenantId);

                _logger.LogInformation("AI configuration saved for tenant {TenantId}: provider={Provider}, model={Model}",
                    tenantId, dto.ProviderId, dto.DefaultModelId);

                return Ok(new
                {
                    id,
                    tenantId,
                    providerId = dto.ProviderId,
                    providerName,
                    isActive = true,
                    isConnected = false,
                    connectionStatus = "untested",
                    defaultModelId = dto.DefaultModelId,
                    credentials = MaskCredentials(dto.Credentials),
                });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                _logger.LogWarning("ai_configurations table not found — returning success for frontend compatibility");
                return Ok(new { id = Guid.NewGuid(), providerId = dto.ProviderId, isActive = true });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error saving AI configuration");
                return StatusCode(500, new { error = "Failed to save AI configuration" });
            }
        }

        // DELETE: api/v1/ai/configuration
        [HttpDelete("configuration")]
        public async Task<ActionResult> RemoveConfiguration()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var tenantId = await GetTenantId(conn, userId);

                // Soft-delete: deactivate
                var query = "UPDATE ai_configurations SET is_active = 0, updated_at = GETUTCDATE() WHERE tenant_id = @tenantId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);
                await cmd.ExecuteNonQueryAsync();

                // Disable all features
                var featureQuery = "UPDATE ai_feature_configs SET is_enabled = 0, updated_at = GETUTCDATE() WHERE tenant_id = @tenantId";
                await using var featureCmd = new SqlCommand(featureQuery, conn);
                featureCmd.Parameters.AddWithValue("tenantId", tenantId);
                await featureCmd.ExecuteNonQueryAsync();

                _logger.LogInformation("AI configuration removed for tenant {TenantId}", tenantId);
                return Ok(new { deleted = true });
            }
            catch (SqlException) { return Ok(new { deleted = true }); }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error removing AI configuration");
                return StatusCode(500, new { error = "Failed to delete AI configuration" });
            }
        }

        // POST: api/v1/ai/test-connection
        [HttpPost("test-connection")]
        public async Task<ActionResult> TestConnection([FromBody] TestAIConnectionDto dto)
        {
            try
            {
                var result = await _aiProviderService.TestConnectionAsync(dto.ProviderId, dto.Credentials);

                // If successful, update the stored configuration
                if (result.Success)
                {
                    try
                    {
                        var userId = _userContext.GetUserId();
                        await using var conn = new SqlConnection(_connectionString);
                        await conn.OpenAsync();
                        var tenantId = await GetTenantId(conn, userId);

                        var updateQuery = @"UPDATE ai_configurations
                            SET is_connected = 1, connection_status = 'connected',
                                connection_tested_at = GETUTCDATE(), updated_at = GETUTCDATE()
                            WHERE tenant_id = @tenantId AND provider_id = @providerId AND is_active = 1";
                        await using var cmd = new SqlCommand(updateQuery, conn);
                        cmd.Parameters.AddWithValue("tenantId", tenantId);
                        cmd.Parameters.AddWithValue("providerId", dto.ProviderId);
                        await cmd.ExecuteNonQueryAsync();
                    }
                    catch (Exception dbEx)
                    {
                        _logger.LogWarning(dbEx, "Could not update connection status in DB");
                    }
                }

                return Ok(result);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Connection test error for provider {Provider}", dto.ProviderId);
                return StatusCode(500, new { error = "Failed to test AI connection" });
            }
        }

        // GET: api/v1/ai/features
        [HttpGet("features")]
        public async Task<ActionResult> GetFeatures()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                var query = @"SELECT feature_id, name, description, category,
                    required_capabilities, is_enabled, model_override,
                    monthly_token_budget, current_month_usage
                    FROM ai_feature_configs WHERE tenant_id = @tenantId
                    ORDER BY category, name";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);

                var features = new List<object>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    features.Add(new
                    {
                        featureId = reader.GetString(reader.GetOrdinal("feature_id")),
                        name = reader.GetString(reader.GetOrdinal("name")),
                        description = reader.GetString(reader.GetOrdinal("description")),
                        category = reader.GetString(reader.GetOrdinal("category")),
                        requiredCapabilities = JsonSerializer.Deserialize<List<string>>(
                            reader.GetString(reader.GetOrdinal("required_capabilities"))),
                        isEnabled = reader.GetBoolean(reader.GetOrdinal("is_enabled")),
                        modelOverride = reader.IsDBNull(reader.GetOrdinal("model_override"))
                            ? null : reader.GetString(reader.GetOrdinal("model_override")),
                        monthlyTokenBudget = reader.IsDBNull(reader.GetOrdinal("monthly_token_budget"))
                            ? 0 : reader.GetInt64(reader.GetOrdinal("monthly_token_budget")),
                        currentMonthUsage = reader.IsDBNull(reader.GetOrdinal("current_month_usage"))
                            ? 0 : reader.GetInt64(reader.GetOrdinal("current_month_usage")),
                    });
                }

                return Ok(features);
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new List<object>());
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting AI features");
                return StatusCode(500, new { error = "Failed to fetch AI features" });
            }
        }

        // PUT: api/v1/ai/features/{featureId}
        [HttpPut("features/{featureId}")]
        public async Task<ActionResult> UpdateFeature(string featureId, [FromBody] UpdateAIFeatureDto dto)
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                var query = @"UPDATE ai_feature_configs
                    SET is_enabled = @isEnabled, model_override = @modelOverride,
                        monthly_token_budget = @budget, updated_at = GETUTCDATE()
                    WHERE tenant_id = @tenantId AND feature_id = @featureId";
                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("tenantId", tenantId);
                cmd.Parameters.AddWithValue("featureId", featureId);
                cmd.Parameters.AddWithValue("isEnabled", dto.IsEnabled);
                cmd.Parameters.AddWithValue("modelOverride", (object?)dto.ModelOverride ?? DBNull.Value);
                cmd.Parameters.AddWithValue("budget", (object?)dto.MonthlyTokenBudget ?? DBNull.Value);
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("AI feature {FeatureId} {State} for tenant {TenantId}",
                    featureId, dto.IsEnabled ? "enabled" : "disabled", tenantId);

                return Ok(new { featureId, isEnabled = dto.IsEnabled });
            }
            catch (SqlException ex) when (ex.Number == 208)
            {
                return Ok(new { featureId, isEnabled = dto.IsEnabled });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating AI feature {FeatureId}", featureId);
                return StatusCode(500, new { error = "Failed to update AI feature" });
            }
        }

        // ─── Helpers ────────────────────────────────────────────────────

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
                    _logger.LogWarning("AI config tenant mismatch: resolved {TenantId} vs JWT {JwtTenant}", tenantId, jwtTenant.Value);
                    return "invalid";
                }

                return tenantId;
            }
            catch { return "default"; }
        }

        private string EncryptCredentials(Dictionary<string, string> credentials)
        {
            return _encryptionService.Encrypt(credentials);
        }

        private Dictionary<string, string> DecryptCredentials(string encrypted)
        {
            return _encryptionService.Decrypt(encrypted);
        }

        private Dictionary<string, string> MaskCredentials(Dictionary<string, string> credentials)
        {
            return _encryptionService.Mask(credentials);
        }

        private async Task EnsureTenantFeaturesSeeded(SqlConnection conn, string tenantId)
        {
            try
            {
                var checkQuery = "SELECT COUNT(*) FROM ai_feature_configs WHERE tenant_id = @tenantId";
                await using var checkCmd = new SqlCommand(checkQuery, conn);
                checkCmd.Parameters.AddWithValue("tenantId", tenantId);
                var count = (int)(await checkCmd.ExecuteScalarAsync() ?? 0);

                if (count > 0) return; // Features already seeded

                // Copy feature definitions from the 'default' tenant seed, or insert fresh
                var copyQuery = @"
                    INSERT INTO ai_feature_configs
                    (tenant_id, feature_id, name, description, category, required_capabilities,
                     is_enabled, model_override, monthly_token_budget, current_month_usage, created_at, updated_at)
                    SELECT @tenantId, feature_id, name, description, category, required_capabilities,
                           0, NULL, monthly_token_budget, 0, GETUTCDATE(), GETUTCDATE()
                    FROM ai_feature_configs WHERE tenant_id = 'default'";
                await using var copyCmd = new SqlCommand(copyQuery, conn);
                copyCmd.Parameters.AddWithValue("tenantId", tenantId);
                var copied = await copyCmd.ExecuteNonQueryAsync();

                if (copied > 0)
                {
                    _logger.LogInformation("Seeded {Count} AI feature configs for tenant {TenantId} from defaults", copied, tenantId);
                    return;
                }

                // If no 'default' tenant exists (fresh DB), insert the canonical 10 features directly
                var features = new (string id, string name, string desc, string cat, string caps, long budget)[]
                {
                    ("comment_summarization", "Comment Summarization", "AI-generated summaries of feedback threads per deliverable.", "content", "[\"text_generation\"]", 500000),
                    ("smart_search", "AI-Powered Search", "Natural language search across comments, tasks, deliverables, and files.", "search", "[\"embeddings\",\"text_generation\"]", 1000000),
                    ("comment_to_task", "Smart Comment-to-Task", "Extract actionable items from feedback and generate task suggestions.", "automation", "[\"text_generation\"]", 300000),
                    ("subtitle_transcription", "AI Transcription", "Automatic speech-to-text transcription using Whisper or equivalent.", "content", "[\"transcription\"]", 0),
                    ("subtitle_translation", "Subtitle Translation", "Machine translation of subtitle tracks into multiple languages.", "content", "[\"text_generation\"]", 200000),
                    ("duplicate_detection", "Semantic Duplicate Detection", "Detect semantically similar comments using embedding similarity.", "analysis", "[\"embeddings\"]", 200000),
                    ("qc_analysis", "AI QC Analysis", "Automated quality control checks on media files.", "analysis", "[\"vision\"]", 100000),
                    ("version_changelog", "Auto Version Changelog", "Generate version change descriptions from resolved comments.", "automation", "[\"text_generation\"]", 150000),
                    ("schedule_prediction", "Schedule Risk Prediction", "Predict task completion risk based on historical patterns.", "analysis", "[\"text_generation\"]", 100000),
                    ("chat_assistant", "AI Chat Assistant", "In-platform chat assistant for project-context questions.", "search", "[\"text_generation\"]", 500000),
                };

                foreach (var f in features)
                {
                    var insertQuery = @"INSERT INTO ai_feature_configs
                        (tenant_id, feature_id, name, description, category, required_capabilities,
                         is_enabled, monthly_token_budget, current_month_usage, created_at, updated_at)
                        VALUES (@tid, @fid, @name, @desc, @cat, @caps, 0, @budget, 0, GETUTCDATE(), GETUTCDATE())";
                    await using var insertCmd = new SqlCommand(insertQuery, conn);
                    insertCmd.Parameters.AddWithValue("tid", tenantId);
                    insertCmd.Parameters.AddWithValue("fid", f.id);
                    insertCmd.Parameters.AddWithValue("name", f.name);
                    insertCmd.Parameters.AddWithValue("desc", f.desc);
                    insertCmd.Parameters.AddWithValue("cat", f.cat);
                    insertCmd.Parameters.AddWithValue("caps", f.caps);
                    insertCmd.Parameters.AddWithValue("budget", f.budget);
                    await insertCmd.ExecuteNonQueryAsync();
                }

                _logger.LogInformation("Seeded 10 AI feature configs for tenant {TenantId} (fresh)", tenantId);
            }
            catch (SqlException ex)
            {
                _logger.LogWarning(ex, "Could not seed AI features for tenant {TenantId} (table may not exist)", tenantId);
            }
        }

        // POST: api/v1/ai/reencrypt-credentials — migrate legacy Base64 credentials to AES-256-GCM
        [HttpPost("reencrypt-credentials")]
        public async Task<ActionResult> ReencryptCredentials()
        {
            try
            {
                var userId = _userContext.GetUserId();
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();
                var tenantId = await GetTenantId(conn, userId);

                // Read all active configs for this tenant
                var selectQuery = "SELECT id, credentials_encrypted FROM ai_configurations WHERE tenant_id = @tenantId";
                await using var selectCmd = new SqlCommand(selectQuery, conn);
                selectCmd.Parameters.AddWithValue("tenantId", tenantId);

                var toReencrypt = new List<(Guid id, string encrypted)>();
                await using (var reader = await selectCmd.ExecuteReaderAsync())
                {
                    while (await reader.ReadAsync())
                    {
                        toReencrypt.Add((reader.GetGuid(0), reader.GetString(1)));
                    }
                }

                int reencrypted = 0;
                foreach (var (id, encrypted) in toReencrypt)
                {
                    // Decrypt (handles both legacy Base64 and AES-GCM formats)
                    var credentials = DecryptCredentials(encrypted);
                    if (credentials.Count == 0) continue;

                    // Re-encrypt with AES-256-GCM
                    var newEncrypted = EncryptCredentials(credentials);

                    var updateQuery = "UPDATE ai_configurations SET credentials_encrypted = @creds, updated_at = GETUTCDATE() WHERE id = @id";
                    await using var updateCmd = new SqlCommand(updateQuery, conn);
                    updateCmd.Parameters.AddWithValue("id", id);
                    updateCmd.Parameters.AddWithValue("creds", newEncrypted);
                    await updateCmd.ExecuteNonQueryAsync();
                    reencrypted++;
                }

                _logger.LogInformation("Re-encrypted {Count} AI credential records for tenant {TenantId}", reencrypted, tenantId);
                return Ok(new { reencrypted, tenantId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error re-encrypting AI credentials");
                return StatusCode(500, new { error = "Failed to re-encrypt credentials" });
            }
        }
    }

    // ─── DTOs ───────────────────────────────────────────────────────

    public class SaveAIConfigurationDto
    {
        public string ProviderId { get; set; } = "";
        public Dictionary<string, string> Credentials { get; set; } = new();
        public string DefaultModelId { get; set; } = "";
    }

    public class TestAIConnectionDto
    {
        public string ProviderId { get; set; } = "";
        public Dictionary<string, string> Credentials { get; set; } = new();
    }

    public class UpdateAIFeatureDto
    {
        public string FeatureId { get; set; } = "";
        public bool IsEnabled { get; set; }
        public string? ModelOverride { get; set; }
        public long? MonthlyTokenBudget { get; set; }
    }
}
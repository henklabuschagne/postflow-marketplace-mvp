using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Net.Http;
using System.Text.Json;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    /// <summary>
    /// AI Provider Service — handles connection testing for BYOK AI integrations.
    /// Supports OpenAI, Anthropic, Google AI, AWS Bedrock, Azure OpenAI, and Grok (xAI).
    /// </summary>
    public class AIProviderService : IAIProviderService
    {
        private readonly ILogger<AIProviderService> _logger;
        private readonly IHttpClientFactory _httpClientFactory;

        public AIProviderService(ILogger<AIProviderService> logger, IHttpClientFactory httpClientFactory)
        {
            _logger = logger;
            _httpClientFactory = httpClientFactory;
        }

        public bool ValidateCredentialFormat(string providerId, Dictionary<string, string> credentials)
        {
            return providerId switch
            {
                "openai" => credentials.ContainsKey("api_key") && credentials["api_key"].StartsWith("sk-"),
                "anthropic" => credentials.ContainsKey("api_key") && credentials["api_key"].StartsWith("sk-ant-"),
                "google" => credentials.ContainsKey("api_key") && credentials["api_key"].Length >= 20,
                "aws_bedrock" => credentials.ContainsKey("access_key_id") && credentials.ContainsKey("secret_access_key") && credentials.ContainsKey("region"),
                "azure_openai" => credentials.ContainsKey("api_key") && credentials.ContainsKey("endpoint"),
                "grok" => credentials.ContainsKey("api_key") && credentials["api_key"].StartsWith("xai-"),
                _ => false,
            };
        }

        public async Task<AIConnectionTestResult> TestConnectionAsync(string providerId, Dictionary<string, string> credentials)
        {
            var sw = Stopwatch.StartNew();
            try
            {
                return providerId switch
                {
                    "openai" => await TestOpenAIAsync(credentials, sw),
                    "anthropic" => await TestAnthropicAsync(credentials, sw),
                    "google" => await TestGoogleAIAsync(credentials, sw),
                    "aws_bedrock" => await TestAWSBedrockAsync(credentials, sw),
                    "azure_openai" => await TestAzureOpenAIAsync(credentials, sw),
                    "grok" => await TestGrokAsync(credentials, sw),
                    _ => new AIConnectionTestResult
                    {
                        Success = false,
                        ProviderId = providerId,
                        LatencyMs = (int)sw.ElapsedMilliseconds,
                        Error = $"Unknown provider: {providerId}"
                    }
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Connection test failed for provider {ProviderId}", providerId);
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = providerId,
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = ex.Message
                };
            }
        }

        private async Task<AIConnectionTestResult> TestOpenAIAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", credentials["api_key"]);

            if (credentials.TryGetValue("organization_id", out var orgId) && !string.IsNullOrEmpty(orgId))
                client.DefaultRequestHeaders.Add("OpenAI-Organization", orgId);

            var response = await client.GetAsync("https://api.openai.com/v1/models");
            sw.Stop();

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "openai",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"OpenAI API returned {response.StatusCode}: {errorBody}"
                };
            }

            var json = await response.Content.ReadAsStringAsync();
            var models = JsonSerializer.Deserialize<JsonElement>(json);
            var modelList = new List<string>();

            if (models.TryGetProperty("data", out var data))
            {
                foreach (var model in data.EnumerateArray())
                {
                    if (model.TryGetProperty("id", out var id))
                        modelList.Add(id.GetString() ?? "");
                }
            }

            return new AIConnectionTestResult
            {
                Success = true,
                ProviderId = "openai",
                LatencyMs = (int)sw.ElapsedMilliseconds,
                ModelsTested = new List<string> { "gpt-4o" },
                Details = new AIConnectionTestDetails
                {
                    ModelsAvailable = modelList,
                    RateLimitInfo = response.Headers.Contains("x-ratelimit-remaining-requests")
                        ? $"{response.Headers.GetValues("x-ratelimit-remaining-requests")} remaining"
                        : null
                }
            };
        }

        private async Task<AIConnectionTestResult> TestAnthropicAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Add("x-api-key", credentials["api_key"]);
            client.DefaultRequestHeaders.Add("anthropic-version", "2023-06-01");

            // Anthropic doesn't have a /models list endpoint, so we make a minimal completion request
            var requestBody = JsonSerializer.Serialize(new
            {
                model = "claude-3-haiku-20240307",
                max_tokens = 1,
                messages = new[] { new { role = "user", content = "Hi" } }
            });

            var response = await client.PostAsync(
                "https://api.anthropic.com/v1/messages",
                new StringContent(requestBody, System.Text.Encoding.UTF8, "application/json"));
            sw.Stop();

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "anthropic",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"Anthropic API returned {response.StatusCode}: {errorBody}"
                };
            }

            return new AIConnectionTestResult
            {
                Success = true,
                ProviderId = "anthropic",
                LatencyMs = (int)sw.ElapsedMilliseconds,
                ModelsTested = new List<string> { "claude-3-haiku-20240307" },
                Details = new AIConnectionTestDetails
                {
                    ModelsAvailable = new List<string>
                    {
                        "claude-sonnet-4-20250514", "claude-3-5-sonnet-20241022",
                        "claude-3-opus-20240229", "claude-3-haiku-20240307"
                    }
                }
            };
        }

        private async Task<AIConnectionTestResult> TestGoogleAIAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            var client = _httpClientFactory.CreateClient();
            var apiKey = credentials["api_key"];

            var response = await client.GetAsync(
                $"https://generativelanguage.googleapis.com/v1beta/models?key={apiKey}");
            sw.Stop();

            if (!response.IsSuccessStatusCode)
            {
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "google",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"Google AI API returned {response.StatusCode}"
                };
            }

            var json = await response.Content.ReadAsStringAsync();
            var data = JsonSerializer.Deserialize<JsonElement>(json);
            var models = new List<string>();
            if (data.TryGetProperty("models", out var modelArray))
            {
                foreach (var m in modelArray.EnumerateArray())
                {
                    if (m.TryGetProperty("name", out var name))
                        models.Add(name.GetString()?.Replace("models/", "") ?? "");
                }
            }

            return new AIConnectionTestResult
            {
                Success = true,
                ProviderId = "google",
                LatencyMs = (int)sw.ElapsedMilliseconds,
                ModelsTested = new List<string> { "gemini-2.0-flash" },
                Details = new AIConnectionTestDetails { ModelsAvailable = models }
            };
        }

        private async Task<AIConnectionTestResult> TestAWSBedrockAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            var accessKeyId = credentials.GetValueOrDefault("access_key_id", "");
            var secretAccessKey = credentials.GetValueOrDefault("secret_access_key", "");
            var region = credentials.GetValueOrDefault("region", "us-east-1");
            var sessionToken = credentials.GetValueOrDefault("session_token", "");

            if (string.IsNullOrEmpty(accessKeyId) || accessKeyId.Length < 16)
            {
                sw.Stop();
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "aws_bedrock",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = "Invalid AWS Access Key ID format (must be at least 16 characters)"
                };
            }

            if (string.IsNullOrEmpty(secretAccessKey))
            {
                sw.Stop();
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "aws_bedrock",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = "AWS Secret Access Key is required"
                };
            }

            try
            {
                // Test connection by listing foundation models via the Bedrock control plane API
                // GET https://bedrock.{region}.amazonaws.com/foundation-models
                var client = _httpClientFactory.CreateClient();
                var host = $"bedrock.{region}.amazonaws.com";
                var endpoint = $"https://{host}/foundation-models";
                var now = DateTime.UtcNow;
                var dateStamp = now.ToString("yyyyMMdd");
                var amzDate = now.ToString("yyyyMMdd'T'HHmmss'Z'");
                var service = "bedrock";
                var credentialScope = $"{dateStamp}/{region}/{service}/aws4_request";

                // SigV4 signing for GET request (empty body)
                var payloadHash = HashSHA256(Array.Empty<byte>());
                var canonicalHeaders = $"host:{host}\nx-amz-date:{amzDate}\n";
                var signedHeaders = "host;x-amz-date";

                if (!string.IsNullOrEmpty(sessionToken))
                {
                    canonicalHeaders = $"host:{host}\nx-amz-date:{amzDate}\nx-amz-security-token:{sessionToken}\n";
                    signedHeaders = "host;x-amz-date;x-amz-security-token";
                }

                var canonicalRequest = $"GET\n/foundation-models\n\n{canonicalHeaders}\n{signedHeaders}\n{payloadHash}";
                var canonicalRequestHash = HashSHA256(System.Text.Encoding.UTF8.GetBytes(canonicalRequest));
                var stringToSign = $"AWS4-HMAC-SHA256\n{amzDate}\n{credentialScope}\n{canonicalRequestHash}";

                var signingKey = GetSignatureKey(secretAccessKey, dateStamp, region, service);
                var signature = HmacSHA256Hex(signingKey, stringToSign);

                var authHeader = $"AWS4-HMAC-SHA256 Credential={accessKeyId}/{credentialScope}, SignedHeaders={signedHeaders}, Signature={signature}";

                var request = new HttpRequestMessage(HttpMethod.Get, endpoint);
                request.Headers.Add("x-amz-date", amzDate);
                request.Headers.Add("Authorization", authHeader);
                if (!string.IsNullOrEmpty(sessionToken))
                    request.Headers.Add("x-amz-security-token", sessionToken);

                var response = await client.SendAsync(request);
                sw.Stop();

                if (!response.IsSuccessStatusCode)
                {
                    var errorBody = await response.Content.ReadAsStringAsync();
                    return new AIConnectionTestResult
                    {
                        Success = false,
                        ProviderId = "aws_bedrock",
                        LatencyMs = (int)sw.ElapsedMilliseconds,
                        Error = $"AWS Bedrock returned {response.StatusCode}: {errorBody}"
                    };
                }

                var json = await response.Content.ReadAsStringAsync();
                var data = System.Text.Json.JsonSerializer.Deserialize<System.Text.Json.JsonElement>(json);
                var models = new List<string>();

                if (data.TryGetProperty("modelSummaries", out var summaries))
                {
                    foreach (var m in summaries.EnumerateArray())
                    {
                        if (m.TryGetProperty("modelId", out var modelId))
                            models.Add(modelId.GetString() ?? "");
                    }
                }

                return new AIConnectionTestResult
                {
                    Success = true,
                    ProviderId = "aws_bedrock",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    ModelsTested = models.Count > 0
                        ? new List<string> { models.FirstOrDefault(m => m.Contains("claude")) ?? models[0] }
                        : new List<string>(),
                    Details = new AIConnectionTestDetails
                    {
                        ModelsAvailable = models.Count > 0 ? models : new List<string>
                        {
                            "anthropic.claude-3-5-sonnet-20241022-v2:0",
                            "anthropic.claude-3-haiku-20240307-v1:0",
                            "amazon.titan-text-express-v1",
                            "meta.llama3-1-70b-instruct-v1:0"
                        },
                    }
                };
            }
            catch (Exception ex)
            {
                sw.Stop();
                _logger.LogError(ex, "AWS Bedrock connection test failed");
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "aws_bedrock",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"Connection test failed: {ex.Message}"
                };
            }
        }

        // ─── AWS SigV4 Helpers ──────────────────────────────────────

        private static string HashSHA256(byte[] data)
        {
            var hash = System.Security.Cryptography.SHA256.HashData(data);
            return Convert.ToHexString(hash).ToLowerInvariant();
        }

        private static byte[] HmacSHA256(byte[] key, string data)
        {
            using var hmac = new System.Security.Cryptography.HMACSHA256(key);
            return hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(data));
        }

        private static string HmacSHA256Hex(byte[] key, string data)
        {
            return Convert.ToHexString(HmacSHA256(key, data)).ToLowerInvariant();
        }

        private static byte[] GetSignatureKey(string secretKey, string dateStamp, string region, string service)
        {
            var kDate = HmacSHA256(System.Text.Encoding.UTF8.GetBytes("AWS4" + secretKey), dateStamp);
            var kRegion = HmacSHA256(kDate, region);
            var kService = HmacSHA256(kRegion, service);
            var kSigning = HmacSHA256(kService, "aws4_request");
            return kSigning;
        }

        private async Task<AIConnectionTestResult> TestAzureOpenAIAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            var client = _httpClientFactory.CreateClient();
            var endpoint = credentials["endpoint"].TrimEnd('/');
            var apiVersion = credentials.GetValueOrDefault("api_version", "2024-10-21");
            client.DefaultRequestHeaders.Add("api-key", credentials["api_key"]);

            var response = await client.GetAsync(
                $"{endpoint}/openai/models?api-version={apiVersion}");
            sw.Stop();

            if (!response.IsSuccessStatusCode)
            {
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "azure_openai",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"Azure OpenAI returned {response.StatusCode}"
                };
            }

            var json = await response.Content.ReadAsStringAsync();
            var data = JsonSerializer.Deserialize<JsonElement>(json);
            var models = new List<string>();
            if (data.TryGetProperty("data", out var modelArray))
            {
                foreach (var m in modelArray.EnumerateArray())
                {
                    if (m.TryGetProperty("id", out var id))
                        models.Add(id.GetString() ?? "");
                }
            }

            return new AIConnectionTestResult
            {
                Success = true,
                ProviderId = "azure_openai",
                LatencyMs = (int)sw.ElapsedMilliseconds,
                ModelsTested = models.Count > 0 ? new List<string> { models[0] } : new List<string>(),
                Details = new AIConnectionTestDetails { ModelsAvailable = models }
            };
        }

        private async Task<AIConnectionTestResult> TestGrokAsync(Dictionary<string, string> credentials, Stopwatch sw)
        {
            // xAI's Grok API is OpenAI-compatible, hosted at https://api.x.ai/v1
            var client = _httpClientFactory.CreateClient();
            client.DefaultRequestHeaders.Authorization =
                new System.Net.Http.Headers.AuthenticationHeaderValue("Bearer", credentials["api_key"]);

            // GET /v1/models — OpenAI-compatible models list endpoint
            var response = await client.GetAsync("https://api.x.ai/v1/models");
            sw.Stop();

            if (!response.IsSuccessStatusCode)
            {
                var errorBody = await response.Content.ReadAsStringAsync();
                return new AIConnectionTestResult
                {
                    Success = false,
                    ProviderId = "grok",
                    LatencyMs = (int)sw.ElapsedMilliseconds,
                    Error = $"xAI Grok API returned {response.StatusCode}: {errorBody}"
                };
            }

            var json = await response.Content.ReadAsStringAsync();
            var models = JsonSerializer.Deserialize<JsonElement>(json);
            var modelList = new List<string>();

            // Response shape matches OpenAI: { "data": [ { "id": "grok-3", ... }, ... ] }
            if (models.TryGetProperty("data", out var data))
            {
                foreach (var model in data.EnumerateArray())
                {
                    if (model.TryGetProperty("id", out var id))
                        modelList.Add(id.GetString() ?? "");
                }
            }

            return new AIConnectionTestResult
            {
                Success = true,
                ProviderId = "grok",
                LatencyMs = (int)sw.ElapsedMilliseconds,
                ModelsTested = new List<string> { "grok-3" },
                Details = new AIConnectionTestDetails
                {
                    ModelsAvailable = modelList.Count > 0 ? modelList : new List<string>
                    {
                        "grok-3", "grok-3-mini", "grok-3-fast", "grok-2", "grok-2-vision"
                    },
                    RateLimitInfo = response.Headers.Contains("x-ratelimit-remaining-requests")
                        ? $"{response.Headers.GetValues("x-ratelimit-remaining-requests")} remaining"
                        : null
                }
            };
        }
    }
}
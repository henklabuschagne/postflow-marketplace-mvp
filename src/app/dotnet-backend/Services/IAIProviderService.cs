using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public interface IAIProviderService
    {
        /// <summary>
        /// Test connection to an AI provider using the given credentials.
        /// Makes a lightweight API call (e.g., list models) to verify the key works.
        /// </summary>
        Task<AIConnectionTestResult> TestConnectionAsync(string providerId, Dictionary<string, string> credentials);

        /// <summary>
        /// Validate that the given credentials have the minimum required format.
        /// Does NOT make network calls.
        /// </summary>
        bool ValidateCredentialFormat(string providerId, Dictionary<string, string> credentials);
    }

    public class AIConnectionTestResult
    {
        public bool Success { get; set; }
        public string ProviderId { get; set; } = "";
        public DateTime TestedAt { get; set; } = DateTime.UtcNow;
        public int LatencyMs { get; set; }
        public List<string> ModelsTested { get; set; } = new();
        public string? Error { get; set; }
        public AIConnectionTestDetails? Details { get; set; }
    }

    public class AIConnectionTestDetails
    {
        public List<string> ModelsAvailable { get; set; } = new();
        public string? QuotaRemaining { get; set; }
        public string? RateLimitInfo { get; set; }
    }
}

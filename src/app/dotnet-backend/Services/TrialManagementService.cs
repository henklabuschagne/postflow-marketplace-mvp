using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public class TrialManagementService
    {
        private readonly string _connectionString;
        private readonly ILogger<TrialManagementService> _logger;
        private readonly EmailNotificationService _emailService;

        public TrialManagementService(
            IConfiguration configuration, 
            ILogger<TrialManagementService> logger,
            EmailNotificationService emailService)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _emailService = emailService;
        }

        public async Task<List<TrialExpirationInfo>> CheckExpiringTrials()
        {
            var expiringTrials = new List<TrialExpirationInfo>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        c.id as company_id,
                        c.name as company_name,
                        cs.trial_ends_at,
                        cs.tier,
                        u.email as owner_email,
                        u.full_name as owner_name,
                        DATEDIFF(DAY, GETUTCDATE(), cs.trial_ends_at) as days_remaining
                    FROM company_subscriptions cs
                    JOIN companies c ON c.id = cs.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    WHERE cs.is_trial = 1
                    AND cs.is_active = 1
                    AND cs.trial_ends_at IS NOT NULL
                    AND cs.trial_ends_at > GETUTCDATE()
                    AND DATEDIFF(DAY, GETUTCDATE(), cs.trial_ends_at) <= 14
                    ORDER BY cs.trial_ends_at ASC";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    var info = new TrialExpirationInfo
                    {
                        CompanyId = reader.GetGuid(0),
                        CompanyName = reader.GetString(1),
                        TrialEndsAt = reader.GetDateTime(2),
                        Tier = reader.GetString(3),
                        OwnerEmail = reader.GetString(4),
                        OwnerName = reader.GetString(5),
                        DaysRemaining = reader.GetInt32(6)
                    };

                    expiringTrials.Add(info);
                }

                return expiringTrials;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking expiring trials");
                throw;
            }
        }

        public async Task<List<ExpiredTrialInfo>> GetExpiredTrials()
        {
            var expiredTrials = new List<ExpiredTrialInfo>();

            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        c.id as company_id,
                        c.name as company_name,
                        cs.trial_ends_at,
                        u.email as owner_email,
                        u.full_name as owner_name
                    FROM company_subscriptions cs
                    JOIN companies c ON c.id = cs.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    WHERE cs.is_trial = 1
                    AND cs.is_active = 1
                    AND cs.trial_ends_at IS NOT NULL
                    AND cs.trial_ends_at <= GETUTCDATE()";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    var info = new ExpiredTrialInfo
                    {
                        CompanyId = reader.GetGuid(0),
                        CompanyName = reader.GetString(1),
                        TrialEndsAt = reader.GetDateTime(2),
                        OwnerEmail = reader.GetString(3),
                        OwnerName = reader.GetString(4)
                    };

                    expiredTrials.Add(info);
                }

                return expiredTrials;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting expired trials");
                throw;
            }
        }

        public async Task SendTrialExpirationNotifications()
        {
            try
            {
                var expiringTrials = await CheckExpiringTrials();

                if (expiringTrials.Count == 0)
                {
                    _logger.LogInformation("No trials expiring soon");
                    return;
                }

                foreach (var trial in expiringTrials)
                {
                    try
                    {
                        // Send notification based on days remaining
                        if (trial.DaysRemaining == 7 || trial.DaysRemaining == 3 || trial.DaysRemaining == 1)
                        {
                            await _emailService.SendTrialExpirationWarning(
                                trial.OwnerEmail,
                                trial.OwnerName,
                                trial.CompanyName,
                                trial.DaysRemaining
                            );

                            _logger.LogInformation(
                                "Sent trial expiration warning to {Email} for company {Company} ({Days} days remaining)",
                                trial.OwnerEmail, trial.CompanyName, trial.DaysRemaining
                            );
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to send trial expiration warning for company {Company}", trial.CompanyName);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending trial expiration notifications");
                // Don't re-throw to prevent background job from crashing
            }
        }

        public async Task ProcessExpiredTrials()
        {
            try
            {
                var expiredTrials = await GetExpiredTrials();

                if (expiredTrials.Count == 0)
                {
                    _logger.LogInformation("No expired trials to process");
                    return;
                }

                foreach (var trial in expiredTrials)
                {
                    try
                    {
                        await DeactivateExpiredTrial(trial.CompanyId);

                        await _emailService.SendTrialExpiredNotification(
                            trial.OwnerEmail,
                            trial.OwnerName,
                            trial.CompanyName
                        );

                        _logger.LogInformation(
                            "Deactivated expired trial for company {Company}",
                            trial.CompanyName
                        );
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to process expired trial for company {Company}", trial.CompanyName);
                    }
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing expired trials");
                // Don't re-throw to prevent background job from crashing
            }
        }

        public async Task DeactivateExpiredTrial(Guid companyId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE company_subscriptions
                    SET is_active = 0,
                        updated_at = GETUTCDATE()
                    WHERE company_id = @companyId
                    AND is_trial = 1
                    AND trial_ends_at <= GETUTCDATE()";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await cmd.ExecuteNonQueryAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error deactivating expired trial for company {CompanyId}", companyId);
                throw;
            }
        }

        public async Task ExtendTrial(Guid companyId, int additionalDays)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // BL-011 fix: validate trial state — only extend if trial_ends_at exists and subscription is active
                var query = @"
                    UPDATE company_subscriptions
                    SET trial_ends_at = DATEADD(DAY, @additionalDays, trial_ends_at),
                        updated_at = GETUTCDATE()
                    WHERE company_id = @companyId
                    AND is_trial = 1
                    AND is_active = 1
                    AND trial_ends_at IS NOT NULL";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("additionalDays", additionalDays);

                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("Extended trial for company {CompanyId} by {Days} days", companyId, additionalDays);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error extending trial for company {CompanyId}", companyId);
                throw;
            }
        }
    }

    public class TrialExpirationInfo
    {
        public Guid CompanyId { get; set; }
        public string CompanyName { get; set; }
        public DateTime TrialEndsAt { get; set; }
        public string Tier { get; set; }
        public string OwnerEmail { get; set; }
        public string OwnerName { get; set; }
        public int DaysRemaining { get; set; }
    }

    public class ExpiredTrialInfo
    {
        public Guid CompanyId { get; set; }
        public string CompanyName { get; set; }
        public DateTime TrialEndsAt { get; set; }
        public string OwnerEmail { get; set; }
        public string OwnerName { get; set; }
    }
}
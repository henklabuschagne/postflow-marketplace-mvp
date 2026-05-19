using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public class BillingAutomationService
    {
        private readonly string _connectionString;
        private readonly ILogger<BillingAutomationService> _logger;
        private readonly EmailNotificationService _emailService;

        public BillingAutomationService(
            IConfiguration configuration,
            ILogger<BillingAutomationService> logger,
            EmailNotificationService emailService)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _emailService = emailService;
        }

        public async Task GenerateMonthlyInvoices()
        {
            try
            {
                _logger.LogInformation("Starting monthly invoice generation...");

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Find all active non-trial subscriptions that need invoices
                var query = @"
                    SELECT 
                        cs.company_id,
                        cs.id as subscription_id,
                        cs.tier,
                        cs.billing_period,
                        c.name as company_name,
                        u.email as owner_email,
                        u.full_name as owner_name,
                        pt.price_monthly,
                        pt.price_yearly
                    FROM company_subscriptions cs
                    JOIN companies c ON c.id = cs.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.is_active = 1
                    AND cs.is_trial = 0
                    AND cs.auto_renew = 1
                    AND (
                        cs.subscription_ends_at IS NULL
                        OR cs.subscription_ends_at <= DATEADD(DAY, 7, GETUTCDATE())
                    )";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                var subscriptions = new List<SubscriptionForInvoicing>();
                while (await reader.ReadAsync())
                {
                    subscriptions.Add(new SubscriptionForInvoicing
                    {
                        CompanyId = reader.GetGuid(0),
                        SubscriptionId = reader.GetGuid(1),
                        Tier = reader.GetString(2),
                        BillingPeriod = reader.GetString(3),
                        CompanyName = reader.GetString(4),
                        OwnerEmail = reader.GetString(5),
                        OwnerName = reader.GetString(6),
                        PriceMonthly = reader.GetDecimal(7),
                        PriceYearly = reader.GetDecimal(8)
                    });
                }

                await reader.CloseAsync();

                _logger.LogInformation("Found {Count} subscriptions to invoice", subscriptions.Count);

                if (subscriptions.Count == 0)
                {
                    _logger.LogInformation("No subscriptions require invoicing at this time");
                    return;
                }

                foreach (var sub in subscriptions)
                {
                    try
                    {
                        await GenerateInvoiceForSubscription(conn, sub);
                        _logger.LogInformation("Generated invoice for company {CompanyName}", sub.CompanyName);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to generate invoice for company {CompanyName}", sub.CompanyName);
                    }
                }

                _logger.LogInformation("Monthly invoice generation completed");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error during monthly invoice generation");
                // Don't re-throw to prevent background job from crashing
            }
        }

        private async Task GenerateInvoiceForSubscription(SqlConnection conn, SubscriptionForInvoicing sub)
        {
            var now = DateTime.UtcNow;
            var periodStart = now;
            var periodEnd = sub.BillingPeriod == "yearly" 
                ? now.AddYears(1) 
                : now.AddMonths(1);

            var amount = sub.BillingPeriod == "yearly" 
                ? sub.PriceYearly 
                : sub.PriceMonthly;

            // SUB-013 fix: idempotency check — skip if an invoice already exists for this period
            var idempotencyCheck = @"
                SELECT COUNT(*) FROM invoices
                WHERE company_id = @companyId
                AND billing_period_end > GETUTCDATE()
                AND status IN ('pending', 'paid')";
            await using var idempCmd = new SqlCommand(idempotencyCheck, conn);
            idempCmd.Parameters.AddWithValue("companyId", sub.CompanyId);
            var existingCount = Convert.ToInt32(await idempCmd.ExecuteScalarAsync());
            if (existingCount > 0)
            {
                _logger.LogInformation("Skipping invoice for company {CompanyName} — active-period invoice already exists", sub.CompanyName);
                return;
            }

            // BL-020 fix: inline INSERT instead of non-existent stored procedure
            var invoiceId = Guid.NewGuid();
            var invoiceNumber = $"INV-{now:yyyyMMdd}-{invoiceId.ToString("N").Substring(0, 6).ToUpper()}";
            var lineItemsJson = Newtonsoft.Json.JsonConvert.SerializeObject(new[]
            {
                new { description = $"{sub.Tier} plan ({sub.BillingPeriod})", amount = amount, quantity = 1 }
            });

            var insertQuery = @"
                INSERT INTO invoices (
                    id, company_id, invoice_number, total_amount, tax_amount, currency,
                    status, due_date, line_items, billing_period_start, billing_period_end,
                    created_at, updated_at
                ) VALUES (
                    @invoiceId, @companyId, @invoiceNumber, @amount, 0, 'USD',
                    'pending', @dueDate, @lineItems, @periodStart, @periodEnd,
                    GETUTCDATE(), GETUTCDATE()
                );

                -- Extend subscription period
                UPDATE company_subscriptions SET
                    subscription_starts_at = @periodStart,
                    subscription_ends_at = @periodEnd,
                    updated_at = GETUTCDATE()
                WHERE company_id = @companyId AND is_active = 1";

            await using var cmd = new SqlCommand(insertQuery, conn);
            cmd.Parameters.AddWithValue("invoiceId", invoiceId);
            cmd.Parameters.AddWithValue("companyId", sub.CompanyId);
            cmd.Parameters.AddWithValue("invoiceNumber", invoiceNumber);
            cmd.Parameters.AddWithValue("amount", amount);
            cmd.Parameters.AddWithValue("dueDate", now.AddDays(30));
            cmd.Parameters.AddWithValue("lineItems", lineItemsJson);
            cmd.Parameters.AddWithValue("periodStart", periodStart);
            cmd.Parameters.AddWithValue("periodEnd", periodEnd);

            await cmd.ExecuteNonQueryAsync();

            // SUB-005 fix: removed variable-shadowing redeclaration of invoiceNumber
            // Send invoice email using already-known values
            await _emailService.SendInvoiceGenerated(
                sub.OwnerEmail,
                sub.OwnerName,
                invoiceNumber,
                amount,
                now.AddDays(30)
            );
        }

        /// <summary>
        /// BL-014 fix: Deactivate paid subscriptions where auto_renew = 0
        /// and subscription_ends_at has passed.
        /// </summary>
        public async Task ProcessExpiredSubscriptions()
        {
            try
            {
                _logger.LogInformation("Processing expired paid subscriptions...");

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    UPDATE company_subscriptions
                    SET is_active = 0,
                        updated_at = GETUTCDATE()
                    WHERE is_active = 1
                      AND is_trial = 0
                      AND auto_renew = 0
                      AND subscription_ends_at IS NOT NULL
                      AND subscription_ends_at <= GETUTCDATE()";

                await using var cmd = new SqlCommand(query, conn);
                var rows = await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("Deactivated {Count} expired paid subscriptions", rows);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing expired subscriptions");
            }
        }

        public async Task CheckOverdueInvoices()
        {
            try
            {
                _logger.LogInformation("Checking for overdue invoices...");

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // BL-020 fix: use EXEC syntax for stored procedure
                await using var cmd = new SqlCommand("check_overdue_invoices", conn);
                cmd.CommandType = System.Data.CommandType.StoredProcedure;
                await cmd.ExecuteNonQueryAsync();

                // Get newly overdue invoices to send notifications
                var overdueQuery = @"
                    SELECT 
                        i.id,
                        i.invoice_number,
                        i.total_amount,
                        i.due_date,
                        c.name as company_name,
                        u.email as owner_email,
                        u.full_name as owner_name,
                        DATEDIFF(DAY, i.due_date, GETUTCDATE()) as days_overdue
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    WHERE i.status = 'overdue'
                    AND i.due_date >= DATEADD(DAY, -1, GETUTCDATE())";

                await using var overdueCmd = new SqlCommand(overdueQuery, conn);
                await using var reader = await overdueCmd.ExecuteReaderAsync();

                int count = 0;
                while (await reader.ReadAsync())
                {
                    try
                    {
                        var ownerEmail = reader.GetString(5);
                        var ownerName = reader.GetString(6);
                        var invoiceNumber = reader.GetString(1);
                        var amount = reader.GetDecimal(2);
                        var dueDate = reader.GetDateTime(3);
                        var daysOverdue = reader.GetInt32(7);

                        await _emailService.SendPaymentReminder(
                            ownerEmail,
                            ownerName,
                            invoiceNumber,
                            amount,
                            dueDate,
                            daysOverdue
                        );

                        count++;
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to send overdue notification for invoice");
                    }
                }

                _logger.LogInformation("Sent {Count} overdue payment notifications", count);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking overdue invoices");
                // Don't re-throw to prevent background job from crashing
            }
        }

        public async Task SendPaymentReminders()
        {
            try
            {
                _logger.LogInformation("Sending payment reminders...");

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get invoices due in 7 days
                var query = @"
                    SELECT 
                        i.invoice_number,
                        i.total_amount,
                        i.due_date,
                        u.email as owner_email,
                        u.full_name as owner_name
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    WHERE i.status = 'pending'
                    AND i.due_date BETWEEN GETUTCDATE() AND DATEADD(DAY, 7, GETUTCDATE())
                    AND CAST(i.due_date AS DATE) = CAST(DATEADD(DAY, 7, GETUTCDATE()) AS DATE)";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();

                int count = 0;
                while (await reader.ReadAsync())
                {
                    try
                    {
                        var invoiceNumber = reader.GetString(0);
                        var amount = reader.GetDecimal(1);
                        var dueDate = reader.GetDateTime(2);
                        var ownerEmail = reader.GetString(3);
                        var ownerName = reader.GetString(4);

                        await _emailService.SendPaymentReminder(
                            ownerEmail,
                            ownerName,
                            invoiceNumber,
                            amount,
                            dueDate,
                            0
                        );

                        count++;
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Failed to send payment reminder");
                    }
                }

                _logger.LogInformation("Sent {Count} payment reminders", count);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending payment reminders");
                // Don't re-throw to prevent background job from crashing
            }
        }

        public async Task UpdatePlatformStats()
        {
            try
            {
                _logger.LogInformation("Updating platform revenue stats...");

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Check if there are any companies first
                var checkQuery = "SELECT COUNT(*) FROM companies";
                await using var checkCmd = new SqlCommand(checkQuery, conn);
                var companyCount = (int)await checkCmd.ExecuteScalarAsync();

                if (companyCount == 0)
                {
                    _logger.LogInformation("No companies found, skipping platform stats update");
                    return;
                }

                // Execute stored procedure (not a function in SQL Server)
                await using var cmd = new SqlCommand("update_platform_revenue_stats", conn);
                cmd.CommandType = System.Data.CommandType.StoredProcedure;
                await cmd.ExecuteNonQueryAsync();

                _logger.LogInformation("Platform stats updated successfully");
            }
            catch (SqlException sqlEx) when (sqlEx.Number == 50000 && sqlEx.Message.Contains("Tenant or user not found"))
            {
                _logger.LogWarning("Skipping platform stats update: No tenants or users found yet");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating platform stats");
                // Don't re-throw to prevent background job from crashing
            }
        }
    }

    public class SubscriptionForInvoicing
    {
        public Guid CompanyId { get; set; }
        public Guid SubscriptionId { get; set; }
        public string Tier { get; set; }
        public string BillingPeriod { get; set; }
        public string CompanyName { get; set; }
        public string OwnerEmail { get; set; }
        public string OwnerName { get; set; }
        public decimal PriceMonthly { get; set; }
        public decimal PriceYearly { get; set; }
    }
}
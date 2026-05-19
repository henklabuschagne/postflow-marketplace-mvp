using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using Newtonsoft.Json;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/billing")]
    public class BillingController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<BillingController> _logger;

        public BillingController(IConfiguration configuration, ILogger<BillingController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
        }

        // GET: api/billing/status
        [HttpGet("status")]
        public async Task<ActionResult<BillingStatusDto>> GetStatus()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var status = await GetBillingStatus(conn, companyId);
                if (status == null)
                {
                    return NotFound(new { error = "No subscription found for this company" });
                }
                return Ok(status);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching billing status");
                return StatusCode(500, new { error = "Failed to fetch billing status" });
            }
        }

        // GET: api/billing/usage
        [HttpGet("usage")]
        public async Task<ActionResult<UsageDto>> GetUsage()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var usage = await GetUsageStats(conn, companyId);
                return Ok(usage);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching usage stats");
                return StatusCode(500, new { error = "Failed to fetch usage stats" });
            }
        }

        // GET: api/billing/invoices
        [HttpGet("invoices")]
        public async Task<ActionResult<List<InvoiceDto>>> GetInvoices()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var query = @"
                    SELECT * FROM invoices 
                    WHERE company_id = @companyId 
                    ORDER BY created_at DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                var invoices = new List<InvoiceDto>();
                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    var lineItemsJson = reader["line_items"]?.ToString();
                    var lineItems = !string.IsNullOrEmpty(lineItemsJson)
                        ? JsonConvert.DeserializeObject<List<InvoiceLineItemDto>>(lineItemsJson)
                        : new List<InvoiceLineItemDto>();

                    invoices.Add(new InvoiceDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        CompanyId = reader.GetGuid(reader.GetOrdinal("company_id")),
                        InvoiceNumber = reader.GetString(reader.GetOrdinal("invoice_number")),
                        Amount = reader.GetDecimal(reader.GetOrdinal("total_amount")),
                        Currency = reader.GetString(reader.GetOrdinal("currency")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        DueDate = reader.GetDateTime(reader.GetOrdinal("due_date")),
                        PaidAt = reader.IsDBNull(reader.GetOrdinal("paid_at")) ? null : reader.GetDateTime(reader.GetOrdinal("paid_at")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        LineItems = lineItems
                    });
                }

                return Ok(invoices);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching invoices");
                return StatusCode(500, new { error = "Failed to fetch invoices" });
            }
        }

        // GET: api/billing/invoices/{id}
        [HttpGet("invoices/{id}")]
        public async Task<ActionResult<InvoiceDto>> GetInvoice(Guid id)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);

                var query = "SELECT * FROM invoices WHERE id = @id AND company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Invoice not found" });
                }

                var lineItemsJson = reader["line_items"]?.ToString();
                var lineItems = !string.IsNullOrEmpty(lineItemsJson)
                    ? JsonConvert.DeserializeObject<List<InvoiceLineItemDto>>(lineItemsJson)
                    : new List<InvoiceLineItemDto>();

                var invoice = new InvoiceDto
                {
                    Id = reader.GetGuid(reader.GetOrdinal("id")),
                    CompanyId = reader.GetGuid(reader.GetOrdinal("company_id")),
                    InvoiceNumber = reader.GetString(reader.GetOrdinal("invoice_number")),
                    Amount = reader.GetDecimal(reader.GetOrdinal("total_amount")),
                    Currency = reader.GetString(reader.GetOrdinal("currency")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    DueDate = reader.GetDateTime(reader.GetOrdinal("due_date")),
                    PaidAt = reader.IsDBNull(reader.GetOrdinal("paid_at")) ? null : reader.GetDateTime(reader.GetOrdinal("paid_at")),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    LineItems = lineItems
                };

                return Ok(invoice);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, $"Error fetching invoice {id}");
                return StatusCode(500, new { error = "Failed to fetch invoice" });
            }
        }

        // POST: api/billing/upgrade
        [HttpPost("upgrade")]
        public async Task<ActionResult> UpgradeSubscription([FromBody] UpgradeSubscriptionDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // BL-017 fix: only owner or admin can manage billing
                var roleCheckQuery = "SELECT global_role FROM users WHERE id = @uid";
                await using var roleCmd = new SqlCommand(roleCheckQuery, conn);
                roleCmd.Parameters.AddWithValue("uid", userId);
                var userRole = await roleCmd.ExecuteScalarAsync() as string;
                if (userRole != "super_admin" && userRole != "admin" && userRole != "owner")
                {
                    return Forbid();
                }

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // 1. Fetch current subscription to calculate proration
                var currentSubQuery = @"
                    SELECT cs.tier, cs.billing_period, cs.is_trial, cs.subscription_starts_at,
                           cs.subscription_ends_at, pt.price_monthly, pt.price_yearly
                    FROM company_subscriptions cs
                    INNER JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.company_id = @companyId2";
                await using var subCmd = new SqlCommand(currentSubQuery, conn);
                subCmd.Parameters.AddWithValue("companyId2", companyId);

                string currentTier = "free";
                decimal currentPrice = 0;
                DateTime? currentPeriodStart = null;
                DateTime? currentPeriodEnd = null;
                bool wasTrial = false;

                await using (var subReader = await subCmd.ExecuteReaderAsync())
                {
                    if (await subReader.ReadAsync())
                    {
                        currentTier = subReader.GetString(subReader.GetOrdinal("tier"));
                        var curBillingPeriod = subReader.GetString(subReader.GetOrdinal("billing_period"));
                        wasTrial = subReader.GetBoolean(subReader.GetOrdinal("is_trial"));
                        currentPeriodStart = subReader.IsDBNull(subReader.GetOrdinal("subscription_starts_at"))
                            ? null : subReader.GetDateTime(subReader.GetOrdinal("subscription_starts_at"));
                        currentPeriodEnd = subReader.IsDBNull(subReader.GetOrdinal("subscription_ends_at"))
                            ? null : subReader.GetDateTime(subReader.GetOrdinal("subscription_ends_at"));
                        currentPrice = curBillingPeriod == "yearly"
                            ? subReader.GetDecimal(subReader.GetOrdinal("price_yearly"))
                            : subReader.GetDecimal(subReader.GetOrdinal("price_monthly"));
                    }
                }

                // BL-010 fix: validate that the new tier is an upgrade (not a downgrade)
                var tierOrder = new Dictionary<string, int>
                {
                    { "trial", 0 }, { "per_project", 1 }, { "professional", 2 }, { "enterprise", 3 }
                };
                // ADV-004 fix: Reject any tier not in the known whitelist
                if (!tierOrder.ContainsKey(dto.NewTier))
                {
                    return BadRequest(new { error = $"Invalid tier '{dto.NewTier}'. Valid tiers: {string.Join(", ", tierOrder.Keys)}" });
                }
                if (!tierOrder.ContainsKey(currentTier))
                {
                    // Current tier is unrecognized — data integrity issue; block upgrade
                    return BadRequest(new { error = "Current subscription tier is unrecognized. Please contact support." });
                }
                if (tierOrder[dto.NewTier] < tierOrder[currentTier])
                {
                    return BadRequest(new { error = $"Cannot downgrade from '{currentTier}' to '{dto.NewTier}' via upgrade endpoint. Use the downgrade endpoint instead." });
                }
                if (currentTier == dto.NewTier && !wasTrial)
                {
                    return BadRequest(new { error = "Already on the requested tier" });
                }

                // 2. Get new tier pricing
                var newTierQuery = "SELECT price_monthly, price_yearly FROM pricing_tiers WHERE tier = @newTier";
                await using var newTierCmd = new SqlCommand(newTierQuery, conn);
                newTierCmd.Parameters.AddWithValue("newTier", dto.NewTier);
                decimal newPrice = 0;
                await using (var tierReader = await newTierCmd.ExecuteReaderAsync())
                {
                    if (await tierReader.ReadAsync())
                    {
                        newPrice = dto.BillingPeriod == "yearly"
                            ? tierReader.GetDecimal(tierReader.GetOrdinal("price_yearly"))
                            : tierReader.GetDecimal(tierReader.GetOrdinal("price_monthly"));
                    }
                    else
                    {
                        return BadRequest(new { error = $"Pricing tier '{dto.NewTier}' not found" });
                    }
                }

                // 3. Calculate prorated credit and charge
                decimal proratedCredit = 0;
                if (!wasTrial && currentPeriodStart.HasValue && currentPeriodEnd.HasValue)
                {
                    var totalDays = (currentPeriodEnd.Value - currentPeriodStart.Value).TotalDays;
                    var remainingDays = Math.Max(0, (currentPeriodEnd.Value - DateTime.UtcNow).TotalDays);
                    if (totalDays > 0)
                    {
                        proratedCredit = currentPrice * (decimal)(remainingDays / totalDays);
                    }
                }

                var proratedCharge = Math.Max(0, newPrice - proratedCredit);
                var now = DateTime.UtcNow;
                var newPeriodEnd = dto.BillingPeriod == "yearly" ? now.AddYears(1) : now.AddMonths(1);

                // SPA-003 fix: Wrap invoice creation + subscription update in a transaction
                // to prevent double-billing from concurrent upgrade requests
                await using var upgradeTransaction = conn.BeginTransaction();

                try
                {
                    // 4. Create a prorated invoice
                    var invoiceId = Guid.NewGuid();
                    var invoiceNumber = $"INV-UPG-{now:yyyyMMdd}-{invoiceId.ToString("N").Substring(0, 6).ToUpper()}";
                    var lineItemsJson = JsonConvert.SerializeObject(new object[]
                    {
                        new { description = $"Upgrade: {currentTier} -> {dto.NewTier} ({dto.BillingPeriod})", amount = newPrice, quantity = 1 },
                        new { description = $"Prorated credit for remaining {currentTier} period", amount = -proratedCredit, quantity = 1 }
                    });

                    var invoiceInsert = @"
                        INSERT INTO invoices (id, company_id, invoice_number, total_amount, currency, status, due_date, line_items, created_at)
                        VALUES (@invoiceId, @invCompanyId, @invoiceNumber, @amount, 'USD', 'pending', @dueDate, @lineItems, GETUTCDATE())";
                    await using var invCmd = new SqlCommand(invoiceInsert, conn, upgradeTransaction);
                    invCmd.Parameters.AddWithValue("invoiceId", invoiceId);
                    invCmd.Parameters.AddWithValue("invCompanyId", companyId);
                    invCmd.Parameters.AddWithValue("invoiceNumber", invoiceNumber);
                    invCmd.Parameters.AddWithValue("amount", proratedCharge);
                    invCmd.Parameters.AddWithValue("dueDate", now.AddDays(7));
                    invCmd.Parameters.AddWithValue("lineItems", lineItemsJson);
                    await invCmd.ExecuteNonQueryAsync();

                    // 5. Update subscription to new tier (with optimistic concurrency check on current tier)
                    var updateQuery = @"
                        UPDATE company_subscriptions SET
                            tier = @tier,
                            billing_period = @billingPeriod,
                            is_trial = 0,
                            is_active = 1,
                            subscription_starts_at = GETUTCDATE(),
                            subscription_ends_at = @periodEnd,
                            auto_renew = 1
                        WHERE company_id = @companyId AND tier = @currentTier";

                    await using var cmd = new SqlCommand(updateQuery, conn, upgradeTransaction);
                    cmd.Parameters.AddWithValue("tier", dto.NewTier);
                    cmd.Parameters.AddWithValue("billingPeriod", dto.BillingPeriod);
                    cmd.Parameters.AddWithValue("companyId", companyId);
                    cmd.Parameters.AddWithValue("periodEnd", newPeriodEnd);
                    cmd.Parameters.AddWithValue("currentTier", currentTier);

                    var upgradeRows = await cmd.ExecuteNonQueryAsync();
                    if (upgradeRows == 0)
                    {
                        await upgradeTransaction.RollbackAsync();
                        return Conflict(new { error = "Subscription was modified by another request. Please try again." });
                    }

                    await upgradeTransaction.CommitAsync();

                    _logger.LogInformation("Subscription upgraded for company {CompanyId}: {OldTier} -> {NewTier}, prorated charge: {Charge}",
                        companyId, currentTier, dto.NewTier, proratedCharge);

                    return Ok(new
                    {
                        message = "Subscription upgraded successfully",
                        previousTier = currentTier,
                        newTier = dto.NewTier,
                        billingPeriod = dto.BillingPeriod,
                        proratedCredit = Math.Round(proratedCredit, 2),
                        proratedCharge = Math.Round(proratedCharge, 2),
                        invoiceId,
                        invoiceNumber,
                        newPeriodEnd
                    });
                }
                catch
                {
                    await upgradeTransaction.RollbackAsync();
                    throw;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error upgrading subscription");
                // SPA-004 fix: strip exception details
                return StatusCode(500, new { error = "Failed to upgrade subscription" });
            }
        }

        // POST: api/billing/cancel
        [HttpPost("cancel")]
        public async Task<ActionResult> CancelSubscription()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // BL-017 fix: only owner or admin can cancel subscriptions
                var cancelRoleQuery = "SELECT global_role FROM users WHERE id = @uid";
                await using var cancelRoleCmd = new SqlCommand(cancelRoleQuery, conn);
                cancelRoleCmd.Parameters.AddWithValue("uid", userId);
                var cancelUserRole = await cancelRoleCmd.ExecuteScalarAsync() as string;
                if (cancelUserRole != "super_admin" && cancelUserRole != "admin" && cancelUserRole != "owner")
                {
                    return Forbid();
                }

                // MT-003 fix: Use TenantGuard.GetVerifiedCompanyIdAsync for JWT cross-validation
                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // Grace period: disable auto-renew but keep is_active = 1 until subscription_ends_at.
                // A background job (BillingBackgroundJob) will deactivate expired subscriptions.
                var updateQuery = @"
                    UPDATE company_subscriptions SET
                        auto_renew = 0,
                        updated_at = GETUTCDATE()
                    WHERE company_id = @companyId AND is_active = 1";

                await using var cmd = new SqlCommand(updateQuery, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                var rowsAffected = await cmd.ExecuteNonQueryAsync();
                if (rowsAffected == 0)
                {
                    return NotFound(new { error = "No active subscription found" });
                }

                // Fetch the subscription_ends_at so we can inform the user
                var endDateQuery = "SELECT subscription_ends_at FROM company_subscriptions WHERE company_id = @cid AND is_active = 1";
                await using var endCmd = new SqlCommand(endDateQuery, conn);
                endCmd.Parameters.AddWithValue("cid", companyId);
                var endDateResult = await endCmd.ExecuteScalarAsync();
                var accessEndsAt = endDateResult != null && endDateResult != DBNull.Value
                    ? (DateTime?)endDateResult
                    : null;

                _logger.LogInformation("Subscription cancellation scheduled for company {CompanyId}, access ends at {EndDate}",
                    companyId, accessEndsAt);

                return Ok(new
                {
                    message = "Subscription cancelled. You will retain access until the end of your current billing period.",
                    accessEndsAt,
                    autoRenew = false
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error cancelling subscription");
                return StatusCode(500, new { error = "Failed to cancel subscription" });
            }
        }

        // POST: api/billing/downgrade — SUB-008 / BILL-003 fix
        [HttpPost("downgrade")]
        public async Task<ActionResult> DowngradeSubscription([FromBody] UpgradeSubscriptionDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Only owner or admin can manage billing
                var roleCheckQuery = "SELECT global_role FROM users WHERE id = @uid";
                await using var roleCmd = new SqlCommand(roleCheckQuery, conn);
                roleCmd.Parameters.AddWithValue("uid", userId);
                var userRole = await roleCmd.ExecuteScalarAsync() as string;
                if (userRole != "super_admin" && userRole != "admin" && userRole != "owner")
                {
                    return Forbid();
                }

                var companyId = await TenantGuard.GetVerifiedCompanyIdAsync(conn, userId, HttpContext);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // Fetch current subscription
                var currentSubQuery = @"
                    SELECT cs.tier, cs.billing_period, cs.is_trial, cs.subscription_ends_at
                    FROM company_subscriptions cs
                    WHERE cs.company_id = @companyId AND cs.is_active = 1";
                await using var subCmd = new SqlCommand(currentSubQuery, conn);
                subCmd.Parameters.AddWithValue("companyId", companyId);

                string currentTier = "free";
                DateTime? currentPeriodEnd = null;

                await using (var subReader = await subCmd.ExecuteReaderAsync())
                {
                    if (await subReader.ReadAsync())
                    {
                        currentTier = subReader.GetString(subReader.GetOrdinal("tier"));
                        currentPeriodEnd = subReader.IsDBNull(subReader.GetOrdinal("subscription_ends_at"))
                            ? null : subReader.GetDateTime(subReader.GetOrdinal("subscription_ends_at"));
                    }
                    else
                    {
                        return NotFound(new { error = "No active subscription found" });
                    }
                }

                // Validate tier ordering (must be a downgrade)
                var tierOrder = new Dictionary<string, int>
                {
                    { "trial", 0 }, { "per_project", 1 }, { "professional", 2 }, { "enterprise", 3 }
                };
                if (!tierOrder.ContainsKey(dto.NewTier))
                {
                    return BadRequest(new { error = $"Invalid tier '{dto.NewTier}'. Valid tiers: {string.Join(", ", tierOrder.Keys)}" });
                }
                if (!tierOrder.ContainsKey(currentTier))
                {
                    return BadRequest(new { error = "Current subscription tier is unrecognized. Please contact support." });
                }
                if (tierOrder[dto.NewTier] >= tierOrder[currentTier])
                {
                    return BadRequest(new { error = $"Cannot downgrade from '{currentTier}' to '{dto.NewTier}'. Use the upgrade endpoint for tier increases." });
                }

                // Downgrade takes effect at end of current billing period (no proration credit)
                var effectiveAt = currentPeriodEnd ?? DateTime.UtcNow;
                var billingPeriod = dto.BillingPeriod ?? "monthly";

                await using var downgradeTransaction = conn.BeginTransaction();
                try
                {
                    // Schedule the downgrade: update tier but keep current period active
                    var updateQuery = @"
                        UPDATE company_subscriptions SET
                            tier = @newTier,
                            billing_period = @billingPeriod,
                            is_trial = 0,
                            auto_renew = 1,
                            updated_at = GETUTCDATE()
                        WHERE company_id = @companyId AND tier = @currentTier AND is_active = 1";

                    await using var cmd = new SqlCommand(updateQuery, conn, downgradeTransaction);
                    cmd.Parameters.AddWithValue("newTier", dto.NewTier);
                    cmd.Parameters.AddWithValue("billingPeriod", billingPeriod);
                    cmd.Parameters.AddWithValue("companyId", companyId);
                    cmd.Parameters.AddWithValue("currentTier", currentTier);

                    var rows = await cmd.ExecuteNonQueryAsync();
                    if (rows == 0)
                    {
                        await downgradeTransaction.RollbackAsync();
                        return Conflict(new { error = "Subscription was modified by another request. Please try again." });
                    }

                    await downgradeTransaction.CommitAsync();

                    _logger.LogInformation("Subscription downgraded for company {CompanyId}: {OldTier} -> {NewTier}",
                        companyId, currentTier, dto.NewTier);

                    return Ok(new
                    {
                        message = "Subscription downgraded successfully",
                        previousTier = currentTier,
                        newTier = dto.NewTier,
                        billingPeriod,
                        effectiveAt
                    });
                }
                catch
                {
                    await downgradeTransaction.RollbackAsync();
                    throw;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error downgrading subscription");
                return StatusCode(500, new { error = "Failed to downgrade subscription" });
            }
        }

        // Helper methods
        private async Task<BillingStatusDto> GetBillingStatus(SqlConnection conn, Guid companyId)
        {
            var query = @"
                SELECT 
                    cs.*,
                    pt.tier, pt.name, pt.price_monthly, pt.price_yearly, 
                    pt.max_projects, pt.max_users, pt.max_storage_gb, pt.features,
                    pt.trial_days
                FROM company_subscriptions cs
                INNER JOIN pricing_tiers pt ON pt.tier = cs.tier
                WHERE cs.company_id = @companyId";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);

            await using var reader = await cmd.ExecuteReaderAsync();
            if (!await reader.ReadAsync())
            {
                return null;
            }

            var featuresJson = reader["features"]?.ToString();
            var features = !string.IsNullOrEmpty(featuresJson)
                ? JsonConvert.DeserializeObject<Dictionary<string, bool>>(featuresJson)
                : new Dictionary<string, bool>();

            var subscription = new SubscriptionDto
            {
                Id = reader.GetGuid(reader.GetOrdinal("id")),
                CompanyId = reader.GetGuid(reader.GetOrdinal("company_id")),
                Tier = reader.GetString(reader.GetOrdinal("tier")),
                BillingPeriod = reader.GetString(reader.GetOrdinal("billing_period")),
                IsActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
                IsTrial = reader.GetBoolean(reader.GetOrdinal("is_trial")),
                TrialEndsAt = reader.IsDBNull(reader.GetOrdinal("trial_ends_at")) ? null : reader.GetDateTime(reader.GetOrdinal("trial_ends_at")),
                  SubscriptionStartsAt = reader.IsDBNull(reader.GetOrdinal("subscription_starts_at")) ? null : reader.GetDateTime(reader.GetOrdinal("subscription_starts_at")),
                SubscriptionEndsAt = reader.IsDBNull(reader.GetOrdinal("subscription_ends_at")) ? null : reader.GetDateTime(reader.GetOrdinal("subscription_ends_at")),
                AutoRenew = reader.GetBoolean(reader.GetOrdinal("auto_renew")),
                PaymentMethod = reader.IsDBNull(reader.GetOrdinal("payment_method")) ? null : reader.GetString(reader.GetOrdinal("payment_method")),
                CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
            };

            // Determine which price to use based on billing period
            var price = subscription.BillingPeriod == "yearly" 
                ? reader.GetDecimal(reader.GetOrdinal("price_yearly"))
                : reader.GetDecimal(reader.GetOrdinal("price_monthly"));

            var limits = new PricingTierLimitsDto
            {
                Tier = reader.GetString(reader.GetOrdinal("tier")),
                Name = reader.GetString(reader.GetOrdinal("name")),
                Price = price,
                MaxProjects = reader.IsDBNull(reader.GetOrdinal("max_projects")) ? null : reader.GetInt32(reader.GetOrdinal("max_projects")),
                MaxUsers = reader.IsDBNull(reader.GetOrdinal("max_users")) ? null : reader.GetInt32(reader.GetOrdinal("max_users")),
                StorageGB = reader.IsDBNull(reader.GetOrdinal("max_storage_gb")) ? null : reader.GetInt32(reader.GetOrdinal("max_storage_gb")),
                // BL-013 fix: read trial_days from pricing_tiers instead of hardcoding
                TrialDays = reader.IsDBNull(reader.GetOrdinal("trial_days")) ? 14 : reader.GetInt32(reader.GetOrdinal("trial_days")),
                Features = features
            };

            await reader.CloseAsync();

            var usage = await GetUsageStats(conn, companyId);

            var isTrial = subscription.IsTrial;
            var trialDaysRemaining = 0;
            if (isTrial && subscription.TrialEndsAt.HasValue)
            {
                trialDaysRemaining = Math.Max(0, (subscription.TrialEndsAt.Value - DateTime.UtcNow).Days);
            }

            var canCreateProject = !limits.MaxProjects.HasValue || usage.Projects < limits.MaxProjects.Value;
            var canInviteUser = !limits.MaxUsers.HasValue || usage.Users < limits.MaxUsers.Value;

            // SM-002 fix: detect overdue invoices to surface past_due state
            var overdueQuery = @"
                SELECT COUNT(*) FROM invoices 
                WHERE company_id = @overdueCompanyId 
                  AND status IN ('pending', 'overdue') 
                  AND due_date < GETUTCDATE()";
            await using var overdueCmd = new SqlCommand(overdueQuery, conn);
            overdueCmd.Parameters.AddWithValue("overdueCompanyId", companyId);
            var overdueCount = Convert.ToInt32(await overdueCmd.ExecuteScalarAsync());

            return new BillingStatusDto
            {
                Subscription = subscription,
                Tier = subscription.Tier,
                IsTrial = isTrial,
                TrialDaysRemaining = trialDaysRemaining,
                TrialEndsAt = subscription.TrialEndsAt,
                BillingStartsAt = subscription.SubscriptionStartsAt,
                NextBillingDate = subscription.SubscriptionEndsAt,
                Limits = limits,
                Usage = usage,
                CanCreateProject = canCreateProject,
                CanInviteUser = canInviteUser,
                // SM-002 fix: overdue invoice detection
                HasOverdueInvoice = overdueCount > 0,
                OverdueInvoiceCount = overdueCount
            };
        }

        private async Task<UsageDto> GetUsageStats(SqlConnection conn, Guid companyId)
        {
            var usage = new UsageDto();

            // Project count
            var projectQuery = "SELECT COUNT(*) FROM projects WHERE company_id = @companyId";
            await using var projectCmd = new SqlCommand(projectQuery, conn);
            projectCmd.Parameters.AddWithValue("companyId", companyId);
            usage.Projects = Convert.ToInt32(await projectCmd.ExecuteScalarAsync());

            // User count
            var userQuery = "SELECT COUNT(*) FROM users WHERE company_id = @companyId";
            await using var userCmd = new SqlCommand(userQuery, conn);
            userCmd.Parameters.AddWithValue("companyId", companyId);
            usage.Users = Convert.ToInt32(await userCmd.ExecuteScalarAsync());

            // Storage usage (sum of all file sizes)
            var storageQuery = @"
                SELECT COALESCE(SUM(f.file_size), 0)
                FROM project_files f
                INNER JOIN projects p ON p.id = f.project_id
                WHERE p.company_id = @companyId";
            await using var storageCmd = new SqlCommand(storageQuery, conn);
            storageCmd.Parameters.AddWithValue("companyId", companyId);
            usage.StorageUsedBytes = Convert.ToInt64(await storageCmd.ExecuteScalarAsync());

            return usage;
        }

        // MT-003 fix: Removed private GetUserCompanyId() — all call sites now use
        // TenantGuard.GetVerifiedCompanyIdAsync() which provides the same DB lookup
        // plus JWT tenant cross-validation in one centralized helper.
    }
}
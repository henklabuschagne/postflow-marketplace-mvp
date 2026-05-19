using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Data.SqlClient;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Newtonsoft.Json;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/invoices")]
    public partial class InvoicesController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly ILogger<InvoicesController> _logger;
        private readonly IInvoicePdfService? _invoicePdfService;
        private readonly IUserContext? _userContext;

        public InvoicesController(
            IConfiguration configuration, 
            ILogger<InvoicesController> logger,
            IInvoicePdfService? invoicePdfService = null,
            IUserContext? userContext = null)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _invoicePdfService = invoicePdfService;
            _userContext = userContext;
        }

        // GET: api/v1/invoices - Get company invoices
        [HttpGet]
        public async Task<ActionResult<List<InvoiceDto>>> GetInvoices([FromQuery] string? status = null)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var query = @"
                    SELECT i.id, i.company_id, i.invoice_number, i.subscription_id,
                           i.status, i.billing_period_start, i.billing_period_end,
                           i.issue_date, i.due_date, i.paid_date,
                           i.subtotal, i.tax_rate, i.tax_amount, i.discount_amount, i.total_amount,
                           i.payment_method, i.payment_reference, i.payment_notes,
                           i.notes, i.pdf_url, i.created_at, i.updated_at,
                           c.name as company_name
                    FROM invoices i
                    JOIN companies c ON i.company_id = c.id
                    WHERE i.company_id = @companyId";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND i.status = @status";
                }

                query += " ORDER BY i.created_at DESC";

                var invoices = new List<InvoiceDto>();

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }

                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    invoices.Add(MapInvoice(reader));
                }

                return Ok(invoices);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching invoices");
                return StatusCode(500, new { error = "Failed to fetch invoices" });
            }
        }

        // GET: api/v1/invoices/{id} - Get single invoice
        [HttpGet("{id}")]
        public async Task<ActionResult<InvoiceDetailDto>> GetInvoice(Guid id)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                var isSuperAdmin = await IsSuperAdmin(conn, userId);

                // Get invoice
                var query = @"
                    SELECT i.id, i.company_id, i.invoice_number, i.subscription_id,
                           i.status, i.billing_period_start, i.billing_period_end,
                           i.issue_date, i.due_date, i.paid_date,
                           i.subtotal, i.tax_rate, i.tax_amount, i.discount_amount, i.total_amount,
                           i.payment_method, i.payment_reference, i.payment_notes,
                           i.notes, i.pdf_url, i.created_at, i.updated_at,
                           c.name as company_name
                    FROM invoices i
                    JOIN companies c ON i.company_id = c.id
                    WHERE i.id = @id";

                if (!isSuperAdmin)
                {
                    query += " AND i.company_id = @companyId";
                }

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", id);
                if (!isSuperAdmin)
                {
                    cmd.Parameters.AddWithValue("companyId", companyId);
                }

                await using var reader = await cmd.ExecuteReaderAsync();

                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Invoice not found" });
                }

                var invoice = MapInvoice(reader);
                await reader.CloseAsync();

                // Get line items
                var lineItemsQuery = "SELECT * FROM invoice_line_items WHERE invoice_id = @invoiceId ORDER BY created_at";
                var lineItems = new List<InvoiceLineItemDto>();

                await using var lineCmd = new SqlCommand(lineItemsQuery, conn);
                lineCmd.Parameters.AddWithValue("invoiceId", id);

                await using var lineReader = await lineCmd.ExecuteReaderAsync();
                while (await lineReader.ReadAsync())
                {
                    lineItems.Add(new InvoiceLineItemDto
                    {
                        Id = lineReader.GetGuid(0),
                        InvoiceId = lineReader.GetGuid(1),
                        Description = lineReader.GetString(2),
                        Quantity = lineReader.GetDecimal(3),
                        UnitPrice = lineReader.GetDecimal(4),
                        LineTotal = lineReader.GetDecimal(5),
                        Metadata = lineReader.IsDBNull(6) ? null : JsonConvert.DeserializeObject<Dictionary<string, object>>(lineReader.GetString(6))
                    });
                }

                return Ok(new InvoiceDetailDto
                {
                    Invoice = invoice,
                    LineItems = lineItems
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching invoice");
                return StatusCode(500, new { error = "Failed to fetch invoice" });
            }
        }

        // POST: api/v1/invoices - Create invoice for subscription
        [HttpPost]
        public async Task<ActionResult> CreateInvoice([FromBody] CreateInvoiceDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // SUB-001 fix: inline INSERT instead of non-existent SP, using SQL Server syntax
                var invoiceId = Guid.NewGuid();
                var now = DateTime.UtcNow;
                var invoiceNumber = $"INV-{now:yyyyMMdd}-{invoiceId.ToString("N").Substring(0, 6).ToUpper()}";

                // Get subscription pricing
                var pricingQuery = @"
                    SELECT pt.price_monthly, pt.price_yearly, cs.billing_period
                    FROM company_subscriptions cs
                    JOIN pricing_tiers pt ON pt.tier = cs.tier
                    WHERE cs.company_id = @companyId AND cs.is_active = 1";
                await using var pricingCmd = new SqlCommand(pricingQuery, conn);
                pricingCmd.Parameters.AddWithValue("companyId", companyId);

                decimal amount = 0;
                string billingPeriod = "monthly";
                await using (var pricingReader = await pricingCmd.ExecuteReaderAsync())
                {
                    if (await pricingReader.ReadAsync())
                    {
                        billingPeriod = pricingReader.GetString(2);
                        amount = billingPeriod == "yearly"
                            ? pricingReader.GetDecimal(1)
                            : pricingReader.GetDecimal(0);
                    }
                }

                var lineItemsJson = JsonConvert.SerializeObject(new[]
                {
                    new { description = $"Subscription ({billingPeriod})", amount = amount, quantity = 1 }
                });

                var insertQuery = @"
                    INSERT INTO invoices (
                        id, company_id, invoice_number, subscription_id,
                        total_amount, tax_amount, currency, status,
                        billing_period_start, billing_period_end,
                        issue_date, due_date, line_items,
                        created_at, updated_at
                    ) VALUES (
                        @invoiceId, @companyId, @invoiceNumber, @subscriptionId,
                        @amount, 0, 'USD', 'pending',
                        @periodStart, @periodEnd,
                        GETUTCDATE(), DATEADD(DAY, 30, GETUTCDATE()), @lineItems,
                        GETUTCDATE(), GETUTCDATE()
                    )";

                await using var insertCmd = new SqlCommand(insertQuery, conn);
                insertCmd.Parameters.AddWithValue("invoiceId", invoiceId);
                insertCmd.Parameters.AddWithValue("companyId", companyId);
                insertCmd.Parameters.AddWithValue("invoiceNumber", invoiceNumber);
                insertCmd.Parameters.AddWithValue("subscriptionId", dto.SubscriptionId);
                insertCmd.Parameters.AddWithValue("amount", amount);
                insertCmd.Parameters.AddWithValue("periodStart", dto.BillingPeriodStart);
                insertCmd.Parameters.AddWithValue("periodEnd", dto.BillingPeriodEnd);
                insertCmd.Parameters.AddWithValue("lineItems", lineItemsJson);

                await insertCmd.ExecuteNonQueryAsync();

                return Ok(new { invoiceId, message = "Invoice created successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating invoice");
                return StatusCode(500, new { error = "Failed to create invoice" });
            }
        }

        // POST: api/v1/invoices/{id}/pay - Mark invoice as paid
        [HttpPost("{id}/pay")]
        public async Task<ActionResult> MarkAsPaid(Guid id, [FromBody] MarkInvoicePaidDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    // Only company admins or super admins can mark as paid
                    var isOwner = await IsCompanyOwner(conn, userId);
                    if (!isOwner)
                    {
                        return Forbid();
                    }
                }

                // ADV-006 fix: Verify invoice belongs to the user's company before marking as paid
                if (!isSuperAdmin)
                {
                    var companyId = await GetUserCompanyId(conn, userId);
                    var invoiceCheckQuery = "SELECT COUNT(*) FROM invoices WHERE id = @invoiceId AND company_id = @companyId";
                    await using var invoiceCheckCmd = new SqlCommand(invoiceCheckQuery, conn);
                    invoiceCheckCmd.Parameters.AddWithValue("invoiceId", id);
                    invoiceCheckCmd.Parameters.AddWithValue("companyId", companyId);
                    var invoiceCount = (int)(await invoiceCheckCmd.ExecuteScalarAsync() ?? 0);
                    if (invoiceCount == 0)
                    {
                        return NotFound(new { error = "Invoice not found" });
                    }
                }

                // SUB-003 fix: use EXEC syntax with correct parameter names matching SP signature
                await using var cmd = new SqlCommand("dbo.mark_invoice_paid", conn);
                cmd.CommandType = System.Data.CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("invoiceId", id);
                cmd.Parameters.AddWithValue("paymentMethod", dto.PaymentMethod);
                cmd.Parameters.AddWithValue("paymentReference", (object?)dto.PaymentReference ?? DBNull.Value);
                cmd.Parameters.AddWithValue("paymentNotes", (object?)dto.Notes ?? DBNull.Value);

                await using var reader = await cmd.ExecuteReaderAsync();
                var result = false;
                if (await reader.ReadAsync())
                {
                    result = reader.GetBoolean(0);
                }

                if (result)
                {
                    return Ok(new { message = "Invoice marked as paid successfully" });
                }
                else
                {
                    return BadRequest(new { error = "Failed to mark invoice as paid — invoice may already be paid or not found" });
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error marking invoice as paid");
                return StatusCode(500, new { error = "Failed to mark invoice as paid" });
            }
        }

        // GET: api/v1/invoices/billing/stats - Get billing stats for the user's company
        [HttpGet("billing/stats")]
        public async Task<ActionResult> GetBillingStats()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                // Get billing stats with direct SQL query instead of function
                var query = @"
                    SELECT 
                        COUNT(*) as total_invoices,
                        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paid_invoices,
                        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_invoices,
                        SUM(CASE WHEN status = 'overdue' THEN 1 ELSE 0 END) as overdue_invoices,
                        SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END) as total_paid,
                        SUM(CASE WHEN status = 'pending' THEN total_amount ELSE 0 END) as total_pending,
                        SUM(CASE WHEN status = 'overdue' THEN total_amount ELSE 0 END) as total_overdue,
                        SUM(total_amount) as total_amount
                    FROM invoices 
                    WHERE company_id = @companyId";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                await using var reader = await cmd.ExecuteReaderAsync();
                
                var stats = new
                {
                    total_invoices = 0,
                    paid_invoices = 0,
                    pending_invoices = 0,
                    overdue_invoices = 0,
                    total_paid = 0.0m,
                    total_pending = 0.0m,
                    total_overdue = 0.0m,
                    total_amount = 0.0m
                };

                if (await reader.ReadAsync())
                {
                    stats = new
                    {
                        total_invoices = reader.GetInt32(0),
                        paid_invoices = reader.GetInt32(1),
                        pending_invoices = reader.GetInt32(2),
                        overdue_invoices = reader.GetInt32(3),
                        total_paid = reader.GetDecimal(4),
                        total_pending = reader.GetDecimal(5),
                        total_overdue = reader.GetDecimal(6),
                        total_amount = reader.GetDecimal(7)
                    };
                }

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching billing stats");
                return StatusCode(500, new { error = "Failed to fetch billing stats" });
            }
        }

        // GET: api/v1/invoices/platform/stats - Get platform stats (super admin only)
        [HttpGet("platform/stats")]
        public async Task<ActionResult> GetPlatformStats()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    return Forbid();
                }

                // Get platform stats with direct SQL query instead of function
                // SUB-004 fix: query company_subscriptions directly with correct column names
                var query = @"
                    SELECT 
                        (SELECT COUNT(*) FROM companies) as total_companies,
                        (SELECT COUNT(*) FROM users) as total_users,
                        (SELECT COUNT(*) FROM projects) as total_projects,
                        (SELECT COUNT(*) FROM invoices) as total_invoices,
                        (SELECT ISNULL(SUM(total_amount), 0) FROM invoices WHERE status = 'paid') as total_revenue,
                        (SELECT ISNULL(SUM(total_amount), 0) FROM invoices WHERE status = 'pending') as pending_revenue,
                        (SELECT COUNT(*) FROM company_subscriptions WHERE is_trial = 1 AND is_active = 1) as trial_subscriptions,
                        (SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'per_project' AND is_active = 1) as per_project_subscriptions,
                        (SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'professional' AND is_active = 1) as professional_subscriptions,
                        (SELECT COUNT(*) FROM company_subscriptions WHERE tier = 'enterprise' AND is_active = 1) as enterprise_subscriptions";

                await using var cmd = new SqlCommand(query, conn);
                await using var reader = await cmd.ExecuteReaderAsync();
                
                var stats = new
                {
                    total_companies = 0,
                    total_users = 0,
                    total_projects = 0,
                    total_invoices = 0,
                    total_revenue = 0.0m,
                    pending_revenue = 0.0m,
                    trial_subscriptions = 0,
                    per_project_subscriptions = 0,
                    professional_subscriptions = 0,
                    enterprise_subscriptions = 0
                };

                if (await reader.ReadAsync())
                {
                    stats = new
                    {
                        total_companies = reader.GetInt32(0),
                        total_users = reader.GetInt32(1),
                        total_projects = reader.GetInt32(2),
                        total_invoices = reader.GetInt32(3),
                        total_revenue = reader.IsDBNull(4) ? 0.0m : reader.GetDecimal(4),
                        pending_revenue = reader.IsDBNull(5) ? 0.0m : reader.GetDecimal(5),
                        trial_subscriptions = reader.GetInt32(6),
                        per_project_subscriptions = reader.GetInt32(7),
                        professional_subscriptions = reader.GetInt32(8),
                        enterprise_subscriptions = reader.GetInt32(9)
                    };
                }

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching platform stats");
                return StatusCode(500, new { error = "Failed to fetch platform stats" });
            }
        }

        // GET: api/v1/invoices/platform/all - Get all invoices (super admin only)
        [HttpGet("platform/all")]
        public async Task<ActionResult<List<InvoiceDto>>> GetAllInvoices(
            [FromQuery] string? status = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var isSuperAdmin = await IsSuperAdmin(conn, userId);
                if (!isSuperAdmin)
                {
                    return Forbid();
                }

                var query = @"
                    SELECT i.id, i.company_id, i.invoice_number, i.subscription_id,
                           i.status, i.billing_period_start, i.billing_period_end,
                           i.issue_date, i.due_date, i.paid_date,
                           i.subtotal, i.tax_rate, i.tax_amount, i.discount_amount, i.total_amount,
                           i.payment_method, i.payment_reference, i.payment_notes,
                           i.notes, i.pdf_url, i.created_at, i.updated_at,
                           c.name as company_name
                    FROM invoices i
                    JOIN companies c ON i.company_id = c.id
                    WHERE 1=1";

                if (!string.IsNullOrEmpty(status))
                {
                    query += " AND i.status = @status";
                }

                query += @"
                    ORDER BY i.created_at DESC
                    OFFSET @offset ROWS FETCH NEXT @pageSize ROWS ONLY";

                var invoices = new List<InvoiceDto>();

                await using var cmd = new SqlCommand(query, conn);
                if (!string.IsNullOrEmpty(status))
                {
                    cmd.Parameters.AddWithValue("status", status);
                }
                cmd.Parameters.AddWithValue("pageSize", pageSize);
                cmd.Parameters.AddWithValue("offset", (page - 1) * pageSize);

                await using var reader = await cmd.ExecuteReaderAsync();

                while (await reader.ReadAsync())
                {
                    invoices.Add(MapInvoice(reader));
                }

                return Ok(invoices);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching all invoices");
                return StatusCode(500, new { error = "Failed to fetch invoices" });
            }
        }

        // GET: api/v1/invoices/{id}/pdf
        [HttpGet("{id}/pdf")]
        public async Task<ActionResult> DownloadInvoicePdf(Guid id)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var companyId = await GetUserCompanyId(conn, userId);
                var isSuperAdmin = await IsSuperAdmin(conn, userId);

                // Get invoice with line items
                var query = @"
                    SELECT i.*, c.name as company_name, c.owner_email as billing_email
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    WHERE i.id = @invoiceId
                    AND (i.company_id = @companyId OR @isSuperAdmin = 1)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("invoiceId", id);
                cmd.Parameters.AddWithValue("companyId", companyId);
                cmd.Parameters.AddWithValue("isSuperAdmin", isSuperAdmin);

                await using var reader = await cmd.ExecuteReaderAsync();
                
                if (!await reader.ReadAsync())
                {
                    return NotFound(new { error = "Invoice not found" });
                }

                var pdfData = new PostFlow.API.Services.InvoicePdfData
                {
                    InvoiceNumber = reader.GetString(reader.GetOrdinal("invoice_number")),
                    CompanyName = reader.GetString(reader.GetOrdinal("company_name")),
                    BillingEmail = reader.GetString(reader.GetOrdinal("billing_email")),
                    IssueDate = reader.GetDateTime(reader.GetOrdinal("issue_date")),
                    DueDate = reader.GetDateTime(reader.GetOrdinal("due_date")),
                    BillingPeriodStart = reader.GetDateTime(reader.GetOrdinal("billing_period_start")),
                    BillingPeriodEnd = reader.GetDateTime(reader.GetOrdinal("billing_period_end")),
                    Status = reader.GetString(reader.GetOrdinal("status")),
                    Subtotal = reader.GetDecimal(reader.GetOrdinal("subtotal")),
                    TaxRate = reader.GetDecimal(reader.GetOrdinal("tax_rate")),
                    TaxAmount = reader.GetDecimal(reader.GetOrdinal("tax_amount")),
                    TotalAmount = reader.GetDecimal(reader.GetOrdinal("total_amount")),
                    PaymentMethod = reader.IsDBNull(reader.GetOrdinal("payment_method")) ? null : reader.GetString(reader.GetOrdinal("payment_method")),
                    PaidDate = reader.IsDBNull(reader.GetOrdinal("paid_date")) ? null : reader.GetDateTime(reader.GetOrdinal("paid_date")),
                    PaymentReference = reader.IsDBNull(reader.GetOrdinal("payment_reference")) ? null : reader.GetString(reader.GetOrdinal("payment_reference"))
                };

                await reader.CloseAsync();

                // Get line items
                var lineItemsQuery = @"
                    SELECT description, quantity, unit_price, amount
                    FROM invoice_line_items
                    WHERE invoice_id = @invoiceId
                    ORDER BY created_at";

                await using var lineCmd = new SqlCommand(lineItemsQuery, conn);
                lineCmd.Parameters.AddWithValue("invoiceId", id);

                await using var lineReader = await lineCmd.ExecuteReaderAsync();
                
                while (await lineReader.ReadAsync())
                {
                    pdfData.LineItems.Add(new PostFlow.API.Services.InvoiceLineItemPdf
                    {
                        Description = lineReader.GetString(0),
                        Quantity = lineReader.GetInt32(1),
                        UnitPrice = lineReader.GetDecimal(2),
                        Amount = lineReader.GetDecimal(3)
                    });
                }

                // Generate PDF
                var pdfService = _invoicePdfService ?? (IInvoicePdfService)new PostFlow.API.Services.PdfGenerationService(
                    HttpContext.RequestServices.GetRequiredService<ILogger<PostFlow.API.Services.PdfGenerationService>>(), 
                    HttpContext.RequestServices.GetRequiredService<IConfiguration>());
                var pdfBytes = await pdfService.GenerateInvoicePdf(pdfData);

                return File(pdfBytes, "text/html", $"Invoice-{pdfData.InvoiceNumber}.html");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating invoice PDF");
                return StatusCode(500, new { error = "Failed to generate PDF" });
            }
        }

        // Helper Methods
        private async Task<Guid> GetUserCompanyId(SqlConnection conn, Guid userId)
        {
            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var companyId = result != DBNull.Value && result != null ? (Guid)result : Guid.Empty;

            // DEP-017: Cross-validate against JWT tenant claim
            if (companyId != Guid.Empty && !TenantGuard.ValidateTenantMatch(HttpContext, companyId))
            {
                _logger.LogWarning("Tenant mismatch: user {UserId} company_id {CompanyId} does not match JWT tenant", userId, companyId);
                return Guid.Empty;
            }

            return companyId;
        }

        private async Task<bool> IsSuperAdmin(SqlConnection conn, Guid userId)
        {
            // SUB-002 fix: SQL Server-compatible EXISTS syntax
            var query = "SELECT CASE WHEN EXISTS (SELECT 1 FROM users WHERE id = @userId AND global_role = 'super_admin') THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);
            return (bool)await cmd.ExecuteScalarAsync();
        }

        private async Task<bool> IsCompanyOwner(SqlConnection conn, Guid userId)
        {
            // SUB-002 fix: SQL Server-compatible EXISTS syntax
            var query = "SELECT CASE WHEN EXISTS (SELECT 1 FROM users WHERE id = @userId AND global_role IN ('owner', 'co_owner')) THEN CAST(1 AS BIT) ELSE CAST(0 AS BIT) END";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);
            return (bool)await cmd.ExecuteScalarAsync();
        }

        private InvoiceDto MapInvoice(SqlDataReader reader)
        {
            return new InvoiceDto
            {
                Id = reader.GetGuid(0),
                CompanyId = reader.GetGuid(1),
                InvoiceNumber = reader.GetString(2),
                SubscriptionId = reader.IsDBNull(3) ? null : (Guid?)reader.GetGuid(3),
                Status = reader.GetString(4),
                BillingPeriodStart = reader.GetDateTime(5),
                BillingPeriodEnd = reader.GetDateTime(6),
                IssueDate = reader.GetDateTime(7),
                DueDate = reader.GetDateTime(8),
                PaidDate = reader.IsDBNull(9) ? null : (DateTime?)reader.GetDateTime(9),
                Subtotal = reader.GetDecimal(10),
                TaxRate = reader.GetDecimal(11),
                TaxAmount = reader.GetDecimal(12),
                DiscountAmount = reader.GetDecimal(13),
                TotalAmount = reader.GetDecimal(14),
                PaymentMethod = reader.IsDBNull(15) ? null : reader.GetString(15),
                PaymentReference = reader.IsDBNull(16) ? null : reader.GetString(16),
                PaymentNotes = reader.IsDBNull(17) ? null : reader.GetString(17),
                Notes = reader.IsDBNull(18) ? null : reader.GetString(18),
                PdfUrl = reader.IsDBNull(19) ? null : reader.GetString(19),
                CreatedAt = reader.GetDateTime(20),
                UpdatedAt = reader.GetDateTime(21),
                CompanyName = reader.GetString(22)
            };
        }
    }
}
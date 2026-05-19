using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public class StripePaymentService
    {
        private readonly string _connectionString;
        private readonly ILogger<StripePaymentService> _logger;
        private readonly IConfiguration _configuration;
        private readonly string _stripeSecretKey;
        private readonly string _stripePublishableKey;
        private readonly string _webhookSecret;
        private readonly EmailNotificationService _emailService;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly bool _isStripeConfigured;

        public StripePaymentService(
            IConfiguration configuration,
            ILogger<StripePaymentService> logger,
            EmailNotificationService emailService,
            IHttpClientFactory httpClientFactory)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection");
            _logger = logger;
            _configuration = configuration;
            _emailService = emailService;
            _httpClientFactory = httpClientFactory;
            
            _stripeSecretKey = configuration["Stripe:SecretKey"] ?? "";
            _stripePublishableKey = configuration["Stripe:PublishableKey"] ?? "";
            _webhookSecret = configuration["Stripe:WebhookSecret"] ?? "";
            _isStripeConfigured = !string.IsNullOrEmpty(_stripeSecretKey)
                && !_stripeSecretKey.StartsWith("YOUR_")
                && !_stripeSecretKey.StartsWith("sk_test_placeholder");
        }

        public string GetPublishableKey()
        {
            return _stripePublishableKey;
        }

        public async Task<PaymentIntentResponse> CreatePaymentIntent(Guid invoiceId, Guid userId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Verify user has access to this invoice
                var query = @"
                    SELECT 
                        i.id,
                        i.invoice_number,
                        i.total_amount,
                        i.status,
                        i.company_id,
                        c.name as company_name,
                        u.email as user_email
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    JOIN users u ON u.company_id = c.id AND u.id = @userId
                    WHERE i.id = @invoiceId
                    AND i.status IN ('pending', 'overdue')";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("invoiceId", invoiceId);
                cmd.Parameters.AddWithValue("userId", userId);

                await using var reader = await cmd.ExecuteReaderAsync();

                if (!await reader.ReadAsync())
                {
                    throw new Exception("Invoice not found or already paid");
                }

                var totalAmount = reader.GetDecimal(2);
                var invoiceNumber = reader.GetString(1);
                var companyName = reader.GetString(5);
                var userEmail = reader.GetString(6);
                var companyId = reader.GetGuid(4);

                await reader.CloseAsync();

                if (_isStripeConfigured)
                {
                    // CC-001 fix: Call Stripe API to create a real PaymentIntent
                    return await CreateStripePaymentIntent(
                        invoiceId, totalAmount, invoiceNumber, companyName, companyId, userEmail);
                }

                // Fallback: mock payment intent when Stripe is not configured
                _logger.LogWarning("Stripe not configured — returning mock payment intent for invoice {InvoiceId}", invoiceId);
                var clientSecret = $"pi_mock_{Guid.NewGuid().ToString("N")}_secret_{Guid.NewGuid().ToString("N").Substring(0, 16)}";

                return new PaymentIntentResponse
                {
                    ClientSecret = clientSecret,
                    Amount = totalAmount,
                    Currency = "usd",
                    InvoiceNumber = invoiceNumber,
                    CompanyName = companyName
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating payment intent for invoice {InvoiceId}", invoiceId);
                throw;
            }
        }

        private async Task<PaymentIntentResponse> CreateStripePaymentIntent(
            Guid invoiceId, decimal totalAmount, string invoiceNumber,
            string companyName, Guid companyId, string userEmail)
        {
            var client = _httpClientFactory.CreateClient("Stripe");
            client.DefaultRequestHeaders.Authorization =
                new AuthenticationHeaderValue("Basic",
                    Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_stripeSecretKey}:")));

            // Stripe expects amount in cents (smallest currency unit)
            var amountInCents = (long)(totalAmount * 100);

            var formData = new Dictionary<string, string>
            {
                { "amount", amountInCents.ToString() },
                { "currency", "usd" },
                { "payment_method_types[]", "card" },
                { "metadata[invoice_id]", invoiceId.ToString() },
                { "metadata[invoice_number]", invoiceNumber },
                { "metadata[company_id]", companyId.ToString() },
                { "metadata[company_name]", companyName },
                { "receipt_email", userEmail },
                { "description", $"PostFlow Invoice {invoiceNumber}" }
            };

            var response = await client.PostAsync(
                "https://api.stripe.com/v1/payment_intents",
                new FormUrlEncodedContent(formData));

            var responseBody = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogError("Stripe PaymentIntent creation failed: {Status} {Body}",
                    response.StatusCode, responseBody);
                throw new Exception($"Failed to create payment intent: Stripe returned {response.StatusCode}");
            }

            var json = JsonSerializer.Deserialize<JsonElement>(responseBody);
            var clientSecret = json.GetProperty("client_secret").GetString();

            _logger.LogInformation("Created Stripe PaymentIntent for invoice {InvoiceNumber}, amount: {Amount}",
                invoiceNumber, totalAmount);

            return new PaymentIntentResponse
            {
                ClientSecret = clientSecret!,
                Amount = totalAmount,
                Currency = "usd",
                InvoiceNumber = invoiceNumber,
                CompanyName = companyName
            };
        }

        public async Task<bool> ProcessPayment(Guid invoiceId, PaymentDetails payment)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // Get invoice details
                var getInvoiceQuery = @"
                    SELECT 
                        i.invoice_number,
                        i.total_amount,
                        c.name as company_name,
                        u.email as owner_email,
                        u.full_name as owner_name
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    JOIN users u ON u.company_id = c.id AND u.global_role = 'owner'
                    WHERE i.id = @invoiceId";

                string invoiceNumber = "";
                decimal totalAmount = 0;
                string ownerEmail = "";
                string ownerName = "";

                await using (var getCmd = new SqlCommand(getInvoiceQuery, conn))
                {
                    getCmd.Parameters.AddWithValue("invoiceId", invoiceId);
                    await using var reader = await getCmd.ExecuteReaderAsync();
                    
                    if (await reader.ReadAsync())
                    {
                        invoiceNumber = reader.GetString(0);
                        totalAmount = reader.GetDecimal(1);
                        ownerEmail = reader.GetString(3);
                        ownerName = reader.GetString(4);
                    }
                }

                // Mark invoice as paid using stored procedure
                var query = "EXEC dbo.mark_invoice_paid @invoiceId, @paymentMethod, @paymentReference, @paymentNotes";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("invoiceId", invoiceId);
                cmd.Parameters.AddWithValue("paymentMethod", payment.PaymentMethod);
                cmd.Parameters.AddWithValue("paymentReference", (object?)payment.PaymentReference ?? DBNull.Value);
                cmd.Parameters.AddWithValue("paymentNotes", (object?)payment.Notes ?? DBNull.Value);

                await using var spReader = await cmd.ExecuteReaderAsync();
                var success = false;
                if (await spReader.ReadAsync())
                {
                    success = spReader.GetBoolean(0);
                }

                if (success)
                {
                    // Send payment confirmation email
                    await _emailService.SendPaymentConfirmation(
                        ownerEmail,
                        ownerName,
                        invoiceNumber,
                        totalAmount,
                        payment.PaymentMethod
                    );

                    _logger.LogInformation("Payment processed successfully for invoice {InvoiceNumber}", invoiceNumber);
                }

                return success;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing payment for invoice {InvoiceId}", invoiceId);
                throw;
            }
        }

        public async Task<StripeWebhookResponse> HandleWebhook(string payload, string signature)
        {
            try
            {
                _logger.LogInformation("Received Stripe webhook");

                if (!_isStripeConfigured || string.IsNullOrEmpty(_webhookSecret))
                {
                    _logger.LogWarning("Stripe not configured — webhook processing skipped");
                    return new StripeWebhookResponse { Success = true, Message = "Webhook received (Stripe not configured)" };
                }

                // CC-001 fix: Verify webhook signature
                if (!VerifyWebhookSignature(payload, signature, _webhookSecret))
                {
                    _logger.LogWarning("Stripe webhook signature verification failed");
                    return new StripeWebhookResponse { Success = false, Message = "Invalid webhook signature" };
                }

                // Parse the event
                var eventJson = JsonSerializer.Deserialize<JsonElement>(payload);
                var eventType = eventJson.GetProperty("type").GetString();
                var data = eventJson.GetProperty("data").GetProperty("object");

                _logger.LogInformation("Processing Stripe webhook event: {EventType}", eventType);

                switch (eventType)
                {
                    case "payment_intent.succeeded":
                        await HandlePaymentIntentSucceeded(data);
                        break;

                    case "payment_intent.payment_failed":
                        await HandlePaymentIntentFailed(data);
                        break;

                    case "invoice.paid":
                        await HandleInvoicePaid(data);
                        break;

                    case "customer.subscription.updated":
                        await HandleSubscriptionUpdated(data);
                        break;

                    case "customer.subscription.deleted":
                        await HandleSubscriptionDeleted(data);
                        break;

                    default:
                        _logger.LogInformation("Unhandled Stripe event type: {EventType}", eventType);
                        break;
                }

                return new StripeWebhookResponse
                {
                    Success = true,
                    Message = $"Webhook event '{eventType}' processed successfully"
                };
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error handling Stripe webhook");
                return new StripeWebhookResponse
                {
                    Success = false,
                    Message = "Webhook processing failed"
                };
            }
        }

        /// <summary>
        /// Verify Stripe webhook signature using HMAC-SHA256.
        /// Stripe-Signature header format: t=timestamp,v1=signature[,v1=signature...]
        /// Signed payload = "{timestamp}.{body}"
        /// </summary>
        private bool VerifyWebhookSignature(string payload, string signatureHeader, string secret)
        {
            if (string.IsNullOrEmpty(signatureHeader)) return false;

            try
            {
                var parts = signatureHeader.Split(',');
                string? timestamp = null;
                var signatures = new List<string>();

                foreach (var part in parts)
                {
                    var kv = part.Trim().Split('=', 2);
                    if (kv.Length != 2) continue;
                    if (kv[0] == "t") timestamp = kv[1];
                    else if (kv[0] == "v1") signatures.Add(kv[1]);
                }

                if (timestamp == null || signatures.Count == 0) return false;

                // Reject webhooks older than 5 minutes (replay protection)
                if (long.TryParse(timestamp, out var ts))
                {
                    var webhookTime = DateTimeOffset.FromUnixTimeSeconds(ts);
                    if (Math.Abs((DateTimeOffset.UtcNow - webhookTime).TotalMinutes) > 5)
                    {
                        _logger.LogWarning("Stripe webhook timestamp too old: {Timestamp}", timestamp);
                        return false;
                    }
                }

                var signedPayload = $"{timestamp}.{payload}";
                using var hmac = new System.Security.Cryptography.HMACSHA256(Encoding.UTF8.GetBytes(secret));
                var expectedBytes = hmac.ComputeHash(Encoding.UTF8.GetBytes(signedPayload));
                var expectedSignature = BitConverter.ToString(expectedBytes).Replace("-", "").ToLowerInvariant();

                return signatures.Exists(sig =>
                    string.Equals(sig, expectedSignature, StringComparison.OrdinalIgnoreCase));
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error verifying webhook signature");
                return false;
            }
        }

        private async Task HandlePaymentIntentSucceeded(JsonElement data)
        {
            var metadata = data.GetProperty("metadata");
            if (!metadata.TryGetProperty("invoice_id", out var invoiceIdProp))
            {
                _logger.LogWarning("PaymentIntent succeeded but missing invoice_id metadata");
                return;
            }

            var invoiceId = Guid.Parse(invoiceIdProp.GetString()!);
            var paymentIntentId = data.GetProperty("id").GetString();
            var amountReceived = data.GetProperty("amount_received").GetInt64() / 100m; // cents → dollars

            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            // Mark invoice as paid via stored procedure
            var spQuery = "EXEC dbo.mark_invoice_paid @invoiceId, @paymentMethod, @paymentReference, @paymentNotes";
            await using var cmd = new SqlCommand(spQuery, conn);
            cmd.Parameters.AddWithValue("invoiceId", invoiceId);
            cmd.Parameters.AddWithValue("paymentMethod", "stripe");
            cmd.Parameters.AddWithValue("paymentReference", paymentIntentId ?? (object)DBNull.Value);
            cmd.Parameters.AddWithValue("paymentNotes", $"Stripe payment succeeded. Amount: ${amountReceived:F2}");

            await using var spReader = await cmd.ExecuteReaderAsync();
            if (await spReader.ReadAsync())
            {
                var success = spReader.GetBoolean(0);
                if (success)
                {
                    _logger.LogInformation("Invoice {InvoiceId} marked as paid via Stripe webhook", invoiceId);
                }
                else
                {
                    _logger.LogWarning("mark_invoice_paid returned false for invoice {InvoiceId}", invoiceId);
                }
            }
        }

        private async Task HandlePaymentIntentFailed(JsonElement data)
        {
            var metadata = data.GetProperty("metadata");
            if (!metadata.TryGetProperty("invoice_id", out var invoiceIdProp)) return;

            var invoiceId = Guid.Parse(invoiceIdProp.GetString()!);
            var failureMessage = data.TryGetProperty("last_payment_error", out var errProp)
                && errProp.TryGetProperty("message", out var msgProp)
                ? msgProp.GetString() : "Payment failed";

            _logger.LogWarning("Stripe payment failed for invoice {InvoiceId}: {Reason}", invoiceId, failureMessage);

            // Record the failed attempt in payment_history
            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            var query = @"INSERT INTO payment_history (invoice_id, amount, payment_method, notes, payment_date)
                SELECT i.total_amount, 'stripe_failed', @notes, GETUTCDATE()
                FROM invoices i WHERE i.id = @invoiceId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("invoiceId", invoiceId);
            cmd.Parameters.AddWithValue("notes", $"Payment failed: {failureMessage}");

            try { await cmd.ExecuteNonQueryAsync(); }
            catch (Exception ex) { _logger.LogError(ex, "Error recording failed payment for invoice {InvoiceId}", invoiceId); }
        }

        private async Task HandleInvoicePaid(JsonElement data)
        {
            // Stripe invoice.paid events are for Stripe-generated invoices (subscriptions)
            // Map Stripe customer to our company via metadata or customer lookup
            if (!data.TryGetProperty("metadata", out var metadata) ||
                !metadata.TryGetProperty("company_id", out var companyIdProp))
            {
                _logger.LogInformation("Stripe invoice.paid event without company_id metadata — skipping");
                return;
            }

            var companyId = Guid.Parse(companyIdProp.GetString()!);
            _logger.LogInformation("Stripe invoice paid for company {CompanyId}", companyId);

            // Update subscription status to active if it was past_due
            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            var query = @"UPDATE subscriptions SET status = 'active', updated_at = GETUTCDATE()
                WHERE company_id = @companyId AND status = 'past_due'";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);
            await cmd.ExecuteNonQueryAsync();
        }

        private async Task HandleSubscriptionUpdated(JsonElement data)
        {
            if (!data.TryGetProperty("metadata", out var metadata) ||
                !metadata.TryGetProperty("company_id", out var companyIdProp))
                return;

            var companyId = Guid.Parse(companyIdProp.GetString()!);
            var status = data.TryGetProperty("status", out var statusProp)
                ? statusProp.GetString() : "active";

            _logger.LogInformation("Stripe subscription updated for company {CompanyId}: {Status}", companyId, status);

            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            var query = @"UPDATE subscriptions SET status = @status, updated_at = GETUTCDATE()
                WHERE company_id = @companyId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);
            cmd.Parameters.AddWithValue("status", status switch
            {
                "active" => "active",
                "past_due" => "past_due",
                "canceled" => "cancelled",
                "unpaid" => "suspended",
                _ => status
            });
            await cmd.ExecuteNonQueryAsync();
        }

        private async Task HandleSubscriptionDeleted(JsonElement data)
        {
            if (!data.TryGetProperty("metadata", out var metadata) ||
                !metadata.TryGetProperty("company_id", out var companyIdProp))
                return;

            var companyId = Guid.Parse(companyIdProp.GetString()!);
            _logger.LogInformation("Stripe subscription deleted for company {CompanyId}", companyId);

            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            var query = @"UPDATE subscriptions SET status = 'cancelled', updated_at = GETUTCDATE()
                WHERE company_id = @companyId AND status NOT IN ('cancelled')";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("companyId", companyId);
            await cmd.ExecuteNonQueryAsync();
        }

        public async Task<List<PaymentHistoryRecord>> GetPaymentHistory(Guid companyId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT 
                        ph.id,
                        ph.invoice_id,
                        i.invoice_number,
                        ph.amount,
                        ph.payment_method,
                        ph.payment_reference,
                        ph.payment_date,
                        ph.notes
                    FROM payment_history ph
                    JOIN invoices i ON i.id = ph.invoice_id
                    WHERE i.company_id = @companyId
                    ORDER BY ph.payment_date DESC";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("companyId", companyId);

                var history = new List<PaymentHistoryRecord>();

                await using var reader = await cmd.ExecuteReaderAsync();
                while (await reader.ReadAsync())
                {
                    history.Add(new PaymentHistoryRecord
                    {
                        Id = reader.GetGuid(0),
                        InvoiceId = reader.GetGuid(1),
                        InvoiceNumber = reader.GetString(2),
                        Amount = reader.GetDecimal(3),
                        PaymentMethod = reader.GetString(4),
                        PaymentReference = reader.IsDBNull(5) ? null : reader.GetString(5),
                        PaymentDate = reader.GetDateTime(6),
                        Notes = reader.IsDBNull(7) ? null : reader.GetString(7)
                    });
                }

                return history;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting payment history for company {CompanyId}", companyId);
                throw;
            }
        }

        public async Task<bool> RefundPayment(Guid invoiceId, decimal amount, string reason)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                string? paymentReference = null;

                // Look up the original Stripe payment reference for this invoice
                var lookupQuery = @"SELECT TOP 1 payment_reference FROM payment_history
                    WHERE invoice_id = @invoiceId AND payment_method = 'stripe'
                    AND payment_reference IS NOT NULL
                    ORDER BY payment_date DESC";
                await using (var lookupCmd = new SqlCommand(lookupQuery, conn))
                {
                    lookupCmd.Parameters.AddWithValue("invoiceId", invoiceId);
                    paymentReference = (await lookupCmd.ExecuteScalarAsync()) as string;
                }

                // CC-001 fix: Call Stripe Refund API if configured and we have a payment reference
                if (_isStripeConfigured && !string.IsNullOrEmpty(paymentReference))
                {
                    var client = _httpClientFactory.CreateClient("Stripe");
                    client.DefaultRequestHeaders.Authorization =
                        new AuthenticationHeaderValue("Basic",
                            Convert.ToBase64String(Encoding.UTF8.GetBytes($"{_stripeSecretKey}:")));

                    var amountInCents = (long)(amount * 100);
                    var formData = new Dictionary<string, string>
                    {
                        { "payment_intent", paymentReference },
                        { "amount", amountInCents.ToString() },
                        { "reason", "requested_by_customer" },
                        { "metadata[reason]", reason },
                        { "metadata[invoice_id]", invoiceId.ToString() }
                    };

                    var response = await client.PostAsync(
                        "https://api.stripe.com/v1/refunds",
                        new FormUrlEncodedContent(formData));

                    if (!response.IsSuccessStatusCode)
                    {
                        var body = await response.Content.ReadAsStringAsync();
                        _logger.LogError("Stripe refund failed: {Status} {Body}", response.StatusCode, body);
                        throw new Exception($"Stripe refund failed: {response.StatusCode}");
                    }

                    _logger.LogInformation("Stripe refund processed for invoice {InvoiceId}, amount: {Amount}", invoiceId, amount);
                }
                else if (!_isStripeConfigured)
                {
                    _logger.LogWarning("Stripe not configured — recording refund locally only for invoice {InvoiceId}", invoiceId);
                }

                // Record refund in payment history
                var query = @"
                    INSERT INTO payment_history (invoice_id, amount, payment_method, notes, payment_date)
                    SELECT @invoiceId, -@amount, 'refund', @reason, GETUTCDATE()
                    WHERE EXISTS (SELECT 1 FROM invoices WHERE id = @invoiceId)";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("invoiceId", invoiceId);
                cmd.Parameters.AddWithValue("amount", amount);
                cmd.Parameters.AddWithValue("reason", reason);

                var rows = await cmd.ExecuteNonQueryAsync();

                if (rows > 0)
                {
                    _logger.LogInformation("Refund recorded for invoice {InvoiceId}, amount: {Amount}", invoiceId, amount);
                    return true;
                }

                return false;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing refund for invoice {InvoiceId}", invoiceId);
                throw;
            }
        }
    }

    // DTOs
    public class PaymentIntentResponse
    {
        public string ClientSecret { get; set; }
        public decimal Amount { get; set; }
        public string Currency { get; set; }
        public string InvoiceNumber { get; set; }
        public string CompanyName { get; set; }
    }

    public class PaymentDetails
    {
        public string PaymentMethod { get; set; }
        public string PaymentReference { get; set; }
        public string Notes { get; set; }
    }

    public class StripeWebhookResponse
    {
        public bool Success { get; set; }
        public string Message { get; set; }
    }

    public class PaymentHistoryRecord
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public string InvoiceNumber { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMethod { get; set; }
        public string PaymentReference { get; set; }
        public DateTime PaymentDate { get; set; }
        public string Notes { get; set; }
    }
}
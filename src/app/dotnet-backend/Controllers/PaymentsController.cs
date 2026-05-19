using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PostFlow.API.Services;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/payments")]
    public class PaymentsController : ControllerBase
    {
        private readonly StripePaymentService _paymentService;
        private readonly ILogger<PaymentsController> _logger;

        public PaymentsController(StripePaymentService paymentService, ILogger<PaymentsController> logger)
        {
            _paymentService = paymentService;
            _logger = logger;
        }

        // GET: api/v1/payments/config
        [HttpGet("config")]
        public ActionResult GetPaymentConfig()
        {
            try
            {
                return Ok(new
                {
                    publishableKey = _paymentService.GetPublishableKey()
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting payment config");
                return StatusCode(500, new { error = "Failed to get payment config" });
            }
        }

        // POST: api/v1/payments/create-intent
        [HttpPost("create-intent")]
        public async Task<ActionResult> CreatePaymentIntent([FromBody] CreatePaymentIntentRequest request)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                var paymentIntent = await _paymentService.CreatePaymentIntent(request.InvoiceId, userId);

                return Ok(paymentIntent);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error creating payment intent");
                return StatusCode(500, new { error = "Failed to create payment intent" });
            }
        }

        // POST: api/v1/payments/process
        [HttpPost("process")]
        public async Task<ActionResult> ProcessPayment([FromBody] ProcessPaymentRequest request)
        {
            try
            {
                var success = await _paymentService.ProcessPayment(request.InvoiceId, new PaymentDetails
                {
                    PaymentMethod = request.PaymentMethod,
                    PaymentReference = request.PaymentReference,
                    Notes = request.Notes
                });

                if (success)
                {
                    return Ok(new { message = "Payment processed successfully" });
                }

                return BadRequest(new { error = "Payment processing failed" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing payment");
                return StatusCode(500, new { error = "Failed to process payment" });
            }
        }

        // POST: api/v1/payments/webhook
        [AllowAnonymous]
        [HttpPost("webhook")]
        public async Task<ActionResult> HandleWebhook()
        {
            try
            {
                var payload = await new StreamReader(Request.Body).ReadToEndAsync();
                var signature = Request.Headers["Stripe-Signature"].ToString();

                var response = await _paymentService.HandleWebhook(payload, signature);

                if (response.Success)
                {
                    return Ok();
                }

                return BadRequest(new { error = response.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error handling webhook");
                return StatusCode(500, new { error = "Webhook processing failed" });
            }
        }

        // GET: api/v1/payments/history
        [HttpGet("history")]
        public async Task<ActionResult> GetPaymentHistory()
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                // Get user's company
                var companyId = await GetUserCompanyId(userId);
                if (companyId == Guid.Empty)
                {
                    return BadRequest(new { error = "User not associated with a company" });
                }

                var history = await _paymentService.GetPaymentHistory(companyId);

                return Ok(history);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting payment history");
                return StatusCode(500, new { error = "Failed to get payment history" });
            }
        }

        // POST: api/v1/payments/refund
        [HttpPost("refund")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> RefundPayment([FromBody] RefundPaymentRequest request)
        {
            try
            {
                var success = await _paymentService.RefundPayment(request.InvoiceId, request.Amount, request.Reason);

                if (success)
                {
                    return Ok(new { message = "Refund processed successfully" });
                }

                return BadRequest(new { error = "Refund processing failed" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing refund");
                return StatusCode(500, new { error = "Failed to process refund" });
            }
        }

        private async Task<Guid> GetUserCompanyId(Guid userId)
        {
            await using var conn = new Microsoft.Data.SqlClient.SqlConnection(
                HttpContext.RequestServices.GetRequiredService<IConfiguration>()
                    .GetConnectionString("DefaultConnection")
            );
            await conn.OpenAsync();

            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new Microsoft.Data.SqlClient.SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            var companyId = result != DBNull.Value && result != null ? (Guid)result : Guid.Empty;

            // DEP-017: Cross-validate against JWT tenant claim
            if (companyId != Guid.Empty && !PostFlow.API.Helpers.TenantGuard.ValidateTenantMatch(HttpContext, companyId))
                return Guid.Empty;

            return companyId;
        }
    }

    // Request DTOs
    public class CreatePaymentIntentRequest
    {
        public Guid InvoiceId { get; set; }
    }

    public class ProcessPaymentRequest
    {
        public Guid InvoiceId { get; set; }
        public string PaymentMethod { get; set; }
        public string PaymentReference { get; set; }
        public string Notes { get; set; }
    }

    public class RefundPaymentRequest
    {
        public Guid InvoiceId { get; set; }
        public decimal Amount { get; set; }
        public string Reason { get; set; }
    }
}
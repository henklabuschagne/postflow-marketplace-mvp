using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PostFlow.API.Services;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize(Roles = "super_admin")]
    [ApiController]
    [Route("api/v1/automation")]
    public class AutomationController : ControllerBase
    {
        private readonly BillingAutomationService _billingService;
        private readonly TrialManagementService _trialService;
        private readonly ILogger<AutomationController> _logger;

        public AutomationController(
            BillingAutomationService billingService,
            TrialManagementService trialService,
            ILogger<AutomationController> logger)
        {
            _billingService = billingService;
            _trialService = trialService;
            _logger = logger;
        }

        // POST: api/v1/automation/generate-invoices
        [HttpPost("generate-invoices")]
        public async Task<ActionResult> GenerateInvoices()
        {
            try
            {
                await _billingService.GenerateMonthlyInvoices();
                return Ok(new { message = "Monthly invoices generated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating invoices");
                return StatusCode(500, new { error = "Failed to generate invoices" });
            }
        }

        // POST: api/v1/automation/check-overdue
        [HttpPost("check-overdue")]
        public async Task<ActionResult> CheckOverdue()
        {
            try
            {
                await _billingService.CheckOverdueInvoices();
                return Ok(new { message = "Overdue invoices checked successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking overdue invoices");
                return StatusCode(500, new { error = "Failed to check overdue invoices" });
            }
        }

        // POST: api/v1/automation/send-reminders
        [HttpPost("send-reminders")]
        public async Task<ActionResult> SendReminders()
        {
            try
            {
                await _billingService.SendPaymentReminders();
                return Ok(new { message = "Payment reminders sent successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending reminders");
                return StatusCode(500, new { error = "Failed to send reminders" });
            }
        }

        // POST: api/v1/automation/update-stats
        [HttpPost("update-stats")]
        public async Task<ActionResult> UpdateStats()
        {
            try
            {
                await _billingService.UpdatePlatformStats();
                return Ok(new { message = "Platform stats updated successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error updating stats");
                return StatusCode(500, new { error = "Failed to update stats" });
            }
        }

        // POST: api/v1/automation/check-trials
        [HttpPost("check-trials")]
        public async Task<ActionResult> CheckTrials()
        {
            try
            {
                await _trialService.SendTrialExpirationNotifications();
                return Ok(new { message = "Trial expiration notifications sent successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking trials");
                return StatusCode(500, new { error = "Failed to check trials" });
            }
        }

        // POST: api/v1/automation/process-expired-trials
        [HttpPost("process-expired-trials")]
        public async Task<ActionResult> ProcessExpiredTrials()
        {
            try
            {
                await _trialService.ProcessExpiredTrials();
                return Ok(new { message = "Expired trials processed successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error processing expired trials");
                return StatusCode(500, new { error = "Failed to process expired trials" });
            }
        }
    }
}

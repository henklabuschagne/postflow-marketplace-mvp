using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using PostFlow.API.Services;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/trial")]
    public class TrialController : ControllerBase
    {
        private readonly TrialManagementService _trialService;
        private readonly ILogger<TrialController> _logger;

        public TrialController(TrialManagementService trialService, ILogger<TrialController> logger)
        {
            _trialService = trialService;
            _logger = logger;
        }

        // GET: api/v1/trial/expiring
        [HttpGet("expiring")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetExpiringTrials()
        {
            try
            {
                var trials = await _trialService.CheckExpiringTrials();
                return Ok(trials);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting expiring trials");
                return StatusCode(500, new { error = "Failed to get expiring trials" });
            }
        }

        // GET: api/v1/trial/expired
        [HttpGet("expired")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> GetExpiredTrials()
        {
            try
            {
                var trials = await _trialService.GetExpiredTrials();
                return Ok(trials);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting expired trials");
                return StatusCode(500, new { error = "Failed to get expired trials" });
            }
        }

        // POST: api/v1/trial/send-notifications
        [HttpPost("send-notifications")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> SendNotifications()
        {
            try
            {
                await _trialService.SendTrialExpirationNotifications();
                return Ok(new { message = "Trial expiration notifications sent successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error sending trial notifications");
                return StatusCode(500, new { error = "Failed to send notifications" });
            }
        }

        // POST: api/v1/trial/process-expired
        [HttpPost("process-expired")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> ProcessExpired()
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

        // POST: api/v1/trial/extend
        [HttpPost("extend")]
        [Authorize(Roles = "super_admin")]
        public async Task<ActionResult> ExtendTrial([FromBody] ExtendTrialRequest request)
        {
            try
            {
                if (request.AdditionalDays <= 0 || request.AdditionalDays > 90)
                {
                    return BadRequest(new { error = "Additional days must be between 1 and 90" });
                }

                await _trialService.ExtendTrial(request.CompanyId, request.AdditionalDays);
                return Ok(new { message = $"Trial extended by {request.AdditionalDays} days" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error extending trial");
                return StatusCode(500, new { error = "Failed to extend trial" });
            }
        }
    }

    public class ExtendTrialRequest
    {
        public Guid CompanyId { get; set; }
        public int AdditionalDays { get; set; }
    }
}
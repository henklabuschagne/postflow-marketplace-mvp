using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using PostFlow.API.DTOs;
using PostFlow.API.Helpers;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    [Authorize]
    [ApiController]
    [Route("api/v1/notifications")]
    public class NotificationsController : ControllerBase
    {
        private readonly INotificationService _notificationService;
        private readonly IUserContext _userContext;

        public NotificationsController(INotificationService notificationService, IUserContext userContext)
        {
            _notificationService = notificationService;
            _userContext = userContext;
        }

        /// <summary>
        /// Get user notifications
        /// GET /api/notifications?unreadOnly=true&limit=50
        /// </summary>
        [HttpGet]
        public async Task<ActionResult<List<NotificationDto>>> GetNotifications(
            [FromQuery] bool unreadOnly = false,
            [FromQuery] int limit = 50)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var notifications = await _notificationService.GetUserNotificationsAsync(userId.Value, limit);
            return Ok(notifications);
        }

        /// <summary>
        /// Get unread count
        /// GET /api/notifications/unread-count
        /// </summary>
        [HttpGet("unread-count")]
        public async Task<ActionResult<UnreadCountDto>> GetUnreadCount()
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var count = await _notificationService.GetUnreadCountAsync(userId.Value);
            return Ok(new UnreadCountDto { Count = count });
        }

        /// <summary>
        /// Mark notification as read
        /// PATCH /api/notifications/{id}/read
        /// </summary>
        [HttpPatch("{id}/read")]
        public async Task<ActionResult> MarkAsRead(Guid id)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            await _notificationService.MarkAsReadAsync(id, userId.Value);
            return Ok(new { message = "Notification marked as read" });
        }

        /// <summary>
        /// Mark all as read
        /// POST /api/notifications/mark-all-read
        /// </summary>
        [HttpPost("mark-all-read")]
        public async Task<ActionResult> MarkAllAsRead()
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            await _notificationService.MarkAllAsReadAsync(userId.Value);
            return Ok(new { message = "All notifications marked as read" });
        }

        /// <summary>
        /// Mark multiple as read
        /// POST /api/notifications/mark-read
        /// </summary>
        [HttpPost("mark-read")]
        public async Task<ActionResult> MarkMultipleAsRead([FromBody] MarkNotificationsReadDto dto)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            if (dto.NotificationIds != null)
                await _notificationService.MarkMultipleAsReadAsync(dto.NotificationIds, userId.Value);
            return Ok(new { message = "Notifications marked as read" });
        }

        /// <summary>
        /// Delete notification
        /// DELETE /api/notifications/{id}
        /// </summary>
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteNotification(Guid id)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            await _notificationService.DeleteNotificationAsync(id, userId.Value);
            return Ok(new { message = "Notification deleted" });
        }

        /// <summary>
        /// Create notification (system/admin)
        /// POST /api/notifications
        /// </summary>
        [HttpPost]
        [Authorize(Roles = "SuperAdmin,Owner")]
        public async Task<ActionResult<NotificationDto>> CreateNotification([FromBody] CreateNotificationDto dto)
        {
            // DEP-017: Verify the target user belongs to the caller's company
            var tenantId = TenantGuard.GetTenantId(HttpContext);
            if (tenantId.HasValue)
            {
                var connStr = HttpContext.RequestServices.GetRequiredService<IConfiguration>()
                    .GetConnectionString("DefaultConnection");
                await using var conn = new SqlConnection(connStr);
                await conn.OpenAsync();
                var checkQuery = "SELECT COUNT(*) FROM users WHERE id = @targetUserId AND company_id = @tenantId";
                await using var cmd = new SqlCommand(checkQuery, conn);
                cmd.Parameters.AddWithValue("targetUserId", dto.UserId);
                cmd.Parameters.AddWithValue("tenantId", tenantId.Value);
                if (Convert.ToInt32(await cmd.ExecuteScalarAsync()) == 0)
                    return Forbid();
            }

            var notification = await _notificationService.CreateNotificationAsync(
                dto.UserId, dto.Type, dto.Title, dto.Message, null);
            return Ok(notification);
        }

        /// <summary>
        /// Get notification preferences
        /// GET /api/notifications/preferences
        /// </summary>
        [HttpGet("preferences")]
        public async Task<ActionResult<NotificationPreferencesDto>> GetPreferences()
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var preferences = await _notificationService.GetPreferencesAsync(userId.Value);
            return Ok(preferences);
        }

        /// <summary>
        /// Update notification preferences
        /// PATCH /api/notifications/preferences
        /// </summary>
        [HttpPatch("preferences")]
        public async Task<ActionResult<NotificationPreferencesDto>> UpdatePreferences(
            [FromBody] UpdateNotificationPreferencesDto dto)
        {
            var userId = _userContext.GetUserId();
            if (!userId.HasValue)
                return Unauthorized();
                
            var preferences = await _notificationService.UpdatePreferencesAsync(userId.Value, dto);
            return Ok(preferences);
        }
    }
}
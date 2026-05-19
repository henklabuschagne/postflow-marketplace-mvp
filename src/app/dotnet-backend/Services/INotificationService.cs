using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface INotificationService
    {
        Task<List<NotificationDto>> GetUserNotificationsAsync(Guid userId, int limit = 50);
        Task<NotificationDto> CreateNotificationAsync(Guid userId, string type, string title, string message, Dictionary<string, object>? metadata = null);
        Task MarkAsReadAsync(Guid notificationId, Guid userId);
        Task MarkAllAsReadAsync(Guid userId);
        Task MarkMultipleAsReadAsync(List<Guid> notificationIds, Guid userId);
        Task<int> GetUnreadCountAsync(Guid userId);
        Task DeleteNotificationAsync(Guid notificationId, Guid userId);
        Task<NotificationPreferencesDto> GetPreferencesAsync(Guid userId);
        Task<NotificationPreferencesDto> UpdatePreferencesAsync(Guid userId, UpdateNotificationPreferencesDto dto);
    }
}
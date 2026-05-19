using System;

namespace PostFlow.API.Services
{
    public interface IUserContext
    {
        Guid? GetCurrentUserId();
        Guid? GetCurrentCompanyId();
        string? GetCurrentUserRole();
        bool IsAuthenticated { get; }
        
        // Alias methods for compatibility
        Guid? GetUserId();
        Guid? GetCompanyId();
        Guid? GetProjectId();
    }
}
using System;
using System.Linq;
using System.Security.Claims;
using Microsoft.AspNetCore.Http;

namespace PostFlow.API.Services
{
    public class UserContext : IUserContext
    {
        private readonly IHttpContextAccessor _httpContextAccessor;

        public UserContext(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }

        public bool IsAuthenticated => _httpContextAccessor.HttpContext?.User?.Identity?.IsAuthenticated ?? false;

        public Guid? GetCurrentUserId()
        {
            var userIdClaim = _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value
                           ?? _httpContextAccessor.HttpContext?.User?.FindFirst("sub")?.Value;
            
            if (Guid.TryParse(userIdClaim, out var userId))
            {
                return userId;
            }
            
            return null;
        }

        public Guid? GetCurrentCompanyId()
        {
            var companyIdClaim = _httpContextAccessor.HttpContext?.User?.FindFirst("company_id")?.Value;
            
            if (Guid.TryParse(companyIdClaim, out var companyId))
            {
                return companyId;
            }
            
            return null;
        }

        public string? GetCurrentUserRole()
        {
            return _httpContextAccessor.HttpContext?.User?.FindFirst(ClaimTypes.Role)?.Value;
        }

        // Alias methods for compatibility
        public Guid? GetUserId() => GetCurrentUserId();
        public Guid? GetCompanyId() => GetCurrentCompanyId();
        public Guid? GetProjectId()
        {
            var projectIdClaim = _httpContextAccessor.HttpContext?.User?.FindFirst("project_id")?.Value;
            
            if (Guid.TryParse(projectIdClaim, out var projectId))
            {
                return projectId;
            }
            
            return null;
        }
    }
}
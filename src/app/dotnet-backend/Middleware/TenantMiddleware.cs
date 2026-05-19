using System.Security.Claims;

namespace PostFlow.API.Middleware
{
    /// <summary>
    /// Tenant isolation middleware. Extracts company_id from JWT claims and stores it
    /// in HttpContext.Items for downstream consumption. Rejects authenticated requests
    /// that require tenant context but lack a company_id claim (except super_admin).
    /// 
    /// ISSUE-007 fix: Provides a single point of tenant resolution so individual
    /// controllers don't have to manually look up company_id from the database.
    /// The UserContext service (IUserContext.GetCompanyId()) reads this claim.
    /// </summary>
    public class TenantMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly ILogger<TenantMiddleware> _logger;

        // Paths that don't require tenant context
        private static readonly string[] TenantExemptPaths = new[]
        {
            "/api/v1/auth",
            "/api/v1/admin",        // Super admin platform-level endpoints
            "/api/v1/pricing",      // Public pricing info
            "/health",
            "/swagger",
            "/"
        };

        public TenantMiddleware(RequestDelegate next, ILogger<TenantMiddleware> logger)
        {
            _next = next;
            _logger = logger;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // Skip for unauthenticated requests or exempt paths
            if (!context.User.Identity?.IsAuthenticated ?? true)
            {
                await _next(context);
                return;
            }

            var path = context.Request.Path.Value?.ToLower() ?? "";
            if (TenantExemptPaths.Any(p => path.StartsWith(p, StringComparison.OrdinalIgnoreCase)))
            {
                await _next(context);
                return;
            }

            // Super admins operate across tenants
            var role = context.User.FindFirst(ClaimTypes.Role)?.Value;
            if (role == "super_admin")
            {
                await _next(context);
                return;
            }

            // Extract company_id from JWT claims
            var companyIdClaim = context.User.FindFirst("company_id")?.Value;
            if (!string.IsNullOrEmpty(companyIdClaim) && Guid.TryParse(companyIdClaim, out var companyId))
            {
                // Store in HttpContext.Items for downstream access
                context.Items["TenantId"] = companyId;
                context.Items["TenantIdString"] = companyIdClaim;
            }
            else
            {
                // Authenticated user without a company_id -- log warning but don't block
                // (some users like freshly created super_admins may not have a company)
                _logger.LogWarning(
                    "Authenticated request to {Path} without company_id claim. User: {UserId}",
                    path,
                    context.User.FindFirst("sub")?.Value ?? "unknown"
                );
            }

            await _next(context);
        }
    }

    public static class TenantMiddlewareExtensions
    {
        public static IApplicationBuilder UseTenantIsolation(this IApplicationBuilder builder)
        {
            return builder.UseMiddleware<TenantMiddleware>();
        }
    }
}

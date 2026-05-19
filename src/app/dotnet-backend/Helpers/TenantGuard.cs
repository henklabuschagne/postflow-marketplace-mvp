using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Caching.Memory;
using System;
using System.Threading.Tasks;

namespace PostFlow.API.Helpers
{
    /// <summary>
    /// Centralized tenant isolation helpers.
    /// 
    /// The TenantMiddleware (registered in Program.cs) extracts company_id from the JWT
    /// and stores it in HttpContext.Items["TenantId"]. These helpers read that value and
    /// enforce company-scoped data access in SQL queries.
    ///
    /// For super_admin users, TenantId is NOT set (middleware skips them), so queries
    /// use (@tenantId IS NULL OR ...) to allow cross-tenant access.
    /// 
    /// DEP-017 fix: provides a single point of tenant enforcement instead of relying
    /// on each controller to implement it individually.
    /// </summary>
    public static class TenantGuard
    {
        /// <summary>
        /// Get the tenant (company) ID from HttpContext, set by TenantMiddleware.
        /// Returns null for super_admin or unauthenticated requests.
        /// </summary>
        public static Guid? GetTenantId(this HttpContext httpContext)
        {
            if (httpContext.Items.TryGetValue("TenantId", out var tid) && tid is Guid tenantId)
            {
                return tenantId;
            }
            return null;
        }

        /// <summary>
        /// Adds a @tenantId parameter to a SqlCommand, using DBNull.Value if no tenant
        /// is set (super_admin cross-tenant access).
        /// </summary>
        public static void AddTenantParameter(this SqlCommand cmd, HttpContext httpContext)
        {
            var tenantId = httpContext.GetTenantId();
            cmd.Parameters.AddWithValue("tenantId", (object?)tenantId ?? DBNull.Value);
        }

        /// <summary>
        /// PERF-007 fix: Check project access with short-TTL cache to avoid
        /// redundant DB queries when the same user accesses multiple endpoints
        /// for the same project in quick succession (e.g., loading shots, then comments).
        /// Cache key = "pa_{projectId}_{userId}", TTL = 2 minutes.
        /// </summary>
        public static async Task<bool> CheckTenantProjectAccessAsync(
            SqlConnection conn, Guid projectId, Guid userId, HttpContext httpContext)
        {
            // Try to get IMemoryCache from DI
            var cache = httpContext.RequestServices.GetService(typeof(IMemoryCache)) as IMemoryCache;
            var cacheKey = $"pa_{projectId}_{userId}";

            if (cache != null && cache.TryGetValue(cacheKey, out bool cachedResult))
            {
                return cachedResult;
            }

            var query = @"
                SELECT COUNT(*) FROM project_members pm
                INNER JOIN projects p ON p.id = pm.project_id
                WHERE pm.project_id = @projectId 
                  AND pm.user_id = @userId 
                  AND pm.invitation_accepted = 1
                  AND (@tenantId IS NULL OR p.company_id = @tenantId)";

            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);
            cmd.Parameters.AddWithValue("userId", userId);
            cmd.AddTenantParameter(httpContext);

            var hasAccess = Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;

            cache?.Set(cacheKey, hasAccess, TimeSpan.FromMinutes(2));

            return hasAccess;
        }

        /// <summary>
        /// Returns the standard SQL fragment for tenant-scoped project access.
        /// Use in queries that already JOIN projects as 'p'.
        /// </summary>
        public const string ProjectTenantFilter = "AND (@tenantId IS NULL OR p.company_id = @tenantId)";

        /// <summary>
        /// Returns the standard SQL fragment for tenant-scoped company queries.
        /// Use in queries on company-scoped tables (users, company_subscriptions, etc.).
        /// </summary>
        public const string CompanyTenantFilter = "AND (@tenantId IS NULL OR company_id = @tenantId)";

        /// <summary>
        /// Validates that a resolved company_id (e.g. from users table) matches the tenant ID
        /// from the JWT. Returns true if they match, or if no tenant context is set (super_admin).
        /// Use this in company-scoped controllers after resolving company_id from the DB.
        /// </summary>
        public static bool ValidateTenantMatch(HttpContext httpContext, Guid resolvedCompanyId)
        {
            var tenantId = httpContext.GetTenantId();
            // No tenant context (super_admin or exempt path) — allow
            if (!tenantId.HasValue) return true;
            // Tenant must match
            return tenantId.Value == resolvedCompanyId;
        }

        /// <summary>
        /// Verify that a project belongs to the current tenant. Use in controllers that
        /// reference a project_id but don't have the full CheckProjectAccess pattern.
        /// Returns true if project belongs to tenant or if no tenant context (super_admin).
        /// </summary>
        public static async Task<bool> VerifyProjectTenantAsync(
            SqlConnection conn, string projectId, HttpContext httpContext)
        {
            var tenantId = httpContext.GetTenantId();
            if (!tenantId.HasValue) return true; // super_admin bypass

            var query = "SELECT COUNT(*) FROM projects WHERE id = @projectId AND company_id = @tenantId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("projectId", projectId);
            cmd.Parameters.AddWithValue("tenantId", tenantId.Value);
            return Convert.ToInt32(await cmd.ExecuteScalarAsync()) > 0;
        }

        /// <summary>
        /// Overload accepting Guid projectId.
        /// </summary>
        public static async Task<bool> VerifyProjectTenantAsync(
            SqlConnection conn, Guid projectId, HttpContext httpContext)
        {
            return await VerifyProjectTenantAsync(conn, projectId.ToString(), httpContext);
        }

        /// <summary>
        /// Get the company_id for the authenticated user, cross-validated against the JWT
        /// tenant claim. Returns Guid.Empty if no company or tenant mismatch.
        /// Useful for company-scoped controllers (billing, teams, usage, etc.).
        /// </summary>
        public static async Task<Guid> GetVerifiedCompanyIdAsync(
            SqlConnection conn, Guid userId, HttpContext httpContext)
        {
            var query = "SELECT company_id FROM users WHERE id = @userId";
            await using var cmd = new SqlCommand(query, conn);
            cmd.Parameters.AddWithValue("userId", userId);

            var result = await cmd.ExecuteScalarAsync();
            if (result == null || result == DBNull.Value) return Guid.Empty;

            var companyId = (Guid)result;
            if (!ValidateTenantMatch(httpContext, companyId)) return Guid.Empty;

            return companyId;
        }
    }
}
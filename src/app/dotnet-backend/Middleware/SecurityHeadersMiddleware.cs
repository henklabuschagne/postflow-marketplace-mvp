namespace PostFlow.API.Middleware
{
    /// <summary>
    /// SEC-007 fix: Adds standard security response headers to all responses.
    /// - X-Content-Type-Options: nosniff — prevents MIME type sniffing
    /// - X-Frame-Options: DENY — prevents clickjacking via iframes
    /// - X-XSS-Protection: 0 — disables legacy XSS filter (CSP is preferred)
    /// - Referrer-Policy: strict-origin-when-cross-origin — limits referrer leakage
    /// - Content-Security-Policy: restricts resource loading origins
    /// - Strict-Transport-Security: enforces HTTPS (non-dev only)
    /// - Permissions-Policy: restricts browser feature access
    /// </summary>
    public class SecurityHeadersMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly bool _isDevelopment;

        public SecurityHeadersMiddleware(RequestDelegate next, IWebHostEnvironment env)
        {
            _next = next;
            _isDevelopment = env.IsDevelopment();
        }

        public async Task InvokeAsync(HttpContext context)
        {
            var headers = context.Response.Headers;

            // Prevent MIME-type sniffing
            headers["X-Content-Type-Options"] = "nosniff";

            // Prevent clickjacking
            headers["X-Frame-Options"] = "DENY";

            // Disable legacy XSS filter (modern browsers; CSP is the real protection)
            headers["X-XSS-Protection"] = "0";

            // Control referrer information leakage
            headers["Referrer-Policy"] = "strict-origin-when-cross-origin";

            // Restrict browser features
            headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=()";

            // Content Security Policy — API-appropriate (no inline scripts needed)
            headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'";

            // HSTS — only in non-development (requires HTTPS)
            if (!_isDevelopment)
            {
                // max-age=1 year, includeSubDomains
                headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
            }

            await _next(context);
        }
    }

    /// <summary>
    /// Extension method for registering SecurityHeadersMiddleware in the pipeline.
    /// Usage: app.UseSecurityHeaders();
    /// </summary>
    public static class SecurityHeadersMiddlewareExtensions
    {
        public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder builder)
        {
            return builder.UseMiddleware<SecurityHeadersMiddleware>();
        }
    }
}

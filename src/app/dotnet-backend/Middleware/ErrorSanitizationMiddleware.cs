using System.Text.Json;

namespace PostFlow.API.Middleware
{
    /// <summary>
    /// ISSUE-009 fix: Strips `details`, `hint`, and `message` fields from 5xx error
    /// responses in non-Development environments to prevent information disclosure.
    /// 
    /// Instead of modifying 54+ individual catch blocks across 10+ controllers,
    /// this middleware intercepts the response body and sanitizes it.
    /// Server-side logging (via _logger.LogError in each controller) is unaffected.
    /// </summary>
    public class ErrorSanitizationMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IHostEnvironment _environment;

        public ErrorSanitizationMiddleware(RequestDelegate next, IHostEnvironment environment)
        {
            _next = next;
            _environment = environment;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            // In development, pass through unmodified
            if (_environment.IsDevelopment())
            {
                await _next(context);
                return;
            }

            // Buffer the response body so we can inspect/modify it
            var originalBodyStream = context.Response.Body;
            using var memoryStream = new MemoryStream();
            context.Response.Body = memoryStream;

            await _next(context);

            memoryStream.Position = 0;

            // Only sanitize 5xx JSON responses
            if (context.Response.StatusCode >= 500 &&
                context.Response.ContentType?.Contains("application/json", StringComparison.OrdinalIgnoreCase) == true)
            {
                try
                {
                    var responseBody = await new StreamReader(memoryStream).ReadToEndAsync();
                    var doc = JsonDocument.Parse(responseBody);
                    var root = doc.RootElement;

                    // Build sanitized response: keep "error" field, strip everything else
                    var sanitized = new Dictionary<string, object>();

                    if (root.TryGetProperty("error", out var errorProp))
                    {
                        sanitized["error"] = errorProp.GetString() ?? "An internal error occurred";
                    }
                    else
                    {
                        sanitized["error"] = "An internal error occurred";
                    }

                    var sanitizedJson = JsonSerializer.Serialize(sanitized);
                    var sanitizedBytes = System.Text.Encoding.UTF8.GetBytes(sanitizedJson);

                    context.Response.Body = originalBodyStream;
                    context.Response.ContentLength = sanitizedBytes.Length;
                    await context.Response.Body.WriteAsync(sanitizedBytes);
                }
                catch
                {
                    // RES-005 fix: Log the failure so we know when sanitization is bypassed
                    var logger = context.RequestServices.GetService<ILogger<ErrorSanitizationMiddleware>>();
                    logger?.LogWarning(
                        "Failed to sanitize 5xx response for {Method} {Path} — original response passed through",
                        context.Request.Method, context.Request.Path);
                    // If we can't parse/sanitize, just write the original
                    memoryStream.Position = 0;
                    context.Response.Body = originalBodyStream;
                    await memoryStream.CopyToAsync(originalBodyStream);
                }
            }
            else
            {
                // Non-error or non-JSON: copy through unchanged
                memoryStream.Position = 0;
                context.Response.Body = originalBodyStream;
                await memoryStream.CopyToAsync(originalBodyStream);
            }
        }
    }

    public static class ErrorSanitizationMiddlewareExtensions
    {
        public static IApplicationBuilder UseErrorSanitization(this IApplicationBuilder builder)
        {
            return builder.UseMiddleware<ErrorSanitizationMiddleware>();
        }
    }
}
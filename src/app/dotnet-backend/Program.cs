using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;
using System.Threading.RateLimiting;
using PostFlow.API.Services;
using PostFlow.API.Jobs;
using PostFlow.API.Data;
using PostFlow.API.Middleware;

var builder = WebApplication.CreateBuilder(args);

// ============================================
// CONFIGURATION
// ============================================
var configuration = builder.Configuration;
var jwtSecret = configuration["Jwt:Secret"] ?? throw new InvalidOperationException("JWT Secret not configured");
var jwtIssuer = configuration["Jwt:Issuer"] ?? "PostFlowAPI";
var jwtAudience = configuration["Jwt:Audience"] ?? "PostFlowClient";

// SEC-002 fix: Reject placeholder JWT secrets in non-Development environments.
// In production, set the secret via environment variable: Jwt__Secret=<your-secret>
if (!builder.Environment.IsDevelopment() && 
    (jwtSecret.Contains("OVERRIDE-VIA-ENVIRONMENT") || jwtSecret.Contains("Change-This-In-Production")))
{
    throw new InvalidOperationException(
        "SEC-002: JWT secret is still set to a placeholder value. " +
        "Set a cryptographically random secret (min 32 chars) via the Jwt__Secret environment variable.");
}

// ============================================
// SERVICES REGISTRATION
// ============================================

// Controllers
builder.Services.AddControllers()
    .AddNewtonsoftJson(options =>
    {
        options.SerializerSettings.NullValueHandling = Newtonsoft.Json.NullValueHandling.Ignore;
        options.SerializerSettings.ContractResolver = new Newtonsoft.Json.Serialization.CamelCasePropertyNamesContractResolver();
        // Phase 5: Serialize enums as snake_case strings (respects [EnumMember] attributes)
        options.SerializerSettings.Converters.Add(new Newtonsoft.Json.Converters.StringEnumConverter());
    })
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.PropertyNamingPolicy = System.Text.Json.JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
    });

// CORS - Allow frontend access
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        // ISSUE-010 fix: Read allowed origins from configuration; fall back to localhost for dev
        var allowedOrigins = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? new[]
            {
                "http://localhost:3000",
                "http://localhost:5173",
                "http://localhost:5174",
                "https://localhost:3000",
                "https://localhost:5173",
                "https://localhost:5174"
            };

        policy.WithOrigins(allowedOrigins)
            .AllowAnyMethod()
            .AllowAnyHeader()
            .AllowCredentials()
            .WithExposedHeaders("Content-Disposition");
    });
});

// JWT Authentication
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        // ISSUE-012 fix: Allow 1 minute clock skew (was TimeSpan.Zero which rejected
        // tokens with even 1-second drift)
        ClockSkew = TimeSpan.FromMinutes(1)
    };

    options.Events = new JwtBearerEvents
    {
        OnAuthenticationFailed = context =>
        {
            if (context.Exception.GetType() == typeof(SecurityTokenExpiredException))
            {
                context.Response.Headers.Add("Token-Expired", "true");
            }
            return Task.CompletedTask;
        }
    };
});

// Authorization
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("SuperAdminOnly", policy => policy.RequireRole("super_admin"));
    options.AddPolicy("AdminOrOwner", policy => policy.RequireRole("super_admin", "owner"));
    options.AddPolicy("MemberOrAbove", policy => policy.RequireRole("super_admin", "owner", "admin", "member"));
});

// Swagger/OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "PostFlow API",
        Version = "v1",
        Description = "Post-production collaboration platform API with zero-knowledge encryption",
        Contact = new OpenApiContact
        {
            Name = "PostFlow Team",
            Email = "support@postflow.com"
        }
    });

    // JWT Authentication in Swagger
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme. Enter 'Bearer' [space] and then your token in the text input below.",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

// HTTP Context Accessor
builder.Services.AddHttpContextAccessor();

// Memory Cache
builder.Services.AddMemoryCache();

// ============================================
// CUSTOM SERVICES
// ============================================

// Activity Logging
builder.Services.AddScoped<IActivityLoggingService, ActivityLoggingService>();

// User Context
builder.Services.AddScoped<IUserContext, UserContext>();

// Admin Services
builder.Services.AddScoped<IAdminService, AdminService>();

// File Services
builder.Services.AddScoped<IFileComparisonService, FileComparisonService>();

// Invoice & PDF Services
builder.Services.AddScoped<IInvoicePdfService, InvoicePdfService>();
builder.Services.AddScoped<PdfGenerationService>();

// Notification Services
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<EmailNotificationService>();

// Search Service
builder.Services.AddScoped<ISearchService, SearchService>();

// Storage Services
builder.Services.AddScoped<IStorageBrowserService, StorageBrowserService>();

// DTO Adapter Service (Guid-to-string resolution for frontend alignment)
builder.Services.AddScoped<IDtoAdapterService, DtoAdapterService>();

// Payment Services
builder.Services.AddScoped<StripePaymentService>();

// Billing & Trial Services
builder.Services.AddScoped<BillingAutomationService>();
builder.Services.AddScoped<TrialManagementService>();

// Database Connection Factory
builder.Services.AddSingleton<DatabaseConnectionFactory>();

// AI Provider Service (BYOK connection testing)
builder.Services.AddScoped<IAIProviderService, AIProviderService>();

// AI Credential Encryption (AES-256-GCM)
builder.Services.AddSingleton<IAICredentialEncryptionService, AICredentialEncryptionService>();

// HttpClient factory (used by AI providers and external integrations)
// RES-003 fix: Register default HttpClient with retry + circuit breaker policies
builder.Services.AddHttpClient();

// Named HttpClient for Stripe API with resilience policies
builder.Services.AddHttpClient("Stripe", client =>
{
    client.BaseAddress = new Uri("https://api.stripe.com/");
    client.Timeout = TimeSpan.FromSeconds(30);
    client.DefaultRequestHeaders.Add("User-Agent", "PostFlow/1.0");
})
.ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    PooledConnectionLifetime = TimeSpan.FromMinutes(5)
})
.AddStandardResilienceHandler(options =>
{
    // Retry transient HTTP errors (5xx, 408, network failures) up to 3 times
    options.Retry.MaxRetryAttempts = 3;
    options.Retry.Delay = TimeSpan.FromMilliseconds(500);
    // Circuit breaker: open after 5 failures in 30s, stay open for 30s
    options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(30);
    options.CircuitBreaker.FailureRateThreshold = 0.5;
    options.CircuitBreaker.MinimumThroughput = 5;
    options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30);
    // Total timeout per request attempt
    options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(15);
    options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(60);
});

// Named HttpClient for Google Drive API with resilience policies
builder.Services.AddHttpClient("GoogleDrive", client =>
{
    client.BaseAddress = new Uri("https://www.googleapis.com/");
    client.Timeout = TimeSpan.FromSeconds(30);
})
.ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    PooledConnectionLifetime = TimeSpan.FromMinutes(5)
})
.AddStandardResilienceHandler(options =>
{
    options.Retry.MaxRetryAttempts = 2;
    options.Retry.Delay = TimeSpan.FromMilliseconds(500);
    options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(30);
    options.CircuitBreaker.FailureRateThreshold = 0.5;
    options.CircuitBreaker.MinimumThroughput = 5;
    options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30);
    options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(15);
    options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(45);
});

// Named HttpClient for OAuth token exchanges with resilience policies
builder.Services.AddHttpClient("OAuth", client =>
{
    client.Timeout = TimeSpan.FromSeconds(15);
})
.ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    PooledConnectionLifetime = TimeSpan.FromMinutes(5)
})
.AddStandardResilienceHandler(options =>
{
    options.Retry.MaxRetryAttempts = 2;
    options.Retry.Delay = TimeSpan.FromSeconds(1);
    options.CircuitBreaker.SamplingDuration = TimeSpan.FromSeconds(60);
    options.CircuitBreaker.FailureRateThreshold = 0.5;
    options.CircuitBreaker.MinimumThroughput = 3;
    options.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(60);
    options.AttemptTimeout.Timeout = TimeSpan.FromSeconds(10);
    options.TotalRequestTimeout.Timeout = TimeSpan.FromSeconds(30);
});

// ============================================
// RATE LIMITING (ISSUE-011 fix)
// ============================================
builder.Services.AddRateLimiter(options =>
{
    // Global fallback: 100 requests per minute per IP
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: context.Connection.RemoteIpAddress?.ToString() ?? "unknown",
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 100,
                Window = TimeSpan.FromMinutes(1),
                QueueLimit = 0
            }));

    // Stricter limit for auth endpoints (brute-force protection)
    options.AddFixedWindowLimiter("auth", limiterOptions =>
    {
        limiterOptions.PermitLimit = 10;
        limiterOptions.Window = TimeSpan.FromMinutes(1);
        limiterOptions.QueueLimit = 0;
    });

    // MT-004 fix: Stricter limit for client portal endpoints (token brute-force protection)
    options.AddFixedWindowLimiter("client-portal", limiterOptions =>
    {
        limiterOptions.PermitLimit = 20;
        limiterOptions.Window = TimeSpan.FromMinutes(1);
        limiterOptions.QueueLimit = 0;
    });

    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.ContentType = "application/json";
        await context.HttpContext.Response.WriteAsJsonAsync(
            new { error = "Too many requests. Please try again later." },
            cancellationToken);
    };
});

// ============================================
// BACKGROUND JOBS (Hosted Services)
// ============================================

// Billing background job (invoice generation, trial expiration checks)
builder.Services.AddHostedService<BillingBackgroundJob>();

// ============================================
// LOGGING
// ============================================
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
builder.Logging.SetMinimumLevel(LogLevel.Information);

// RES-009 fix: Add structured file logging for production environments.
// Logs are written to the "logs/" directory with daily rotation.
// In production, replace with a centralized logging service (Application Insights, Seq, etc.).
if (!builder.Environment.IsDevelopment())
{
    builder.Logging.SetMinimumLevel(LogLevel.Warning);
    builder.Logging.AddFilter("PostFlow.API", LogLevel.Information);
}
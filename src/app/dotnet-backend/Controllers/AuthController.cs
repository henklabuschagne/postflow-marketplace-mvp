using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.Data.SqlClient;
using System.Security.Cryptography;
using Microsoft.AspNetCore.RateLimiting;
using PostFlow.API.DTOs;
using BCrypt.Net;

namespace PostFlow.API.Controllers
{
    [ApiController]
    [Route("api/v1/auth")]
    [EnableRateLimiting("auth")]
    public class AuthController : ControllerBase
    {
        private readonly string _connectionString;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthController> _logger;

        public AuthController(IConfiguration configuration, ILogger<AuthController> logger)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection") 
                ?? throw new InvalidOperationException("DefaultConnection string is not configured");
            _configuration = configuration;
            _logger = logger;
        }

        // POST: api/v1/auth/login
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<ActionResult> Login([FromBody] LoginDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("sp_GetUserByEmail", conn);
                cmd.CommandType = System.Data.CommandType.StoredProcedure;
                cmd.Parameters.AddWithValue("@Email", dto.Email.ToLower());

                await using var reader = await cmd.ExecuteReaderAsync();
                
                if (!await reader.ReadAsync())
                {
                    return Unauthorized(new { error = "Invalid email or password" });
                }

                var userId = reader.GetGuid(reader.GetOrdinal("id"));
                var companyId = reader.IsDBNull(reader.GetOrdinal("company_id")) ? (Guid?)null : reader.GetGuid(reader.GetOrdinal("company_id"));
                var email = reader.GetString(reader.GetOrdinal("email"));
                var passwordHash = reader.GetString(reader.GetOrdinal("password_hash"));
                var fullName = reader.GetString(reader.GetOrdinal("full_name"));
                var avatarUrl = reader.IsDBNull(reader.GetOrdinal("avatar_url")) ? null : reader.GetString(reader.GetOrdinal("avatar_url"));
                var globalRole = reader.GetString(reader.GetOrdinal("global_role"));
                var salt = reader.IsDBNull(reader.GetOrdinal("salt")) ? null : reader.GetString(reader.GetOrdinal("salt"));
                var encryptedDek = reader.IsDBNull(reader.GetOrdinal("encrypted_dek")) ? null : reader.GetString(reader.GetOrdinal("encrypted_dek"));
                var isActive = reader.GetBoolean(reader.GetOrdinal("is_active"));
                var createdAt = reader.GetDateTime(reader.GetOrdinal("created_at"));

                await reader.CloseAsync();

                // ADV-001 fix: Reject deactivated users before password check
                if (!isActive)
                {
                    return Unauthorized(new { error = "Account is deactivated" });
                }

                if (!VerifyPassword(dto.Password, passwordHash))
                {
                    return Unauthorized(new { error = "Invalid email or password" });
                }

                // SEC-001 fix: Upgrade legacy SHA256 hashes to BCrypt on successful login
                if (!passwordHash.StartsWith("$2a$") && !passwordHash.StartsWith("$2b$") && !passwordHash.StartsWith("$2y$"))
                {
                    var upgradedHash = HashPassword(dto.Password);
                    await using var upgradeCmd = new SqlCommand(
                        "UPDATE users SET password_hash = @NewHash, updated_at = GETUTCDATE() WHERE id = @UserId", conn);
                    upgradeCmd.Parameters.AddWithValue("NewHash", upgradedHash);
                    upgradeCmd.Parameters.AddWithValue("UserId", userId);
                    await upgradeCmd.ExecuteNonQueryAsync();
                    _logger.LogInformation("SEC-001: Upgraded password hash to BCrypt for user {UserId}", userId);
                }

                var token = GenerateJwtToken(userId, email, globalRole, companyId);
                var refreshToken = GenerateRefreshToken();

                await SaveRefreshToken(conn, userId, refreshToken);
                await UpdateLastLogin(conn, userId);

                object company = null;
                if (companyId.HasValue)
                {
                    await using var companyCmd = new SqlCommand("sp_GetCompanyById", conn);
                    companyCmd.CommandType = System.Data.CommandType.StoredProcedure;
                    companyCmd.Parameters.AddWithValue("@CompanyId", companyId.Value);
                    await using var companyReader = await companyCmd.ExecuteReaderAsync();
                    
                    if (await companyReader.ReadAsync())
                    {
                        // Use named ordinals to match sp_GetCompanyById column order:
                        // id, name, slug, logo_url, salt, is_active, created_at, updated_at
                        company = new
                        {
                            id = companyReader.GetGuid(companyReader.GetOrdinal("id")),
                            name = companyReader.GetString(companyReader.GetOrdinal("name")),
                            salt = companyReader.IsDBNull(companyReader.GetOrdinal("salt")) ? null : companyReader.GetString(companyReader.GetOrdinal("salt")),
                            createdAt = companyReader.GetDateTime(companyReader.GetOrdinal("created_at"))
                        };
                    }
                    await companyReader.CloseAsync();
                }

                return Ok(new
                {
                    accessToken = token,
                    refreshToken = refreshToken,
                    user = new
                    {
                        id = userId,
                        email = email,
                        fullName = fullName,
                        avatarUrl = avatarUrl,
                        globalRole = globalRole,
                        companyId = companyId,
                        salt = salt,
                        encryptedDek = encryptedDek,
                        isActive = isActive,
                        createdAt = createdAt
                    },
                    company = company
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login failed");
                // SEC-004 fix: don't expose ex.Message to clients
                return StatusCode(500, new { error = "Login failed" });
            }
        }

        // POST: api/v1/auth/register
        [AllowAnonymous]
        [HttpPost("register")]
        public async Task<ActionResult> Register([FromBody] RegisterDto dto)
        {
            try
            {
                _logger.LogInformation("Registration attempt for email: {Email}", dto.Email);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // SPA-001 fix: Wrap entire registration in a transaction to prevent
                // orphan companies on partial failure and TOCTOU on email uniqueness
                await using var transaction = conn.BeginTransaction();

                try
                {
                    await using var checkCmd = new SqlCommand("sp_CheckEmailExists", conn, transaction);
                    checkCmd.CommandType = System.Data.CommandType.StoredProcedure;
                    checkCmd.Parameters.AddWithValue("@Email", dto.Email.ToLower());
                    
                    var result = await checkCmd.ExecuteScalarAsync();
                    var exists = result != null && (int)result > 0;
                    if (exists)
                    {
                        _logger.LogWarning("Registration failed: Email {Email} already exists", dto.Email);
                        await transaction.RollbackAsync();
                        return BadRequest(new { error = "Email already registered" });
                    }

                    var passwordHash = HashPassword(dto.Password);
                    var userId = Guid.NewGuid();
                    var companyId = Guid.NewGuid();
                    var companySalt = dto.CompanySalt ?? GenerateSalt();
                    var userSalt = dto.UserSalt ?? GenerateSalt();

                    _logger.LogInformation("Creating company for user: {Email}", dto.Email);

                    await using var companyCmd = new SqlCommand("sp_CreateCompany", conn, transaction);
                    companyCmd.CommandType = System.Data.CommandType.StoredProcedure;
                    companyCmd.Parameters.AddWithValue("@Id", companyId);
                    companyCmd.Parameters.AddWithValue("@Name", dto.CompanyName ?? $"{dto.FullName}'s Company");
                    companyCmd.Parameters.AddWithValue("@Salt", companySalt);
                    await companyCmd.ExecuteNonQueryAsync();

                    _logger.LogInformation("Company created with ID: {CompanyId}", companyId);

                    await using var userCmd = new SqlCommand("sp_CreateUser", conn, transaction);
                    userCmd.CommandType = System.Data.CommandType.StoredProcedure;
                    userCmd.Parameters.AddWithValue("@Id", userId);
                    userCmd.Parameters.AddWithValue("@Email", dto.Email.ToLower());
                    userCmd.Parameters.AddWithValue("@PasswordHash", passwordHash);
                    userCmd.Parameters.AddWithValue("@FullName", dto.FullName);
                    userCmd.Parameters.AddWithValue("@CompanyId", companyId);
                    userCmd.Parameters.AddWithValue("@GlobalRole", "owner");
                    userCmd.Parameters.AddWithValue("@Salt", userSalt);
                    userCmd.Parameters.AddWithValue("@EncryptedDek", (object)dto.EncryptedDek ?? DBNull.Value);
                    await userCmd.ExecuteNonQueryAsync();

                    _logger.LogInformation("User created with ID: {UserId}", userId);

                    var selectedTier = dto.SubscriptionTier ?? "trial";
                    // ADV-002 fix: Only "trial" tier is allowed during registration.
                    // Paid tiers must go through the upgrade + payment flow.
                    var allowedRegistrationTiers = new HashSet<string> { "trial" };
                    if (!allowedRegistrationTiers.Contains(selectedTier))
                    {
                        await transaction.RollbackAsync();
                        return BadRequest(new { error = "Only trial tier is available during registration. Upgrade to paid tiers after registration." });
                    }
                    var billingPeriod = dto.BillingPeriod ?? "monthly";
                    var isTrial = selectedTier == "trial";
                    
                    _logger.LogInformation("Creating subscription for company {CompanyId} with tier: {Tier}", companyId, selectedTier);

                    await using var subCmd = new SqlCommand("sp_CreateSubscription", conn, transaction);
                    subCmd.CommandType = System.Data.CommandType.StoredProcedure;
                    subCmd.Parameters.AddWithValue("@Id", Guid.NewGuid());
                    subCmd.Parameters.AddWithValue("@CompanyId", companyId);
                    subCmd.Parameters.AddWithValue("@Tier", selectedTier);
                    subCmd.Parameters.AddWithValue("@BillingPeriod", billingPeriod);
                    subCmd.Parameters.AddWithValue("@IsTrial", isTrial);
                    subCmd.Parameters.AddWithValue("@TrialEndsAt", isTrial ? DateTime.UtcNow.AddDays(60) : (object)DBNull.Value);
                    await subCmd.ExecuteNonQueryAsync();

                    _logger.LogInformation("Subscription created successfully");

                    var token = GenerateJwtToken(userId, dto.Email, "owner", companyId);
                    var refreshToken = GenerateRefreshToken();
                    await SaveRefreshToken(conn, userId, refreshToken, transaction);

                    await transaction.CommitAsync();

                    return Ok(new
                    {
                        accessToken = token,
                        refreshToken = refreshToken,
                        user = new
                        {
                            id = userId,
                            email = dto.Email.ToLower(),
                            fullName = dto.FullName,
                            globalRole = "owner",
                            companyId = companyId,
                            salt = userSalt,
                            encryptedDek = dto.EncryptedDek,
                            isActive = true,
                            createdAt = DateTime.UtcNow
                        },
                        company = new
                        {
                            id = companyId,
                            name = dto.CompanyName ?? $"{dto.FullName}'s Company",
                            salt = companySalt,
                            createdAt = DateTime.UtcNow
                        }
                    });
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            }
            catch (SqlException sqlEx)
            {
                _logger.LogError(sqlEx, "Database error during registration. Code: {Code}, Message: {Message}", sqlEx.Number, sqlEx.Message);
                // SEC-004 fix: strip SQL error details from client response
                return StatusCode(500, new 
                { 
                    error = "Registration failed due to a database error. Please ensure all required tables and pricing tiers exist."
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Registration failed for email: {Email}", dto.Email);
                // SEC-004 fix: don't expose ex.Message or stack trace to clients
                return StatusCode(500, new 
                { 
                    error = "Registration failed"
                });
            }
        }

        // POST: api/v1/auth/refresh
        [AllowAnonymous]
        [HttpPost("refresh")]
        public async Task<ActionResult> RefreshToken([FromBody] RefreshTokenDto dto)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // SPA-002 fix: Atomic validate-revoke-save in a single transaction
                // to prevent concurrent refresh requests from both succeeding
                await using var transaction = conn.BeginTransaction();

                try
                {
                    // Atomically validate and revoke the old token in one UPDATE + SELECT
                    // This ensures only the first concurrent request succeeds
                    var atomicQuery = @"
                        UPDATE refresh_tokens SET is_revoked = 1, revoked_at = GETUTCDATE()
                        OUTPUT deleted.user_id
                        WHERE token = @Token AND is_revoked = 0 AND expires_at > GETUTCDATE()";

                    await using var revokeCmd = new SqlCommand(atomicQuery, conn, transaction);
                    revokeCmd.Parameters.AddWithValue("@Token", dto.RefreshToken);
                    var revokedUserId = await revokeCmd.ExecuteScalarAsync();

                    if (revokedUserId == null)
                    {
                        await transaction.RollbackAsync();
                        return Unauthorized(new { error = "Invalid or expired refresh token" });
                    }

                    var userId = (Guid)revokedUserId;

                    // Fetch user details for the new JWT
                    var userQuery = "SELECT email, global_role, company_id FROM users WHERE id = @userId AND is_active = 1";
                    await using var userCmd = new SqlCommand(userQuery, conn, transaction);
                    userCmd.Parameters.AddWithValue("userId", userId);

                    string email;
                    string globalRole;
                    Guid? companyId;

                    await using (var reader = await userCmd.ExecuteReaderAsync())
                    {
                        if (!await reader.ReadAsync())
                        {
                            await transaction.RollbackAsync();
                            return Unauthorized(new { error = "User account is deactivated" });
                        }

                        email = reader.GetString(reader.GetOrdinal("email"));
                        globalRole = reader.GetString(reader.GetOrdinal("global_role"));
                        companyId = reader.IsDBNull(reader.GetOrdinal("company_id"))
                            ? (Guid?)null
                            : reader.GetGuid(reader.GetOrdinal("company_id"));
                    }

                    var newAccessToken = GenerateJwtToken(userId, email, globalRole, companyId);
                    var newRefreshToken = GenerateRefreshToken();
                    await SaveRefreshToken(conn, userId, newRefreshToken, transaction);

                    await transaction.CommitAsync();

                    return Ok(new
                    {
                        accessToken = newAccessToken,
                        refreshToken = newRefreshToken
                    });
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Token refresh failed");
                // SEC-004 fix: strip exception details
                return StatusCode(500, new { error = "Token refresh failed" });
            }
        }

        // POST: api/v1/auth/logout
        [Authorize]
        [HttpPost("logout")]
        public async Task<ActionResult> Logout([FromBody] LogoutDto dto)
        {
            try
            {
                var userId = Guid.Parse(User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // ADV-009 fix: Scope token revocation to the authenticated user
                // to prevent cross-user token revocation
                await RevokeRefreshToken(conn, dto.RefreshToken, userId);

                return Ok(new { message = "Logged out successfully" });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Logout failed");
                // SEC-004 fix: strip exception details
                return StatusCode(500, new { error = "Logout failed" });
            }
        }

        // GET: api/v1/auth/test - Test endpoint to verify API is working
        [AllowAnonymous]
        [HttpGet("test")]
        public ActionResult Test()
        {
            return Ok(new 
            { 
                message = "Auth endpoint is working",
                timestamp = DateTime.UtcNow,
                server = "PostFlow API"
            });
        }

        // GET: api/v1/auth/verify - Verify JWT token
        [Authorize]
        [HttpGet("verify")]
        public ActionResult VerifyToken()
        {
            var userId = User.FindFirst("sub")?.Value ?? User.FindFirst("uid")?.Value;
            var email = User.FindFirst(System.IdentityModel.Tokens.Jwt.JwtRegisteredClaimNames.Email)?.Value;
            var role = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value;

            return Ok(new 
            { 
                message = "Token is valid",
                userId = userId,
                email = email,
                role = role,
                timestamp = DateTime.UtcNow
            });
        }

        // GET: api/v1/auth/super-admin-exists - Check if super admin exists
        [AllowAnonymous]
        [HttpGet("super-admin-exists")]
        public async Task<ActionResult> CheckSuperAdminExists()
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                await using var cmd = new SqlCommand("SELECT COUNT(*) FROM users WHERE global_role = 'super_admin'", conn);
                var count = (int)(await cmd.ExecuteScalarAsync() ?? 0);

                return Ok(new { exists = count > 0 });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error checking if super admin exists");
                return StatusCode(500, new { error = "Failed to check super admin status" });
            }
        }

        // POST: api/v1/auth/setup-super-admin - Create the first super admin account
        [AllowAnonymous]
        [HttpPost("setup-super-admin")]
        public async Task<ActionResult> SetupSuperAdmin([FromBody] SetupSuperAdminDto dto)
        {
            try
            {
                // SEC-003 fix: In non-Development environments, require a setup token
                // Set via environment variable: SuperAdmin__SetupToken=<random-secret>
                var env = _configuration["ASPNETCORE_ENVIRONMENT"] ?? "Production";
                if (env != "Development")
                {
                    var expectedSetupToken = _configuration["SuperAdmin:SetupToken"];
                    if (string.IsNullOrEmpty(expectedSetupToken))
                    {
                        _logger.LogWarning("SEC-003: setup-super-admin called but SuperAdmin:SetupToken is not configured. Endpoint disabled in non-Development.");
                        return NotFound(); // Hide the endpoint entirely
                    }
                    var providedToken = Request.Headers["X-Setup-Token"].FirstOrDefault();
                    if (providedToken != expectedSetupToken)
                    {
                        _logger.LogWarning("SEC-003: setup-super-admin called with invalid or missing X-Setup-Token header.");
                        return NotFound(); // Don't reveal endpoint exists
                    }
                }

                _logger.LogInformation("Super Admin setup attempt for email: {Email}", dto.Email);

                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                // ADV-003 fix: Wrap in SERIALIZABLE transaction to prevent race condition
                // where two concurrent requests both see adminCount=0 and both create super admins
                await using var transaction = conn.BeginTransaction(System.Data.IsolationLevel.Serializable);

                try
                {
                    // Check if any super admin already exists (SERIALIZABLE prevents concurrent reads)
                    await using var checkAdminCmd = new SqlCommand(
                        "SELECT COUNT(*) FROM users WITH (HOLDLOCK) WHERE global_role = 'super_admin'", conn, transaction);
                    var adminCountResult = await checkAdminCmd.ExecuteScalarAsync();
                    var adminCount = adminCountResult != null ? (int)adminCountResult : 0;

                    if (adminCount > 0)
                    {
                        _logger.LogWarning("Super Admin setup failed: Super admin already exists");
                        await transaction.RollbackAsync();
                        return BadRequest(new { error = "Super admin already exists. Only one super admin account is allowed during initial setup." });
                    }

                    // Check if email already exists
                    await using var checkCmd = new SqlCommand(
                        "SELECT COUNT(*) FROM users WITH (HOLDLOCK) WHERE email = @Email", conn, transaction);
                    checkCmd.Parameters.AddWithValue("@Email", dto.Email.ToLower());
                    
                    var result = await checkCmd.ExecuteScalarAsync();
                    var exists = result != null && (int)result > 0;
                    if (exists)
                    {
                        _logger.LogWarning("Super Admin setup failed: Email {Email} already exists", dto.Email);
                        await transaction.RollbackAsync();
                        return BadRequest(new { error = "Email already registered" });
                    }

                    var passwordHash = HashPassword(dto.Password);
                    var userId = Guid.NewGuid();
                    var userSalt = GenerateSalt();

                    _logger.LogInformation("Creating super admin user: {Email}", dto.Email);

                    // Create super admin user without a company
                    await using var userCmd = new SqlCommand(
                        @"INSERT INTO users (id, email, password_hash, full_name, global_role, salt, is_active, created_at, updated_at)
                          VALUES (@Id, @Email, @PasswordHash, @FullName, 'super_admin', @Salt, 1, GETUTCDATE(), GETUTCDATE())", 
                        conn, transaction);
                    userCmd.Parameters.AddWithValue("@Id", userId);
                    userCmd.Parameters.AddWithValue("@Email", dto.Email.ToLower());
                    userCmd.Parameters.AddWithValue("@PasswordHash", passwordHash);
                    userCmd.Parameters.AddWithValue("@FullName", dto.FullName);
                    userCmd.Parameters.AddWithValue("@Salt", userSalt);
                    await userCmd.ExecuteNonQueryAsync();

                    await transaction.CommitAsync();

                    _logger.LogInformation("Super Admin user created with ID: {UserId}", userId);

                    return Ok(new
                    {
                        message = "Super Admin account created successfully",
                        user = new
                        {
                            id = userId,
                            email = dto.Email.ToLower(),
                            fullName = dto.FullName,
                            globalRole = "super_admin",
                            salt = userSalt,
                            isActive = true,
                            createdAt = DateTime.UtcNow
                        }
                    });
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            }
            catch (SqlException sqlEx)
            {
                _logger.LogError(sqlEx, "Database error during super admin setup. Code: {Code}, Message: {Message}", sqlEx.Number, sqlEx.Message);
                // SEC-004 fix: strip SQL error details from client response
                return StatusCode(500, new 
                { 
                    error = "Database error during super admin setup"
                });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Super admin setup failed for email: {Email}", dto.Email);
                // SEC-004 fix: don't expose ex.Message or stack trace
                return StatusCode(500, new 
                { 
                    error = "Super admin setup failed"
                });
            }
        }

        // Helper methods
        private string GenerateJwtToken(Guid userId, string email, string role)
        {
            return GenerateJwtToken(userId, email, role, null);
        }

        private string GenerateJwtToken(Guid userId, string email, string role, Guid? companyId)
        {
            var secret = _configuration["Jwt:Secret"] 
                ?? throw new InvalidOperationException("JWT Secret is not configured");
            var issuer = _configuration["Jwt:Issuer"] 
                ?? throw new InvalidOperationException("JWT Issuer is not configured");
            var audience = _configuration["Jwt:Audience"] 
                ?? throw new InvalidOperationException("JWT Audience is not configured");
            var expirationMinutes = int.Parse(_configuration["Jwt:ExpirationMinutes"] ?? "60");

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new Claim("sub", userId.ToString()),
                new Claim("uid", userId.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, email),
                new Claim(ClaimTypes.Role, role),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            // Include company_id in JWT so tenant middleware can enforce isolation
            if (companyId.HasValue)
            {
                claims.Add(new Claim("company_id", companyId.Value.ToString()));
            }

            var token = new JwtSecurityToken(
                issuer: issuer,
                audience: audience,
                claims: claims,
                expires: DateTime.UtcNow.AddMinutes(expirationMinutes),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private string GenerateRefreshToken()
        {
            var randomBytes = new byte[32];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomBytes);
            return Convert.ToBase64String(randomBytes);
        }

        private async Task SaveRefreshToken(SqlConnection conn, Guid userId, string token)
        {
            await using var cmd = new SqlCommand("sp_SaveRefreshToken", conn);
            cmd.CommandType = System.Data.CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@Id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("@UserId", userId);
            cmd.Parameters.AddWithValue("@Token", token);
            await cmd.ExecuteNonQueryAsync();
        }

        // SPA-001 fix: Transaction-aware overload for registration flow
        private async Task SaveRefreshToken(SqlConnection conn, Guid userId, string token, SqlTransaction transaction)
        {
            await using var cmd = new SqlCommand("sp_SaveRefreshToken", conn, transaction);
            cmd.CommandType = System.Data.CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@Id", Guid.NewGuid());
            cmd.Parameters.AddWithValue("@UserId", userId);
            cmd.Parameters.AddWithValue("@Token", token);
            await cmd.ExecuteNonQueryAsync();
        }

        private async Task RevokeRefreshToken(SqlConnection conn, string token)
        {
            await using var cmd = new SqlCommand("sp_RevokeRefreshToken", conn);
            cmd.CommandType = System.Data.CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@Token", token);
            await cmd.ExecuteNonQueryAsync();
        }

        // ADV-009 fix: Overload to scope token revocation to a specific user
        private async Task RevokeRefreshToken(SqlConnection conn, string token, Guid userId)
        {
            await using var cmd = new SqlCommand("sp_RevokeRefreshToken", conn);
            cmd.CommandType = System.Data.CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@Token", token);
            cmd.Parameters.AddWithValue("@UserId", userId);
            await cmd.ExecuteNonQueryAsync();
        }

        private async Task UpdateLastLogin(SqlConnection conn, Guid userId)
        {
            await using var cmd = new SqlCommand("sp_UpdateLastLogin", conn);
            cmd.CommandType = System.Data.CommandType.StoredProcedure;
            cmd.Parameters.AddWithValue("@UserId", userId);
            await cmd.ExecuteNonQueryAsync();
        }

        private string HashPassword(string password)
        {
            // SEC-001 fix: Use BCrypt with work factor 12 instead of unsalted SHA256.
            // BCrypt includes a per-password salt and is intentionally slow,
            // making rainbow-table and brute-force attacks infeasible.
            return BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);
        }

        private bool VerifyPassword(string password, string hash)
        {
            // SEC-001 fix: Support both BCrypt ($2a$/$2b$ prefix) and legacy SHA256
            // hashes during migration. Once all users have re-authenticated and their
            // hashes have been upgraded, remove the SHA256 fallback.
            if (hash.StartsWith("$2a$") || hash.StartsWith("$2b$") || hash.StartsWith("$2y$"))
            {
                // BCrypt hash — use constant-time verification
                return BCrypt.Net.BCrypt.Verify(password, hash);
            }

            // Legacy SHA256 fallback — migrate on successful verification
            using var sha256 = SHA256.Create();
            var bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(password));
            var computedHash = Convert.ToBase64String(bytes);

            if (computedHash == hash)
            {
                // Password matches legacy hash — caller should re-hash with BCrypt.
                // Logged so operators can track migration progress.
                _logger.LogInformation("SEC-001: Legacy SHA256 hash detected. Password will be upgraded to BCrypt on next save.");
                return true;
            }

            return false;
        }

        private string GenerateSalt()
        {
            var randomBytes = new byte[32];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomBytes);
            return Convert.ToBase64String(randomBytes);
        }
    }
}
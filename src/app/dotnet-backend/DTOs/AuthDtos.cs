using System;

namespace PostFlow.API.DTOs
{
    // ============================================
    // AUTH DTOs
    // ============================================

    public class LoginDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
    }

    public class RegisterDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? CompanyName { get; set; }
        public string? UserSalt { get; set; }
        public string? CompanySalt { get; set; }
        public string? EncryptedDek { get; set; }  // Client-side encrypted DEK
        public string? SubscriptionTier { get; set; } // trial, per_project, professional, enterprise
        public string? BillingPeriod { get; set; } // monthly, yearly
    }

    public class RefreshTokenDto
    {
        public string RefreshToken { get; set; } = string.Empty;
    }

    public class LogoutDto
    {
        public string RefreshToken { get; set; } = string.Empty;
    }

    public class SetupSuperAdminDto
    {
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string? UserSalt { get; set; }
    }

    // Response DTOs
    public class AuthResponseDto
    {
        public string Token { get; set; } = string.Empty;
        public string RefreshToken { get; set; } = string.Empty;
        public Guid UserId { get; set; }
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public Guid? CompanyId { get; set; }
        public string? CompanyName { get; set; }
        public DateTime ExpiresAt { get; set; }
    }

    public class UserProfileDto
    {
        public Guid Id { get; set; }
        public string Email { get; set; } = string.Empty;
        public string FullName { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public Guid? CompanyId { get; set; }
        public string? CompanyName { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? AvatarUrl { get; set; }
        public string? UserSalt { get; set; }
        public string? EncryptedDek { get; set; }
    }
}

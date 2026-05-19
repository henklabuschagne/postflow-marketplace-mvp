using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class BillingStatusDto
    {
        public SubscriptionDto Subscription { get; set; } = new();
        public string Tier { get; set; } = string.Empty;
        public bool IsTrial { get; set; }
        public int TrialDaysRemaining { get; set; }
        public DateTime? TrialEndsAt { get; set; }
        public DateTime? BillingStartsAt { get; set; }
        public DateTime? NextBillingDate { get; set; }
        public DateTime? CurrentPeriodEnd { get; set; }
        public PricingTierLimitsDto Limits { get; set; } = new();
        public UsageDto Usage { get; set; } = new();
        public bool CanCreateProject { get; set; }
        public bool CanInviteUser { get; set; }
        // SM-002 fix: surface payment overdue state
        public bool HasOverdueInvoice { get; set; }
        public int OverdueInvoiceCount { get; set; }
    }

    public class SubscriptionDto
    {
        public Guid Id { get; set; }
        public Guid CompanyId { get; set; }
        public string Tier { get; set; } = string.Empty;
        public string BillingPeriod { get; set; } = string.Empty;
        public bool IsActive { get; set; }
        public bool IsTrial { get; set; }
        public DateTime? TrialEndsAt { get; set; }
        public DateTime? SubscriptionStartsAt { get; set; }
        public DateTime? SubscriptionEndsAt { get; set; }
        public bool AutoRenew { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
    }

    public class PricingTierLimitsDto
    {
        public string Tier { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public int? MaxProjects { get; set; }
        public int? MaxUsers { get; set; }
        public int? StorageGB { get; set; }
        public int TrialDays { get; set; }
        public Dictionary<string, bool> Features { get; set; } = new();
    }

    public class UsageDto
    {
        public int Projects { get; set; }
        public int Users { get; set; }
        public long StorageUsedBytes { get; set; }
    }

    public class UpgradeSubscriptionDto
    {
        public string NewTier { get; set; } = string.Empty;
        public string BillingPeriod { get; set; } = string.Empty;
    }
}
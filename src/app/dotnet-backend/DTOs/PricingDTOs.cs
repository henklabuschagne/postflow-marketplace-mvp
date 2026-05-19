using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class PricingTierDto
    {
        public Guid Id { get; set; }
        public string Tier { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal PriceMonthly { get; set; }
        public decimal PriceYearly { get; set; }
        public decimal Price { get; set; }
        public int? MaxProjects { get; set; }
        public int? MaxUsers { get; set; }
        public int? MaxStorageGb { get; set; }
        public int? StorageGB { get; set; }
        public int TrialDays { get; set; }
        public List<string> Features { get; set; } = new List<string>();
        public bool IsActive { get; set; }
        public DateTime? CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
    }

    public class UpsertPricingTierDto
    {
        public string Tier { get; set; } = string.Empty;
        public string Name { get; set; } = string.Empty;
        public string? Description { get; set; }
        public decimal PriceMonthly { get; set; }
        public decimal PriceYearly { get; set; }
        public int? MaxProjects { get; set; }
        public int? MaxUsers { get; set; }
        public int? MaxStorageGb { get; set; }
        public List<string>? Features { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class InvoiceDto
    {
        public Guid Id { get; set; }
        public Guid CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string InvoiceNumber { get; set; } = string.Empty;
        public Guid? SubscriptionId { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime BillingPeriodStart { get; set; }
        public DateTime BillingPeriodEnd { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime DueDate { get; set; }
        public DateTime? PaidDate { get; set; }
        public DateTime? PaidAt { get; set; }
        public decimal Subtotal { get; set; }
        public decimal TaxRate { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal Amount { get; set; }
        public string Currency { get; set; } = "USD";
        public List<InvoiceLineItemDto>? LineItems { get; set; }
        public string? PaymentMethod { get; set; }
        public string? PaymentReference { get; set; }
        public string? PaymentNotes { get; set; }
        public string? Notes { get; set; }
        public string? PdfUrl { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class InvoiceLineItemDto
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public string Description { get; set; } = string.Empty;
        public decimal Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal LineTotal { get; set; }
        public Dictionary<string, object>? Metadata { get; set; }
    }

    public class InvoiceDetailDto
    {
        public InvoiceDto Invoice { get; set; } = new();
        public List<InvoiceLineItemDto> LineItems { get; set; } = new List<InvoiceLineItemDto>();
    }

    public class CreateInvoiceDto
    {
        public Guid SubscriptionId { get; set; }
        public DateTime BillingPeriodStart { get; set; }
        public DateTime BillingPeriodEnd { get; set; }
    }

    public class MarkInvoicePaidDto
    {
        public string PaymentMethod { get; set; } = string.Empty;
        public string? PaymentReference { get; set; }
        public string? Notes { get; set; }
        public DateTime? PaidDate { get; set; }
    }
}
using System;
using System.Collections.Generic;

namespace PostFlow.API.DTOs
{
    public class InvoicePdfResponseDto
    {
        public string PdfUrl { get; set; } = string.Empty;
    }

    public class GeneratePdfResponseDto
    {
        public string PdfUrl { get; set; } = string.Empty;
    }

    public class PdfUrlResponseDto
    {
        public string PdfUrl { get; set; } = string.Empty;
    }

    public class SendInvoiceEmailDto
    {
        public string Email { get; set; } = string.Empty;
    }

    public class EmailPdfDto
    {
        public string Email { get; set; } = string.Empty;
    }

    public class EmailPdfResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public class InvoiceAuditLogDto
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public string Action { get; set; } = string.Empty;
        public string? DownloadedBy { get; set; }
        public DateTime Timestamp { get; set; }
        public string? IpAddress { get; set; }
    }

    public class InvoiceDownloadHistoryDto
    {
        public Guid Id { get; set; }
        public Guid InvoiceId { get; set; }
        public string Action { get; set; } = string.Empty;
        public string? DownloadedBy { get; set; }
        public DateTime DownloadedAt { get; set; }
        public string? IpAddress { get; set; }
        public string? UserAgent { get; set; }
    }
}
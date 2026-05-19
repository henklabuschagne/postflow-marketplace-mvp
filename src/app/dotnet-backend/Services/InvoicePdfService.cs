using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using PostFlow.API.DTOs;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace PostFlow.API.Services
{
    public class InvoicePdfService : IInvoicePdfService
    {
        private readonly string _connectionString;
        private readonly ILogger<InvoicePdfService> _logger;
        private readonly EmailNotificationService _emailService;

        public InvoicePdfService(
            IConfiguration configuration,
            ILogger<InvoicePdfService> logger,
            EmailNotificationService emailService)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing connection string");
            _logger = logger;
            _emailService = emailService;

            // QuestPDF license (Community = free for revenue < $1M)
            QuestPDF.Settings.License = LicenseType.Community;
        }

        public async Task<byte[]> GenerateInvoicePdfAsync(Guid invoiceId)
        {
            var invoice = await GetInvoiceData(invoiceId);
            if (invoice == null)
                throw new KeyNotFoundException($"Invoice {invoiceId} not found");

            return GeneratePdfBytes(invoice);
        }

        public async Task<string> GenerateAndStoreAsync(Guid invoiceId)
        {
            var bytes = await GenerateInvoicePdfAsync(invoiceId);

            // In production, upload to cloud storage and return the URL
            // For now, store in a temp path and return a download URL
            var fileName = $"invoice_{invoiceId:N}.pdf";
            var tempPath = Path.Combine(Path.GetTempPath(), "postflow_invoices", fileName);
            Directory.CreateDirectory(Path.GetDirectoryName(tempPath)!);
            await File.WriteAllBytesAsync(tempPath, bytes);

            var downloadUrl = $"/api/v1/invoices/{invoiceId}/pdf/download";
            _logger.LogInformation("Invoice PDF generated: {Path} ({Size} bytes)", tempPath, bytes.Length);

            return downloadUrl;
        }

        public async Task<string> GenerateForCompanyAsync(Guid invoiceId, Guid companyId)
        {
            // Verify invoice belongs to company before generating
            await using var conn = new SqlConnection(_connectionString);
            await conn.OpenAsync();

            await using var cmd = new SqlCommand(
                "SELECT COUNT(*) FROM invoices WHERE id = @id AND company_id = @companyId", conn);
            cmd.Parameters.AddWithValue("id", invoiceId);
            cmd.Parameters.AddWithValue("companyId", companyId);

            var count = (int)await cmd.ExecuteScalarAsync();
            if (count == 0) throw new KeyNotFoundException("Invoice not found for this company");

            return await GenerateAndStoreAsync(invoiceId);
        }

        public async Task<string> GetPdfUrlAsync(Guid invoiceId)
        {
            // Check if a cached PDF exists
            var fileName = $"invoice_{invoiceId:N}.pdf";
            var tempPath = Path.Combine(Path.GetTempPath(), "postflow_invoices", fileName);

            if (File.Exists(tempPath))
                return $"/api/v1/invoices/{invoiceId}/pdf/download";

            // Generate on-the-fly if not cached
            return await GenerateAndStoreAsync(invoiceId);
        }

        public async Task<byte[]> DownloadPdfAsync(Guid invoiceId)
        {
            var fileName = $"invoice_{invoiceId:N}.pdf";
            var tempPath = Path.Combine(Path.GetTempPath(), "postflow_invoices", fileName);

            if (File.Exists(tempPath))
                return await File.ReadAllBytesAsync(tempPath);

            // Generate on-the-fly
            return await GenerateInvoicePdfAsync(invoiceId);
        }

        public async Task EmailPdfAsync(Guid invoiceId, string recipientEmail)
        {
            var invoice = await GetInvoiceData(invoiceId);
            if (invoice == null)
                throw new KeyNotFoundException($"Invoice {invoiceId} not found");

            await _emailService.SendInvoiceGenerated(
                recipientEmail,
                "Customer",
                invoice.InvoiceNumber,
                invoice.Amount,
                invoice.DueDate
            );

            _logger.LogInformation("Invoice {InvoiceNumber} emailed to {Email}", invoice.InvoiceNumber, recipientEmail);
        }

        // ─── Private Helpers ────────────────────────────────────────────

        private async Task<InvoiceDto?> GetInvoiceData(Guid invoiceId)
        {
            try
            {
                await using var conn = new SqlConnection(_connectionString);
                await conn.OpenAsync();

                var query = @"
                    SELECT i.*, c.name AS company_name
                    FROM invoices i
                    JOIN companies c ON c.id = i.company_id
                    WHERE i.id = @id";

                await using var cmd = new SqlCommand(query, conn);
                cmd.Parameters.AddWithValue("id", invoiceId);

                await using var reader = await cmd.ExecuteReaderAsync();
                if (await reader.ReadAsync())
                {
                    return new InvoiceDto
                    {
                        Id = reader.GetGuid(reader.GetOrdinal("id")),
                        CompanyId = reader.GetGuid(reader.GetOrdinal("company_id")),
                        InvoiceNumber = reader.GetString(reader.GetOrdinal("invoice_number")),
                        Amount = reader.GetDecimal(reader.GetOrdinal("total_amount")),
                        Currency = reader.GetString(reader.GetOrdinal("currency")),
                        Status = reader.GetString(reader.GetOrdinal("status")),
                        DueDate = reader.IsDBNull(reader.GetOrdinal("due_date"))
                            ? DateTime.UtcNow.AddDays(30)
                            : reader.GetDateTime(reader.GetOrdinal("due_date")),
                        PaidAt = reader.IsDBNull(reader.GetOrdinal("paid_at"))
                            ? null : reader.GetDateTime(reader.GetOrdinal("paid_at")),
                        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                        CompanyName = reader.GetString(reader.GetOrdinal("company_name"))
                    };
                }
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching invoice data for {InvoiceId}", invoiceId);
            }

            return null;
        }

        private byte[] GeneratePdfBytes(InvoiceDto invoice)
        {
            var document = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Size(PageSizes.A4);
                    page.Margin(40);
                    page.DefaultTextStyle(x => x.FontSize(10));

                    // Header
                    page.Header().Row(row =>
                    {
                        row.RelativeItem().Column(col =>
                        {
                            col.Item().Text("PostFlow").FontSize(24).Bold().FontColor("#667eea");
                            col.Item().Text("Post-Production Collaboration Platform").FontSize(9).FontColor("#888");
                        });
                        row.ConstantItem(150).Column(col =>
                        {
                            col.Item().Text("INVOICE").FontSize(20).Bold().AlignRight();
                            col.Item().Text(invoice.InvoiceNumber).AlignRight().FontColor("#666");
                        });
                    });

                    // Content
                    page.Content().PaddingVertical(20).Column(col =>
                    {
                        // Invoice details
                        col.Item().Row(row =>
                        {
                            row.RelativeItem().Column(c =>
                            {
                                c.Item().Text("Bill To:").Bold();
                                c.Item().Text(invoice.CompanyName ?? "Customer");
                            });
                            row.ConstantItem(200).Column(c =>
                            {
                                c.Item().Text($"Date: {invoice.CreatedAt:MMM dd, yyyy}");
                                c.Item().Text($"Due: {invoice.DueDate:MMM dd, yyyy}");
                                c.Item().Text($"Status: {invoice.Status.ToUpper()}").Bold();
                            });
                        });

                        col.Item().PaddingVertical(15).LineHorizontal(1).LineColor("#ddd");

                        // Line items table
                        col.Item().Table(table =>
                        {
                            table.ColumnsDefinition(cols =>
                            {
                                cols.RelativeColumn(4);
                                cols.ConstantColumn(80);
                                cols.ConstantColumn(80);
                                cols.ConstantColumn(100);
                            });

                            // Header row
                            table.Header(header =>
                            {
                                header.Cell().Text("Description").Bold();
                                header.Cell().Text("Qty").Bold().AlignRight();
                                header.Cell().Text("Unit Price").Bold().AlignRight();
                                header.Cell().Text("Total").Bold().AlignRight();
                            });

                            // Single line item for now (can expand with line_items JSON)
                            table.Cell().PaddingVertical(5).Text("PostFlow Subscription");
                            table.Cell().PaddingVertical(5).Text("1").AlignRight();
                            table.Cell().PaddingVertical(5).Text($"${invoice.Amount:F2}").AlignRight();
                            table.Cell().PaddingVertical(5).Text($"${invoice.Amount:F2}").AlignRight();
                        });

                        col.Item().PaddingVertical(10).LineHorizontal(1).LineColor("#ddd");

                        // Total
                        col.Item().AlignRight().Row(row =>
                        {
                            row.ConstantItem(100).Text("Total:").Bold();
                            row.ConstantItem(100).Text($"${invoice.Amount:F2} {invoice.Currency}").Bold().AlignRight();
                        });

                        // Payment status
                        if (invoice.PaidAt.HasValue)
                        {
                            col.Item().PaddingTop(20).Background("#d4edda").Padding(10).Text(
                                $"PAID on {invoice.PaidAt.Value:MMM dd, yyyy}").FontColor("#155724").Bold();
                        }
                    });

                    // Footer
                    page.Footer().AlignCenter().Text(t =>
                    {
                        t.Span("PostFlow Inc. • support@postflow.com • ").FontSize(8).FontColor("#888");
                        t.CurrentPageNumber().FontSize(8);
                        t.Span(" / ").FontSize(8);
                        t.TotalPages().FontSize(8);
                    });
                });
            });

            using var stream = new MemoryStream();
            document.GeneratePdf(stream);
            return stream.ToArray();
        }
    }
}

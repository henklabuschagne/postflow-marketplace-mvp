using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using PostFlow.API.DTOs;

namespace PostFlow.API.Services
{
    public interface IInvoicePdfService
    {
        Task<byte[]> GenerateInvoicePdfAsync(Guid invoiceId);
        Task<string> GenerateAndUploadInvoicePdfAsync(Guid invoiceId);
        Task<string> GeneratePdfAsync(Guid companyId, Guid invoiceId);
        Task<string?> GetPdfUrlAsync(Guid companyId, Guid invoiceId);
        Task<byte[]> DownloadPdfAsync(Guid companyId, Guid invoiceId, Guid userId, string? ipAddress);
        Task<bool> EmailPdfAsync(Guid companyId, Guid invoiceId, string email);
        Task<List<InvoiceDownloadHistoryDto>> GetDownloadHistoryAsync(Guid companyId, Guid invoiceId);
        Task<byte[]> GenerateInvoicePdf(InvoicePdfData invoiceData);
    }
}
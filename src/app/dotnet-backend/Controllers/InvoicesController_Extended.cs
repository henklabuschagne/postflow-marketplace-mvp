using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using PostFlow.API.DTOs;
using PostFlow.API.Services;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace PostFlow.API.Controllers
{
    // Extension to existing InvoicesController for PDF functionality
    public partial class InvoicesController : ControllerBase
    {
        /// <summary>
        /// Generate PDF for invoice
        /// POST /api/invoices/{invoiceId}/generate-pdf
        /// </summary>
        [HttpPost("{invoiceId}/generate-pdf")]
        public async Task<ActionResult<GeneratePdfResponseDto>> GeneratePdf(Guid invoiceId)
        {
            if (_invoicePdfService == null || _userContext == null)
                return StatusCode(503, new { error = "PDF service not available" });
                
            var companyId = _userContext.GetCurrentCompanyId() ?? Guid.Empty;
            var pdfUrl = await _invoicePdfService.GeneratePdfAsync(companyId, invoiceId);
            return Ok(new GeneratePdfResponseDto { PdfUrl = pdfUrl });
        }

        /// <summary>
        /// Get PDF URL (if already generated)
        /// GET /api/invoices/{invoiceId}/pdf-url
        /// </summary>
        [HttpGet("{invoiceId}/pdf-url")]
        public async Task<ActionResult<PdfUrlResponseDto>> GetPdfUrl(Guid invoiceId)
        {
            if (_invoicePdfService == null || _userContext == null)
                return StatusCode(503, new { error = "PDF service not available" });
                
            var companyId = _userContext.GetCurrentCompanyId() ?? Guid.Empty;
            var pdfUrl = await _invoicePdfService.GetPdfUrlAsync(companyId, invoiceId);
            return Ok(new PdfUrlResponseDto { PdfUrl = pdfUrl });
        }

        /// <summary>
        /// Download PDF
        /// GET /api/invoices/{invoiceId}/download-pdf
        /// </summary>
        [HttpGet("{invoiceId}/download-pdf")]
        public async Task<ActionResult> DownloadPdf(Guid invoiceId)
        {
            if (_invoicePdfService == null || _userContext == null)
                return StatusCode(503, new { error = "PDF service not available" });
                
            var companyId = _userContext.GetCurrentCompanyId() ?? Guid.Empty;
            var userId = _userContext.GetCurrentUserId() ?? Guid.Empty;
            var ipAddress = HttpContext.Connection.RemoteIpAddress?.ToString();

            var pdfBytes = await _invoicePdfService.DownloadPdfAsync(companyId, invoiceId, userId, ipAddress);
            
            return File(pdfBytes, "application/pdf", $"invoice-{invoiceId}.pdf");
        }

        /// <summary>
        /// Email invoice PDF
        /// POST /api/invoices/{invoiceId}/email-pdf
        /// </summary>
        [HttpPost("{invoiceId}/email-pdf")]
        public async Task<ActionResult<EmailPdfResponseDto>> EmailPdf(
            Guid invoiceId,
            [FromBody] EmailPdfDto dto)
        {
            if (_invoicePdfService == null || _userContext == null)
                return StatusCode(503, new { error = "PDF service not available" });
                
            var companyId = _userContext.GetCurrentCompanyId() ?? Guid.Empty;
            var success = await _invoicePdfService.EmailPdfAsync(companyId, invoiceId, dto.Email);
            return Ok(new EmailPdfResponseDto { Success = success });
        }

        /// <summary>
        /// Get download history
        /// GET /api/invoices/{invoiceId}/download-history
        /// </summary>
        [HttpGet("{invoiceId}/download-history")]
        public async Task<ActionResult<List<InvoiceDownloadHistoryDto>>> GetDownloadHistory(Guid invoiceId)
        {
            if (_invoicePdfService == null || _userContext == null)
                return StatusCode(503, new { error = "PDF service not available" });
                
            var companyId = _userContext.GetCurrentCompanyId() ?? Guid.Empty;
            var history = await _invoicePdfService.GetDownloadHistoryAsync(companyId, invoiceId);
            return Ok(history);
        }
    }
}
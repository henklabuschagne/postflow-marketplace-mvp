using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace PostFlow.API.Services
{
    public class PdfGenerationService
    {
        private readonly ILogger<PdfGenerationService> _logger;
        private readonly IConfiguration _configuration;

        public PdfGenerationService(ILogger<PdfGenerationService> logger, IConfiguration configuration)
        {
            _logger = logger;
            _configuration = configuration;
        }

        public async Task<byte[]> GenerateInvoicePdf(InvoicePdfData invoiceData)
        {
            try
            {
                // For now, generate a simple HTML-based PDF using a basic approach
                // In production, you'd use QuestPDF or similar
                var html = GenerateInvoiceHtml(invoiceData);
                
                // Convert HTML to PDF bytes (simplified - in production use proper PDF library)
                var bytes = Encoding.UTF8.GetBytes(html);
                
                _logger.LogInformation("Generated PDF for invoice {InvoiceNumber}", invoiceData.InvoiceNumber);
                
                return await Task.FromResult(bytes);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error generating PDF for invoice {InvoiceNumber}", invoiceData.InvoiceNumber);
                throw;
            }
        }

        private string GenerateInvoiceHtml(InvoicePdfData data)
        {
            var html = $@"
<!DOCTYPE html>
<html>
<head>
    <meta charset='utf-8'>
    <title>Invoice {data.InvoiceNumber}</title>
    <style>
        body {{
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            color: #333;
            line-height: 1.6;
            max-width: 800px;
            margin: 0 auto;
            padding: 40px;
        }}
        .header {{
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid #667eea;
            padding-bottom: 20px;
            margin-bottom: 40px;
        }}
        .logo {{
            font-size: 32px;
            font-weight: bold;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }}
        .invoice-info {{
            text-align: right;
        }}
        .invoice-number {{
            font-size: 24px;
            font-weight: bold;
            color: #667eea;
        }}
        .section {{
            margin: 30px 0;
        }}
        .section-title {{
            font-size: 14px;
            text-transform: uppercase;
            color: #999;
            margin-bottom: 10px;
        }}
        .grid {{
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            margin: 30px 0;
        }}
        .info-block {{
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
        }}
        .info-block h3 {{
            margin: 0 0 10px 0;
            font-size: 16px;
            color: #667eea;
        }}
        .info-block p {{
            margin: 5px 0;
            color: #666;
        }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
        }}
        th {{
            background: #667eea;
            color: white;
            padding: 12px;
            text-align: left;
            font-weight: 600;
        }}
        td {{
            padding: 12px;
            border-bottom: 1px solid #e0e0e0;
        }}
        .amount {{
            text-align: right;
            font-weight: 600;
        }}
        .totals {{
            margin-top: 30px;
            text-align: right;
        }}
        .totals-row {{
            display: flex;
            justify-content: flex-end;
            padding: 8px 0;
        }}
        .totals-label {{
            width: 150px;
            text-align: right;
            padding-right: 20px;
            color: #666;
        }}
        .totals-amount {{
            width: 120px;
            text-align: right;
            font-weight: 600;
        }}
        .total-row {{
            border-top: 2px solid #667eea;
            margin-top: 10px;
            padding-top: 10px;
            font-size: 18px;
            color: #667eea;
        }}
        .footer {{
            margin-top: 60px;
            padding-top: 20px;
            border-top: 1px solid #e0e0e0;
            text-align: center;
            color: #999;
            font-size: 12px;
        }}
        .status-badge {{
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
            text-transform: uppercase;
        }}
        .status-paid {{
            background: #d4edda;
            color: #155724;
        }}
        .status-pending {{
            background: #fff3cd;
            color: #856404;
        }}
        .status-overdue {{
            background: #f8d7da;
            color: #721c24;
        }}
    </style>
</head>
<body>
    <div class='header'>
        <div class='logo'>PostFlow</div>
        <div class='invoice-info'>
            <div class='invoice-number'>INVOICE</div>
            <div>{data.InvoiceNumber}</div>
            <div class='status-badge status-{data.Status.ToLower()}'>{data.Status}</div>
        </div>
    </div>

    <div class='grid'>
        <div class='info-block'>
            <h3>From</h3>
            <p><strong>PostFlow Inc.</strong></p>
            <p>123 Production Lane</p>
            <p>Los Angeles, CA 90001</p>
            <p>United States</p>
            <p>support@postflow.io</p>
        </div>
        <div class='info-block'>
            <h3>Bill To</h3>
            <p><strong>{data.CompanyName}</strong></p>
            <p>{data.BillingEmail}</p>
        </div>
    </div>

    <div class='grid'>
        <div>
            <p><strong>Issue Date:</strong> {data.IssueDate:MMMM dd, yyyy}</p>
            <p><strong>Due Date:</strong> {data.DueDate:MMMM dd, yyyy}</p>
        </div>
        <div>
            <p><strong>Billing Period:</strong></p>
            <p>{data.BillingPeriodStart:MMM dd, yyyy} - {data.BillingPeriodEnd:MMM dd, yyyy}</p>
        </div>
    </div>

    <div class='section'>
        <table>
            <thead>
                <tr>
                    <th>Description</th>
                    <th style='text-align: center;'>Quantity</th>
                    <th class='amount'>Unit Price</th>
                    <th class='amount'>Amount</th>
                </tr>
            </thead>
            <tbody>";

            foreach (var item in data.LineItems)
            {
                html += $@"
                <tr>
                    <td>{item.Description}</td>
                    <td style='text-align: center;'>{item.Quantity}</td>
                    <td class='amount'>${item.UnitPrice:F2}</td>
                    <td class='amount'>${item.Amount:F2}</td>
                </tr>";
            }

            html += $@"
            </tbody>
        </table>
    </div>

    <div class='totals'>
        <div class='totals-row'>
            <div class='totals-label'>Subtotal:</div>
            <div class='totals-amount'>${data.Subtotal:F2}</div>
        </div>
        <div class='totals-row'>
            <div class='totals-label'>Tax ({data.TaxRate}%):</div>
            <div class='totals-amount'>${data.TaxAmount:F2}</div>
        </div>
        <div class='totals-row total-row'>
            <div class='totals-label'>Total:</div>
            <div class='totals-amount'>${data.TotalAmount:F2} USD</div>
        </div>
    </div>";

            if (data.Status == "paid" && !string.IsNullOrEmpty(data.PaymentMethod))
            {
                html += $@"
    <div class='section'>
        <div class='info-block'>
            <h3>Payment Information</h3>
            <p><strong>Payment Method:</strong> {data.PaymentMethod}</p>
            <p><strong>Paid Date:</strong> {data.PaidDate:MMMM dd, yyyy}</p>
            {(!string.IsNullOrEmpty(data.PaymentReference) ? $"<p><strong>Reference:</strong> {data.PaymentReference}</p>" : "")}
        </div>
    </div>";
            }

            html += $@"
    <div class='footer'>
        <p><strong>Thank you for your business!</strong></p>
        <p>PostFlow Inc. | support@postflow.io | https://postflow.io</p>
        <p>Questions about this invoice? Contact us at billing@postflow.io</p>
    </div>
</body>
</html>";

            return html;
        }
    }

    public class InvoicePdfData
    {
        public string InvoiceNumber { get; set; }
        public string CompanyName { get; set; }
        public string BillingEmail { get; set; }
        public DateTime IssueDate { get; set; }
        public DateTime DueDate { get; set; }
        public DateTime BillingPeriodStart { get; set; }
        public DateTime BillingPeriodEnd { get; set; }
        public string Status { get; set; }
        public decimal Subtotal { get; set; }
        public decimal TaxRate { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public string PaymentMethod { get; set; }
        public DateTime? PaidDate { get; set; }
        public string PaymentReference { get; set; }
        public List<InvoiceLineItemPdf> LineItems { get; set; } = new();
    }

    public class InvoiceLineItemPdf
    {
        public string Description { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal Amount { get; set; }
    }
}

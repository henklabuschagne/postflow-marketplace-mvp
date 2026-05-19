using Microsoft.Extensions.Logging;
using System;
using System.Net;
using System.Net.Mail;
using System.Threading.Tasks;

namespace PostFlow.API.Services
{
    public class EmailNotificationService
    {
        private readonly IConfiguration _configuration;
        private readonly ILogger<EmailNotificationService> _logger;
        private readonly string _smtpHost;
        private readonly int _smtpPort;
        private readonly string _smtpUsername;
        private readonly string _smtpPassword;
        private readonly string _fromEmail;
        private readonly string _fromName;
        private readonly bool _emailEnabled;

        public EmailNotificationService(IConfiguration configuration, ILogger<EmailNotificationService> logger)
        {
            _configuration = configuration;
            _logger = logger;
            
            _smtpHost = configuration["Email:SmtpHost"] ?? "smtp.gmail.com";
            _smtpPort = int.Parse(configuration["Email:SmtpPort"] ?? "587");
            _smtpUsername = configuration["Email:SmtpUsername"] ?? configuration["Email:Username"] ?? "";
            _smtpPassword = configuration["Email:SmtpPassword"] ?? configuration["Email:Password"] ?? "";
            _fromEmail = configuration["Email:FromAddress"] ?? configuration["Email:FromEmail"] ?? "noreply@postflow.io";
            _fromName = configuration["Email:FromName"] ?? "PostFlow";
            _emailEnabled = bool.Parse(configuration["Email:Enabled"] ?? "true");
        }

        private async Task SendEmail(string to, string subject, string htmlBody)
        {
            if (!_emailEnabled)
            {
                _logger.LogInformation("Email disabled. Would send to {To}: {Subject}", to, subject);
                return;
            }

            try
            {
                using var message = new MailMessage();
                message.From = new MailAddress(_fromEmail, _fromName);
                message.To.Add(to);
                message.Subject = subject;
                message.Body = htmlBody;
                message.IsBodyHtml = true;

                using var client = new SmtpClient(_smtpHost, _smtpPort);
                client.EnableSsl = true;
                client.Credentials = new NetworkCredential(_smtpUsername, _smtpPassword);

                await client.SendMailAsync(message);
                _logger.LogInformation("Email sent successfully to {To}", to);
            }
            catch (SmtpException smtpEx)
            {
                _logger.LogError(smtpEx, "SMTP error sending email to {To}: {Message}", to, smtpEx.Message);
                // Don't re-throw - log and continue to prevent cascade failures in automated jobs
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Failed to send email to {To}", to);
                // Don't re-throw - log and continue to prevent cascade failures in automated jobs
            }
        }

        public async Task SendTrialExpirationWarning(string email, string name, string companyName, int daysRemaining)
        {
            var subject = $"Your PostFlow trial expires in {daysRemaining} day{(daysRemaining != 1 ? "s" : "")}";
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
        .button {{ display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
        .warning {{ background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>⏰ Trial Expiration Notice</h1>
        </div>
        <div class='content'>
            <p>Hi {name},</p>
            
            <div class='warning'>
                <strong>⚠️ Your trial expires in {daysRemaining} day{(daysRemaining != 1 ? "s" : "")}</strong>
            </div>
            
            <p>Your PostFlow trial for <strong>{companyName}</strong> will expire soon. To continue using PostFlow without interruption, please upgrade to a paid plan.</p>
            
            <h3>What happens when the trial expires?</h3>
            <ul>
                <li>Access to all projects and features will be disabled</li>
                <li>Your data will be safely preserved for 30 days</li>
                <li>You can reactivate by upgrading to a paid plan anytime</li>
            </ul>
            
            <a href='https://app.postflow.io/subscription' class='button'>Upgrade Now</a>
            
            <p>Questions? Reply to this email or contact our support team.</p>
            
            <p>Best regards,<br>The PostFlow Team</p>
        </div>
    </div>
</body>
</html>";

            await SendEmail(email, subject, body);
        }

        public async Task SendTrialExpiredNotification(string email, string name, string companyName)
        {
            var subject = "Your PostFlow trial has expired";
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #dc3545; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
        .button {{ display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🔒 Trial Expired</h1>
        </div>
        <div class='content'>
            <p>Hi {name},</p>
            
            <p>Your PostFlow trial for <strong>{companyName}</strong> has expired. Your account is now inactive.</p>
            
            <h3>Your data is safe!</h3>
            <p>We've preserved all your projects and data for 30 days. Upgrade now to restore full access.</p>
            
            <a href='https://app.postflow.io/subscription' class='button'>Upgrade to Continue</a>
            
            <p>Need more time? Contact us at support@postflow.io</p>
            
            <p>Best regards,<br>The PostFlow Team</p>
        </div>
    </div>
</body>
</html>";

            await SendEmail(email, subject, body);
        }

        public async Task SendInvoiceGenerated(string email, string name, string invoiceNumber, decimal amount, DateTime dueDate)
        {
            var subject = $"Invoice {invoiceNumber} - ${amount:F2}";
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
        .invoice-details {{ background: white; padding: 20px; border-radius: 6px; margin: 20px 0; }}
        .button {{ display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>📄 New Invoice</h1>
        </div>
        <div class='content'>
            <p>Hi {name},</p>
            
            <p>Your invoice is ready for payment.</p>
            
            <div class='invoice-details'>
                <h3>Invoice Details</h3>
                <p><strong>Invoice Number:</strong> {invoiceNumber}</p>
                <p><strong>Amount Due:</strong> ${amount:F2}</p>
                <p><strong>Due Date:</strong> {dueDate:MMMM dd, yyyy}</p>
            </div>
            
            <a href='https://app.postflow.io/invoices' class='button'>View & Pay Invoice</a>
            
            <p>Thank you for using PostFlow!</p>
            
            <p>Best regards,<br>The PostFlow Team</p>
        </div>
    </div>
</body>
</html>";

            await SendEmail(email, subject, body);
        }

        public async Task SendPaymentConfirmation(string email, string name, string invoiceNumber, decimal amount, string paymentMethod)
        {
            var subject = $"Payment Received - {invoiceNumber}";
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: #28a745; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
        .success {{ background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>✅ Payment Received</h1>
        </div>
        <div class='content'>
            <p>Hi {name},</p>
            
            <div class='success'>
                <strong>Thank you! Your payment has been received.</strong>
            </div>
            
            <p><strong>Invoice:</strong> {invoiceNumber}</p>
            <p><strong>Amount:</strong> ${amount:F2}</p>
            <p><strong>Payment Method:</strong> {paymentMethod}</p>
            
            <p>Your subscription remains active. Thank you for your business!</p>
            
            <p>Best regards,<br>The PostFlow Team</p>
        </div>
    </div>
</body>
</html>";

            await SendEmail(email, subject, body);
        }

        public async Task SendPaymentReminder(string email, string name, string invoiceNumber, decimal amount, DateTime dueDate, int daysOverdue = 0)
        {
            var subject = daysOverdue > 0 
                ? $"Overdue Invoice {invoiceNumber} - Action Required" 
                : $"Payment Reminder: Invoice {invoiceNumber}";
                
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background: {(daysOverdue > 0 ? "#dc3545" : "#ffc107")}; color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }}
        .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 8px 8px; }}
        .warning {{ background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }}
        .button {{ display: inline-block; background: #28a745; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>{(daysOverdue > 0 ? "⚠️ Overdue Payment" : "🔔 Payment Reminder")}</h1>
        </div>
        <div class='content'>
            <p>Hi {name},</p>
            
            <div class='warning'>
                {(daysOverdue > 0 
                    ? $"<strong>Your payment is {daysOverdue} days overdue.</strong>" 
                    : "<strong>This is a friendly reminder about your upcoming payment.</strong>")}
            </div>
            
            <p><strong>Invoice:</strong> {invoiceNumber}</p>
            <p><strong>Amount Due:</strong> ${amount:F2}</p>
            <p><strong>Due Date:</strong> {dueDate:MMMM dd, yyyy}</p>
            
            {(daysOverdue > 0 
                ? "<p>To avoid service interruption, please pay this invoice as soon as possible.</p>" 
                : "<p>Please ensure payment is made by the due date to avoid service interruption.</p>")}
            
            <a href='https://app.postflow.io/invoices' class='button'>Pay Now</a>
            
            <p>Questions about this invoice? Contact us at billing@postflow.io</p>
            
            <p>Best regards,<br>The PostFlow Team</p>
        </div>
    </div>
</body>
</html>";

            await SendEmail(email, subject, body);
        }
    }
}
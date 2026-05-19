-- ============================================================================
-- Phase 7: Stored Procedure Business Logic Fixes
-- BL-022: mark_invoice_paid should renew subscription period on payment
-- Depends on: 01_CoreTables.sql
-- ============================================================================

USE PostFlowDB;
GO

PRINT '=== Phase 7: SP fixes starting ===';

-- ============================================================================
-- BL-022: Updated mark_invoice_paid — extends subscription on payment
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.mark_invoice_paid
    @invoiceId UNIQUEIDENTIFIER,
    @paymentMethod NVARCHAR(100),
    @paymentReference NVARCHAR(255) = NULL,
    @paymentNotes NVARCHAR(MAX) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @success BIT = 0;
    DECLARE @companyId UNIQUEIDENTIFIER;
    DECLARE @billingPeriodStart DATETIME2;
    DECLARE @billingPeriodEnd DATETIME2;

    -- Only mark as paid if currently pending or overdue
    UPDATE invoices
    SET status = 'paid',
        paid_at = GETUTCDATE(),
        payment_method = @paymentMethod,
        payment_reference = @paymentReference,
        payment_notes = @paymentNotes,
        updated_at = GETUTCDATE()
    WHERE id = @invoiceId
      AND status IN ('pending', 'overdue');

    IF @@ROWCOUNT > 0
    BEGIN
        -- Record in payment history
        INSERT INTO payment_history (invoice_id, amount, payment_method, payment_reference, notes, payment_date, created_at)
        SELECT @invoiceId, total_amount, @paymentMethod, @paymentReference, @paymentNotes, GETUTCDATE(), GETUTCDATE()
        FROM invoices WHERE id = @invoiceId;

        -- BL-022 fix: Extend subscription period based on the invoice's billing period
        SELECT @companyId = company_id,
               @billingPeriodStart = billing_period_start,
               @billingPeriodEnd = billing_period_end
        FROM invoices
        WHERE id = @invoiceId;

        IF @companyId IS NOT NULL AND @billingPeriodEnd IS NOT NULL
        BEGIN
            UPDATE company_subscriptions
            SET subscription_starts_at = ISNULL(@billingPeriodStart, GETUTCDATE()),
                subscription_ends_at = @billingPeriodEnd,
                is_active = 1,
                updated_at = GETUTCDATE()
            WHERE company_id = @companyId
              AND is_active = 1;
        END

        SET @success = 1;
    END

    SELECT @success AS result;
END
GO

PRINT 'Updated mark_invoice_paid with subscription renewal logic (BL-022)';

-- ============================================================================
-- BL-020: Add check_overdue_invoices SP (referenced by BillingAutomationService)
-- ============================================================================

CREATE OR ALTER PROCEDURE dbo.check_overdue_invoices
AS
BEGIN
    SET NOCOUNT ON;

    UPDATE invoices
    SET status = 'overdue',
        updated_at = GETUTCDATE()
    WHERE status = 'pending'
      AND due_date < GETUTCDATE();

    SELECT @@ROWCOUNT AS overdue_count;
END
GO

PRINT 'Created check_overdue_invoices SP (BL-020)';

PRINT '=== Phase 7: SP fixes completed ===';
GO

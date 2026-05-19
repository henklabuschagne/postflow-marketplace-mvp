-- ============================================================================
-- Phase 9: Subscription & Billing Fixes
-- SUB-006: Add invoice_line_items table
-- SUB-007: Add companies.owner_email column
-- Depends on: 01_CoreTables.sql, 07_Phase7_SP_Fixes.sql
-- Idempotent: safe to run multiple times
-- ============================================================================

USE PostFlowDB;
GO

PRINT '=== Phase 9: Billing fixes starting ===';

-- ============================================================================
-- SUB-006: Create invoice_line_items table
-- Referenced by: InvoicesController.GetInvoice, InvoicesController.DownloadInvoicePdf
-- ============================================================================

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'invoice_line_items')
BEGIN
    CREATE TABLE invoice_line_items (
        id UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        invoice_id UNIQUEIDENTIFIER NOT NULL,
        description NVARCHAR(500) NOT NULL,
        quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
        unit_price DECIMAL(18,2) NOT NULL,
        amount DECIMAL(18,2) NOT NULL,  -- quantity * unit_price (or custom override)
        metadata NVARCHAR(MAX),          -- optional JSON metadata
        created_at DATETIME2 NOT NULL DEFAULT GETUTCDATE(),
        CONSTRAINT FK_invoice_line_items_invoices FOREIGN KEY (invoice_id) REFERENCES invoices(id)
    );

    CREATE INDEX IX_invoice_line_items_invoice_id ON invoice_line_items(invoice_id);

    PRINT 'Created invoice_line_items table (SUB-006)';
END
ELSE
BEGIN
    PRINT 'invoice_line_items table already exists — skipping';
END
GO

-- ============================================================================
-- SUB-007: Add owner_email column to companies table
-- Referenced by: InvoicesController.DownloadInvoicePdf (c.owner_email AS billing_email)
-- ============================================================================

IF NOT EXISTS (
    SELECT * FROM sys.columns
    WHERE object_id = OBJECT_ID('companies') AND name = 'owner_email'
)
BEGIN
    ALTER TABLE companies ADD owner_email NVARCHAR(255) NULL;

    -- Populate from the owner user's email where possible
    UPDATE c
    SET c.owner_email = u.email
    FROM companies c
    INNER JOIN users u ON u.company_id = c.id AND u.global_role = 'owner';

    PRINT 'Added owner_email column to companies table (SUB-007)';
END
ELSE
BEGIN
    PRINT 'companies.owner_email column already exists — skipping';
END
GO

PRINT '=== Phase 9: Billing fixes completed ===';
GO

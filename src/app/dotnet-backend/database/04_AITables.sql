-- ============================================================================
-- PostFlow AI Tables
-- BYOK AI configuration, feature toggles, usage tracking, and budget management
-- ============================================================================

-- AI provider configurations (one active per tenant)
CREATE TABLE ai_configurations (
    id              UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWID(),
    tenant_id       NVARCHAR(100)    NOT NULL,
    provider_id     NVARCHAR(50)     NOT NULL,  -- openai, anthropic, google, aws_bedrock, azure_openai, grok
    provider_name   NVARCHAR(100)    NOT NULL,
    is_active       BIT              NOT NULL DEFAULT 1,
    is_connected    BIT              NOT NULL DEFAULT 0,
    connection_tested_at DATETIME2   NULL,
    connection_status NVARCHAR(20)   NOT NULL DEFAULT 'untested',  -- untested, connected, failed, expired
    default_model_id NVARCHAR(100)   NOT NULL,
    credentials_encrypted NVARCHAR(MAX) NOT NULL,  -- Base64-encoded (use AES-256-GCM via KMS in production)
    created_at      DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    updated_at      DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    created_by      NVARCHAR(100)    NOT NULL DEFAULT 'system',

    INDEX IX_ai_configurations_tenant (tenant_id, is_active)
);

-- Per-feature enablement and token budgets
CREATE TABLE ai_feature_configs (
    id                  UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWID(),
    tenant_id           NVARCHAR(100)    NOT NULL,
    feature_id          NVARCHAR(50)     NOT NULL,  -- comment_summarization, smart_search, etc.
    name                NVARCHAR(100)    NOT NULL,
    description         NVARCHAR(500)    NOT NULL DEFAULT '',
    category            NVARCHAR(20)     NOT NULL DEFAULT 'content',  -- content, search, automation, analysis
    required_capabilities NVARCHAR(500)  NOT NULL DEFAULT '[]',       -- JSON array: ["text_generation", "embeddings"]
    is_enabled          BIT              NOT NULL DEFAULT 0,
    model_override      NVARCHAR(100)    NULL,
    monthly_token_budget BIGINT          NULL DEFAULT 0,  -- 0 = unlimited
    current_month_usage BIGINT           NOT NULL DEFAULT 0,
    created_at          DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    updated_at          DATETIME2        NOT NULL DEFAULT GETUTCDATE(),

    CONSTRAINT UQ_ai_feature_tenant UNIQUE (tenant_id, feature_id),
    INDEX IX_ai_feature_configs_tenant (tenant_id)
);

-- Usage records (one row per AI API call)
CREATE TABLE ai_usage_records (
    id                  UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWID(),
    tenant_id           NVARCHAR(100)    NOT NULL,
    feature_id          NVARCHAR(50)     NOT NULL,
    provider_id         NVARCHAR(50)     NOT NULL,
    model_id            NVARCHAR(100)    NOT NULL,
    input_tokens        BIGINT           NOT NULL DEFAULT 0,
    output_tokens       BIGINT           NOT NULL DEFAULT 0,
    estimated_cost_usd  DECIMAL(10, 6)   NOT NULL DEFAULT 0,
    latency_ms          INT              NOT NULL DEFAULT 0,
    success             BIT              NOT NULL DEFAULT 1,
    error_message       NVARCHAR(1000)   NULL,
    user_id             NVARCHAR(100)    NOT NULL DEFAULT 'system',
    project_id          NVARCHAR(100)    NULL,
    created_at          DATETIME2        NOT NULL DEFAULT GETUTCDATE(),

    INDEX IX_ai_usage_tenant_date (tenant_id, created_at),
    INDEX IX_ai_usage_feature (tenant_id, feature_id, created_at)
);

-- Budget configuration (one row per tenant)
CREATE TABLE ai_budget_configs (
    id                       UNIQUEIDENTIFIER NOT NULL PRIMARY KEY DEFAULT NEWID(),
    tenant_id                NVARCHAR(100)    NOT NULL UNIQUE,
    monthly_budget_usd       DECIMAL(10, 2)   NULL,     -- NULL = unlimited
    alert_threshold_percent  INT              NOT NULL DEFAULT 80,
    hard_limit_enabled       BIT              NOT NULL DEFAULT 0,
    current_month_spend_usd  DECIMAL(10, 6)   NOT NULL DEFAULT 0,
    projected_month_spend_usd DECIMAL(10, 6)  NOT NULL DEFAULT 0,
    created_at               DATETIME2        NOT NULL DEFAULT GETUTCDATE(),
    updated_at               DATETIME2        NOT NULL DEFAULT GETUTCDATE(),

    INDEX IX_ai_budget_tenant (tenant_id)
);

-- ============================================================================
-- Seed default feature configs for the default tenant
-- These get created per-tenant when a tenant first enables AI
-- ============================================================================
INSERT INTO ai_feature_configs (tenant_id, feature_id, name, description, category, required_capabilities, is_enabled, monthly_token_budget) VALUES
('default', 'comment_summarization', 'Comment Summarization', 'AI-generated summaries of feedback threads per deliverable.', 'content', '["text_generation"]', 0, 500000),
('default', 'smart_search', 'AI-Powered Search', 'Natural language search across comments, tasks, deliverables, and files.', 'search', '["embeddings","text_generation"]', 0, 1000000),
('default', 'comment_to_task', 'Smart Comment-to-Task', 'Automatically extract actionable items from feedback and generate tasks.', 'automation', '["text_generation"]', 0, 300000),
('default', 'subtitle_transcription', 'AI Transcription', 'Automatic speech-to-text transcription using Whisper or equivalent.', 'content', '["transcription"]', 0, 0),
('default', 'subtitle_translation', 'Subtitle Translation', 'Machine translation of subtitle tracks into multiple languages.', 'content', '["text_generation"]', 0, 200000),
('default', 'duplicate_detection', 'Semantic Duplicate Detection', 'Detect semantically similar comments using embedding similarity.', 'analysis', '["embeddings"]', 0, 200000),
('default', 'qc_analysis', 'AI QC Analysis', 'Automated quality control checks on media files.', 'analysis', '["vision"]', 0, 100000),
('default', 'version_changelog', 'Auto Version Changelog', 'Generate version change descriptions from resolved comments.', 'automation', '["text_generation"]', 0, 150000),
('default', 'schedule_prediction', 'Schedule Risk Prediction', 'Predict task completion risk based on historical patterns.', 'analysis', '["text_generation"]', 0, 100000),
('default', 'chat_assistant', 'AI Chat Assistant', 'In-platform chat assistant for project-context questions.', 'search', '["text_generation"]', 0, 500000);

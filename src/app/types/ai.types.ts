/**
 * PostFlow AI Integration Types
 *
 * BYOK (Bring Your Own Key) AI configuration types.
 * Tenants connect their preferred AI provider and manage
 * per-feature enablement, usage tracking, and cost analytics.
 */

// ─── Provider Definitions ───────────────────────────────────────────

export type AIProviderId = 'openai' | 'anthropic' | 'google' | 'aws_bedrock' | 'azure_openai' | 'grok';

export interface AIProviderDefinition {
  id: AIProviderId;
  name: string;
  description: string;
  logo: string;           // emoji or icon identifier
  website: string;
  docsUrl: string;
  requiredFields: AICredentialField[];
  optionalFields: AICredentialField[];
  models: AIModelDefinition[];
  capabilities: AICapability[];
}

export interface AICredentialField {
  key: string;
  label: string;
  type: 'text' | 'password' | 'select';
  placeholder: string;
  helpText?: string;
  options?: { value: string; label: string }[];  // for select type
  required?: boolean;
}

export interface AIModelDefinition {
  id: string;
  name: string;
  capabilities: AICapability[];
  inputCostPer1kTokens: number;   // USD
  outputCostPer1kTokens: number;  // USD
  contextWindow: number;          // tokens
  isDefault?: boolean;
}

export type AICapability =
  | 'text_generation'
  | 'embeddings'
  | 'transcription'
  | 'translation'
  | 'vision'
  | 'code_generation';

// ─── Tenant Configuration ───────────────────────────────────────────

export interface AIConfiguration {
  id: string;
  tenantId: string;
  providerId: AIProviderId;
  providerName: string;
  isActive: boolean;
  isConnected: boolean;
  connectionTestedAt: string | null;
  connectionStatus: 'untested' | 'connected' | 'failed' | 'expired';
  defaultModelId: string;
  credentials: Record<string, string>;  // masked in API responses
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface AIConnectionTestResult {
  success: boolean;
  providerId: AIProviderId;
  testedAt: string;
  latencyMs: number;
  modelsTested: string[];
  error?: string;
  details?: {
    modelsAvailable: string[];
    quotaRemaining?: string;
    rateLimitInfo?: string;
  };
}

// ─── Feature Toggles ────────────────────────────────────────────────

export type AIFeatureId =
  | 'comment_summarization'
  | 'smart_search'
  | 'comment_to_task'
  | 'subtitle_transcription'
  | 'subtitle_translation'
  | 'duplicate_detection'
  | 'qc_analysis'
  | 'version_changelog'
  | 'schedule_prediction'
  | 'chat_assistant';

export interface AIFeatureConfig {
  featureId: AIFeatureId;
  name: string;
  description: string;
  category: 'content' | 'search' | 'automation' | 'analysis';
  requiredCapabilities: AICapability[];
  isEnabled: boolean;
  modelOverride?: string;         // use a specific model instead of default
  maxTokensPerRequest?: number;
  monthlyTokenBudget?: number;    // 0 = unlimited
  currentMonthUsage?: number;
}

// ─── Usage & Analytics ──────────────────────────────────────────────

export interface AIUsageRecord {
  id: string;
  tenantId: string;
  featureId: AIFeatureId;
  providerId: AIProviderId;
  modelId: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  success: boolean;
  errorMessage?: string;
  userId: string;
  projectId?: string;
  createdAt: string;
}

export interface AIUsageSummary {
  period: 'day' | 'week' | 'month';
  periodStart: string;
  periodEnd: string;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  estimatedTotalCostUsd: number;
  avgLatencyMs: number;
  byFeature: AIFeatureUsageSummary[];
  byModel: AIModelUsageSummary[];
  byDay: AIDailyUsage[];
}

export interface AIFeatureUsageSummary {
  featureId: AIFeatureId;
  featureName: string;
  requests: number;
  tokens: number;
  estimatedCostUsd: number;
  avgLatencyMs: number;
  successRate: number;
}

export interface AIModelUsageSummary {
  modelId: string;
  modelName: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
}

export interface AIDailyUsage {
  date: string;
  requests: number;
  tokens: number;
  estimatedCostUsd: number;
}

// ─── Budget & Alerts ────────────────────────────────────────────────

export interface AIBudgetConfig {
  monthlyBudgetUsd: number | null;     // null = unlimited
  alertThresholdPercent: number;        // e.g., 80 = alert at 80% of budget
  hardLimitEnabled: boolean;            // stop AI calls when budget exceeded
  currentMonthSpendUsd: number;
  projectedMonthSpendUsd: number;
  budgetAlert?: AIBudgetAlert | null;   // present when threshold/limit is hit
}

export interface AIBudgetAlert {
  level: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  percentUsed: number;
}

// ─── API Request/Response DTOs ──────────────────────────────────────

export interface SaveAIConfigurationRequest {
  providerId: AIProviderId;
  credentials: Record<string, string>;
  defaultModelId: string;
}

export interface TestAIConnectionRequest {
  providerId: AIProviderId;
  credentials: Record<string, string>;
}

export interface UpdateAIFeatureRequest {
  featureId: AIFeatureId;
  isEnabled: boolean;
  modelOverride?: string;
  monthlyTokenBudget?: number;
}

export interface UpdateAIBudgetRequest {
  monthlyBudgetUsd: number | null;
  alertThresholdPercent: number;
  hardLimitEnabled: boolean;
}
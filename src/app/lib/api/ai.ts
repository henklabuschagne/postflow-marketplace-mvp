/**
 * PostFlow Mock API — AI Configuration & Usage
 *
 * .NET equivalent: AIConfigurationController.cs, AIUsageController.cs
 *   [Route("api/v1/ai")]
 *
 * Endpoints:
 *   GET    /api/v1/ai/providers                    → getProviderDefinitions()
 *   GET    /api/v1/ai/configuration                → getConfiguration()
 *   POST   /api/v1/ai/configuration                → saveConfiguration(data)
 *   DELETE /api/v1/ai/configuration                → removeConfiguration()
 *   POST   /api/v1/ai/test-connection              → testConnection(data)
 *   GET    /api/v1/ai/features                     → getFeatures()
 *   PUT    /api/v1/ai/features/:featureId          → updateFeature(featureId, data)
 *   GET    /api/v1/ai/usage?period=month           → getUsageSummary(period)
 *   GET    /api/v1/ai/usage/records                → getUsageRecords(filters)
 *   GET    /api/v1/ai/budget                       → getBudgetConfig()
 *   PUT    /api/v1/ai/budget                       → updateBudgetConfig(data)
 */

import { apiCall, successResponse, errorResponse } from './config';
import type {
  AIProviderId,
  AIProviderDefinition,
  AIConfiguration,
  AIConnectionTestResult,
  AIFeatureConfig,
  AIFeatureId,
  AIUsageSummary,
  AIUsageRecord,
  AIBudgetConfig,
  SaveAIConfigurationRequest,
  TestAIConnectionRequest,
  UpdateAIFeatureRequest,
  UpdateAIBudgetRequest,
} from '../../types/ai.types';

// ─── Provider Definitions (static) ──────────────────────────────────

const PROVIDER_DEFINITIONS: AIProviderDefinition[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    description: 'GPT-4o, GPT-4, Whisper, and DALL-E models. Industry-leading text generation and speech-to-text.',
    logo: 'openai',
    website: 'https://openai.com',
    docsUrl: 'https://platform.openai.com/docs',
    requiredFields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'sk-...', helpText: 'Found at platform.openai.com/api-keys' },
    ],
    optionalFields: [
      { key: 'organization_id', label: 'Organization ID', type: 'text', placeholder: 'org-...', helpText: 'Optional. For organization-scoped billing.' },
    ],
    models: [
      { id: 'gpt-4o', name: 'GPT-4o', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.0025, outputCostPer1kTokens: 0.01, contextWindow: 128000, isDefault: true },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.00015, outputCostPer1kTokens: 0.0006, contextWindow: 128000 },
      { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.01, outputCostPer1kTokens: 0.03, contextWindow: 128000 },
      { id: 'text-embedding-3-small', name: 'Embedding 3 Small', capabilities: ['embeddings'], inputCostPer1kTokens: 0.00002, outputCostPer1kTokens: 0, contextWindow: 8191 },
      { id: 'text-embedding-3-large', name: 'Embedding 3 Large', capabilities: ['embeddings'], inputCostPer1kTokens: 0.00013, outputCostPer1kTokens: 0, contextWindow: 8191 },
      { id: 'whisper-1', name: 'Whisper v1', capabilities: ['transcription'], inputCostPer1kTokens: 0.006, outputCostPer1kTokens: 0, contextWindow: 0 },
    ],
    capabilities: ['text_generation', 'embeddings', 'transcription', 'vision', 'code_generation'],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    description: 'Claude 3.5 Sonnet, Claude 3 Opus, and Claude 3 Haiku. Excels at nuanced analysis and long-context tasks.',
    logo: 'anthropic',
    website: 'https://anthropic.com',
    docsUrl: 'https://docs.anthropic.com',
    requiredFields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'sk-ant-...', helpText: 'Found at console.anthropic.com/settings/keys' },
    ],
    optionalFields: [],
    models: [
      { id: 'claude-sonnet-4-20250514', name: 'Claude Sonnet 4', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.003, outputCostPer1kTokens: 0.015, contextWindow: 200000, isDefault: true },
      { id: 'claude-3-5-sonnet-20241022', name: 'Claude 3.5 Sonnet', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.003, outputCostPer1kTokens: 0.015, contextWindow: 200000 },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.015, outputCostPer1kTokens: 0.075, contextWindow: 200000 },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.00025, outputCostPer1kTokens: 0.00125, contextWindow: 200000 },
    ],
    capabilities: ['text_generation', 'vision', 'code_generation'],
  },
  {
    id: 'google',
    name: 'Google AI',
    description: 'Gemini 2.0, 1.5 Pro, and 1.5 Flash models. Strong multimodal reasoning with large context windows.',
    logo: 'google',
    website: 'https://ai.google.dev',
    docsUrl: 'https://ai.google.dev/docs',
    requiredFields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'AIza...', helpText: 'Found at aistudio.google.com/apikey' },
    ],
    optionalFields: [
      { key: 'project_id', label: 'GCP Project ID', type: 'text', placeholder: 'my-project-123', helpText: 'Required for Vertex AI billing.' },
    ],
    models: [
      { id: 'gemini-2.0-flash', name: 'Gemini 2.0 Flash', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.0001, outputCostPer1kTokens: 0.0004, contextWindow: 1000000, isDefault: true },
      { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.00125, outputCostPer1kTokens: 0.005, contextWindow: 2000000 },
      { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.000075, outputCostPer1kTokens: 0.0003, contextWindow: 1000000 },
      { id: 'text-embedding-004', name: 'Text Embedding 004', capabilities: ['embeddings'], inputCostPer1kTokens: 0.000025, outputCostPer1kTokens: 0, contextWindow: 2048 },
    ],
    capabilities: ['text_generation', 'embeddings', 'vision', 'code_generation'],
  },
  {
    id: 'aws_bedrock',
    name: 'AWS Bedrock',
    description: 'Access Claude, Titan, Llama 3, and Mistral models through AWS. Enterprise-grade with IAM integration.',
    logo: 'aws',
    website: 'https://aws.amazon.com/bedrock',
    docsUrl: 'https://docs.aws.amazon.com/bedrock',
    requiredFields: [
      { key: 'access_key_id', label: 'Access Key ID', type: 'text', placeholder: 'AKIA...', helpText: 'AWS IAM access key with Bedrock permissions' },
      { key: 'secret_access_key', label: 'Secret Access Key', type: 'password', placeholder: 'wJalr...', helpText: 'AWS IAM secret key' },
      { key: 'region', label: 'AWS Region', type: 'select', placeholder: 'us-east-1', options: [
        { value: 'us-east-1', label: 'US East (N. Virginia)' },
        { value: 'us-west-2', label: 'US West (Oregon)' },
        { value: 'eu-west-1', label: 'EU (Ireland)' },
        { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
        { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
      ]},
    ],
    optionalFields: [
      { key: 'session_token', label: 'Session Token', type: 'password', placeholder: 'FwoG...', helpText: 'Optional. For temporary credentials.' },
    ],
    models: [
      { id: 'anthropic.claude-3-5-sonnet-20241022-v2:0', name: 'Claude 3.5 Sonnet (Bedrock)', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.003, outputCostPer1kTokens: 0.015, contextWindow: 200000, isDefault: true },
      { id: 'anthropic.claude-3-haiku-20240307-v1:0', name: 'Claude 3 Haiku (Bedrock)', capabilities: ['text_generation', 'vision'], inputCostPer1kTokens: 0.00025, outputCostPer1kTokens: 0.00125, contextWindow: 200000 },
      { id: 'amazon.titan-text-express-v1', name: 'Amazon Titan Text Express', capabilities: ['text_generation'], inputCostPer1kTokens: 0.0002, outputCostPer1kTokens: 0.0006, contextWindow: 8000 },
      { id: 'amazon.titan-embed-text-v2:0', name: 'Titan Embeddings v2', capabilities: ['embeddings'], inputCostPer1kTokens: 0.00002, outputCostPer1kTokens: 0, contextWindow: 8192 },
      { id: 'meta.llama3-1-70b-instruct-v1:0', name: 'Llama 3.1 70B', capabilities: ['text_generation', 'code_generation'], inputCostPer1kTokens: 0.00099, outputCostPer1kTokens: 0.00099, contextWindow: 128000 },
    ],
    capabilities: ['text_generation', 'embeddings', 'vision', 'code_generation'],
  },
  {
    id: 'azure_openai',
    name: 'Azure OpenAI',
    description: 'OpenAI models deployed on Azure. Enterprise compliance, private networking, and Azure AD integration.',
    logo: 'azure',
    website: 'https://azure.microsoft.com/products/ai-services/openai-service',
    docsUrl: 'https://learn.microsoft.com/azure/ai-services/openai/',
    requiredFields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', helpText: 'Found in Azure Portal > OpenAI resource > Keys and Endpoint' },
      { key: 'endpoint', label: 'Endpoint URL', type: 'text', placeholder: 'https://your-resource.openai.azure.com/', helpText: 'Your Azure OpenAI resource endpoint' },
      { key: 'api_version', label: 'API Version', type: 'select', placeholder: '2024-10-21', options: [
        { value: '2024-10-21', label: '2024-10-21 (Latest GA)' },
        { value: '2024-06-01', label: '2024-06-01' },
        { value: '2024-02-15-preview', label: '2024-02-15-preview' },
      ]},
    ],
    optionalFields: [
      { key: 'deployment_name', label: 'Default Deployment Name', type: 'text', placeholder: 'gpt-4o-deployment', helpText: 'The name of your model deployment in Azure' },
    ],
    models: [
      { id: 'gpt-4o', name: 'GPT-4o (Azure)', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.0025, outputCostPer1kTokens: 0.01, contextWindow: 128000, isDefault: true },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini (Azure)', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.00015, outputCostPer1kTokens: 0.0006, contextWindow: 128000 },
      { id: 'text-embedding-3-large', name: 'Embedding 3 Large (Azure)', capabilities: ['embeddings'], inputCostPer1kTokens: 0.00013, outputCostPer1kTokens: 0, contextWindow: 8191 },
      { id: 'whisper', name: 'Whisper (Azure)', capabilities: ['transcription'], inputCostPer1kTokens: 0.006, outputCostPer1kTokens: 0, contextWindow: 0 },
    ],
    capabilities: ['text_generation', 'embeddings', 'transcription', 'vision', 'code_generation'],
  },
  {
    id: 'grok',
    name: 'Grok (xAI)',
    description: 'Grok-3 and Grok-3 Mini from xAI. OpenAI-compatible API with strong reasoning, vision, and live web knowledge.',
    logo: 'grok',
    website: 'https://x.ai',
    docsUrl: 'https://docs.x.ai/docs',
    requiredFields: [
      { key: 'api_key', label: 'API Key', type: 'password', placeholder: 'xai-...', helpText: 'Found at console.x.ai under API Keys' },
    ],
    optionalFields: [],
    models: [
      { id: 'grok-3', name: 'Grok-3', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.003, outputCostPer1kTokens: 0.015, contextWindow: 131072, isDefault: true },
      { id: 'grok-3-mini', name: 'Grok-3 Mini', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.0003, outputCostPer1kTokens: 0.0005, contextWindow: 131072 },
      { id: 'grok-3-fast', name: 'Grok-3 Fast', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.005, outputCostPer1kTokens: 0.025, contextWindow: 131072 },
      { id: 'grok-2', name: 'Grok-2', capabilities: ['text_generation', 'vision', 'code_generation'], inputCostPer1kTokens: 0.002, outputCostPer1kTokens: 0.01, contextWindow: 131072 },
      { id: 'grok-2-vision', name: 'Grok-2 Vision', capabilities: ['text_generation', 'vision'], inputCostPer1kTokens: 0.002, outputCostPer1kTokens: 0.01, contextWindow: 8192 },
    ],
    capabilities: ['text_generation', 'vision', 'code_generation'],
  },
];

// ─── Mock State ─────────────────────────────────────────────────────

let _mockConfig: AIConfiguration | null = null;

let _mockFeatures: AIFeatureConfig[] = [
  { featureId: 'comment_summarization', name: 'Comment Summarization', description: 'AI-generated summaries of feedback threads per deliverable. Reduces triage time for producers.', category: 'content', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 500000, currentMonthUsage: 0 },
  { featureId: 'smart_search', name: 'AI-Powered Search', description: 'Natural language search across comments, tasks, deliverables, and files using semantic embeddings.', category: 'search', requiredCapabilities: ['embeddings', 'text_generation'], isEnabled: false, monthlyTokenBudget: 1000000, currentMonthUsage: 0 },
  { featureId: 'comment_to_task', name: 'Smart Comment-to-Task', description: 'Automatically extract actionable items from feedback, generate task titles, descriptions, and suggested assignees.', category: 'automation', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 300000, currentMonthUsage: 0 },
  { featureId: 'subtitle_transcription', name: 'AI Transcription', description: 'Automatic speech-to-text transcription using Whisper or equivalent models.', category: 'content', requiredCapabilities: ['transcription'], isEnabled: false, monthlyTokenBudget: 0, currentMonthUsage: 0 },
  { featureId: 'subtitle_translation', name: 'Subtitle Translation', description: 'Machine translation of subtitle tracks into multiple languages.', category: 'content', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 200000, currentMonthUsage: 0 },
  { featureId: 'duplicate_detection', name: 'Semantic Duplicate Detection', description: 'Detect semantically similar comments even when worded differently, using embedding similarity.', category: 'analysis', requiredCapabilities: ['embeddings'], isEnabled: false, monthlyTokenBudget: 200000, currentMonthUsage: 0 },
  { featureId: 'qc_analysis', name: 'AI QC Analysis', description: 'Automated quality control checks on media files: black frames, audio clipping, loudness compliance.', category: 'analysis', requiredCapabilities: ['vision'], isEnabled: false, monthlyTokenBudget: 100000, currentMonthUsage: 0 },
  { featureId: 'version_changelog', name: 'Auto Version Changelog', description: 'Generate version change descriptions by analyzing resolved comments and metadata differences.', category: 'automation', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 150000, currentMonthUsage: 0 },
  { featureId: 'schedule_prediction', name: 'Schedule Risk Prediction', description: 'Predict task completion risk based on historical patterns and current velocity.', category: 'analysis', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 100000, currentMonthUsage: 0 },
  { featureId: 'chat_assistant', name: 'AI Chat Assistant', description: 'In-platform chat assistant that answers project-context questions via /ask-ai command.', category: 'search', requiredCapabilities: ['text_generation'], isEnabled: false, monthlyTokenBudget: 500000, currentMonthUsage: 0 },
];

let _mockBudget: AIBudgetConfig = {
  monthlyBudgetUsd: null,
  alertThresholdPercent: 80,
  hardLimitEnabled: false,
  currentMonthSpendUsd: 0,
  projectedMonthSpendUsd: 0,
};

// ─── Helper: generate realistic usage data ─────────────────────────

function generateMockUsageData(period: 'day' | 'week' | 'month'): AIUsageSummary {
  const now = new Date();
  const days = period === 'day' ? 1 : period === 'week' ? 7 : 30;
  const start = new Date(now);
  start.setDate(start.getDate() - days);

  const featureUsage: Record<AIFeatureId, { requests: number; tokens: number; cost: number; latency: number }> = {
    comment_summarization: { requests: 142, tokens: 284000, cost: 3.41, latency: 1200 },
    smart_search: { requests: 523, tokens: 156900, cost: 0.47, latency: 340 },
    comment_to_task: { requests: 67, tokens: 93800, cost: 1.13, latency: 890 },
    subtitle_transcription: { requests: 12, tokens: 48000, cost: 2.88, latency: 15400 },
    subtitle_translation: { requests: 34, tokens: 170000, cost: 2.04, latency: 2100 },
    duplicate_detection: { requests: 89, tokens: 26700, cost: 0.01, latency: 210 },
    qc_analysis: { requests: 8, tokens: 32000, cost: 0.38, latency: 4500 },
    version_changelog: { requests: 28, tokens: 56000, cost: 0.67, latency: 1500 },
    schedule_prediction: { requests: 15, tokens: 30000, cost: 0.36, latency: 1100 },
    chat_assistant: { requests: 234, tokens: 351000, cost: 4.21, latency: 950 },
  };

  const enabledFeatures = _mockFeatures.filter(f => f.isEnabled);
  const byFeature = enabledFeatures.map(f => {
    const usage = featureUsage[f.featureId];
    const scale = days / 30;  // scale to period
    return {
      featureId: f.featureId,
      featureName: f.name,
      requests: Math.round(usage.requests * scale),
      tokens: Math.round(usage.tokens * scale),
      estimatedCostUsd: parseFloat((usage.cost * scale).toFixed(2)),
      avgLatencyMs: usage.latency,
      successRate: 0.97 + Math.random() * 0.025,
    };
  });

  const byDay: { date: string; requests: number; tokens: number; estimatedCostUsd: number }[] = [];
  for (let d = 0; d < days; d++) {
    const date = new Date(start);
    date.setDate(date.getDate() + d);
    const dayScale = 0.7 + Math.random() * 0.6;  // some variance
    byDay.push({
      date: date.toISOString().split('T')[0],
      requests: Math.round(38 * dayScale),
      tokens: Math.round(41000 * dayScale),
      estimatedCostUsd: parseFloat((0.52 * dayScale).toFixed(2)),
    });
  }

  const totalRequests = byFeature.reduce((s, f) => s + f.requests, 0);
  const totalTokens = byFeature.reduce((s, f) => s + f.tokens, 0);
  const totalCost = byFeature.reduce((s, f) => s + f.estimatedCostUsd, 0);

  return {
    period,
    periodStart: start.toISOString(),
    periodEnd: now.toISOString(),
    totalRequests,
    successfulRequests: Math.round(totalRequests * 0.975),
    failedRequests: Math.round(totalRequests * 0.025),
    totalInputTokens: Math.round(totalTokens * 0.6),
    totalOutputTokens: Math.round(totalTokens * 0.4),
    totalTokens,
    estimatedTotalCostUsd: parseFloat(totalCost.toFixed(2)),
    avgLatencyMs: Math.round(byFeature.reduce((s, f) => s + f.avgLatencyMs * f.requests, 0) / Math.max(totalRequests, 1)),
    byFeature,
    byModel: _mockConfig ? [{
      modelId: _mockConfig.defaultModelId,
      modelName: _mockConfig.defaultModelId,
      requests: totalRequests,
      inputTokens: Math.round(totalTokens * 0.6),
      outputTokens: Math.round(totalTokens * 0.4),
      estimatedCostUsd: parseFloat(totalCost.toFixed(2)),
    }] : [],
    byDay,
  };
}

// ─── API Functions ──────────────────────────────────────────────────

/** GET /api/v1/ai/providers */
export async function getProviderDefinitions(): Promise<ApiResult<AIProviderDefinition[]>> {
  return apiCall('GET /api/v1/ai/providers', '/ai/providers', () => {
    return successResponse(PROVIDER_DEFINITIONS);
  });
}

/** GET /api/v1/ai/configuration */
export async function getConfiguration(): Promise<ApiResult<AIConfiguration | null>> {
  return apiCall('GET /api/v1/ai/configuration', '/ai/configuration', () => {
    return successResponse(_mockConfig);
  });
}

/** POST /api/v1/ai/configuration */
export async function saveConfiguration(req: SaveAIConfigurationRequest): Promise<ApiResult<AIConfiguration>> {
  return apiCall('POST /api/v1/ai/configuration', '/ai/configuration', () => {
    const provider = PROVIDER_DEFINITIONS.find(p => p.id === req.providerId);
    if (!provider) return errorResponse('INVALID_PROVIDER', `Unknown provider: ${req.providerId}`, 400);

    // Mask credentials for storage
    const masked: Record<string, string> = {};
    for (const [key, value] of Object.entries(req.credentials)) {
      masked[key] = value.length > 8
        ? value.substring(0, 4) + '*'.repeat(value.length - 8) + value.substring(value.length - 4)
        : '****';
    }

    _mockConfig = {
      id: _mockConfig?.id || `aiconf_${Date.now()}`,
      tenantId: 'tenant_default',
      providerId: req.providerId,
      providerName: provider.name,
      isActive: true,
      isConnected: false,
      connectionTestedAt: null,
      connectionStatus: 'untested',
      defaultModelId: req.defaultModelId,
      credentials: masked,
      createdAt: _mockConfig?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: 'current_user',
    };

    return successResponse(_mockConfig);
  });
}

/** DELETE /api/v1/ai/configuration */
export async function removeConfiguration(): Promise<ApiResult<{ deleted: boolean }>> {
  return apiCall('DELETE /api/v1/ai/configuration', '/ai/configuration', () => {
    _mockConfig = null;
    // Disable all features when config is removed
    _mockFeatures = _mockFeatures.map(f => ({ ...f, isEnabled: false, currentMonthUsage: 0 }));
    _mockBudget = { ..._mockBudget, currentMonthSpendUsd: 0, projectedMonthSpendUsd: 0 };
    return successResponse({ deleted: true });
  });
}

/** POST /api/v1/ai/test-connection */
export async function testConnection(req: TestAIConnectionRequest): Promise<ApiResult<AIConnectionTestResult>> {
  return apiCall('POST /api/v1/ai/test-connection', '/ai/test-connection', () => {
    const provider = PROVIDER_DEFINITIONS.find(p => p.id === req.providerId);
    if (!provider) return errorResponse('INVALID_PROVIDER', 'Unknown provider', 400);

    // Simulate connection test — check for obviously invalid keys
    const apiKey = req.credentials.api_key || req.credentials.access_key_id || '';
    if (apiKey.length < 8) {
      return successResponse<AIConnectionTestResult>({
        success: false,
        providerId: req.providerId,
        testedAt: new Date().toISOString(),
        latencyMs: 120,
        modelsTested: [],
        error: 'Invalid API key format. Please check your credentials.',
      });
    }

    // Successful test
    const result: AIConnectionTestResult = {
      success: true,
      providerId: req.providerId,
      testedAt: new Date().toISOString(),
      latencyMs: 180 + Math.round(Math.random() * 200),
      modelsTested: provider.models.slice(0, 2).map(m => m.id),
      details: {
        modelsAvailable: provider.models.map(m => m.id),
        quotaRemaining: '$487.23',
        rateLimitInfo: '10,000 requests/min',
      },
    };

    // Update mock config status
    if (_mockConfig && _mockConfig.providerId === req.providerId) {
      _mockConfig.isConnected = true;
      _mockConfig.connectionStatus = 'connected';
      _mockConfig.connectionTestedAt = result.testedAt;
    }

    return successResponse(result);
  });
}

/** GET /api/v1/ai/features */
export async function getFeatures(): Promise<ApiResult<AIFeatureConfig[]>> {
  return apiCall('GET /api/v1/ai/features', '/ai/features', () => {
    return successResponse(_mockFeatures);
  });
}

/** PUT /api/v1/ai/features/:featureId */
export async function updateFeature(featureId: AIFeatureId, req: UpdateAIFeatureRequest): Promise<ApiResult<AIFeatureConfig>> {
  return apiCall(`PUT /api/v1/ai/features/${featureId}`, `/ai/features/${featureId}`, () => {
    const idx = _mockFeatures.findIndex(f => f.featureId === featureId);
    if (idx === -1) return errorResponse('NOT_FOUND', `Feature ${featureId} not found`, 404);

    // Can only enable features if AI is connected
    if (req.isEnabled && (!_mockConfig || !_mockConfig.isConnected)) {
      return errorResponse('NOT_CONNECTED', 'AI provider must be connected before enabling features', 400);
    }

    _mockFeatures[idx] = {
      ..._mockFeatures[idx],
      isEnabled: req.isEnabled,
      modelOverride: req.modelOverride ?? _mockFeatures[idx].modelOverride,
      monthlyTokenBudget: req.monthlyTokenBudget ?? _mockFeatures[idx].monthlyTokenBudget,
    };

    return successResponse(_mockFeatures[idx]);
  });
}

/** GET /api/v1/ai/usage?period=month */
export async function getUsageSummary(period: 'day' | 'week' | 'month' = 'month'): Promise<ApiResult<AIUsageSummary>> {
  return apiCall(`GET /api/v1/ai/usage?period=${period}`, `/ai/usage?period=${period}`, () => {
    return successResponse(generateMockUsageData(period));
  });
}

/** GET /api/v1/ai/budget */
export async function getBudgetConfig(): Promise<ApiResult<AIBudgetConfig>> {
  return apiCall('GET /api/v1/ai/budget', '/ai/budget', () => {
    return successResponse(_mockBudget);
  });
}

/** PUT /api/v1/ai/budget */
export async function updateBudgetConfig(req: UpdateAIBudgetRequest): Promise<ApiResult<AIBudgetConfig>> {
  return apiCall('PUT /api/v1/ai/budget', '/ai/budget', () => {
    _mockBudget = {
      ..._mockBudget,
      monthlyBudgetUsd: req.monthlyBudgetUsd,
      alertThresholdPercent: req.alertThresholdPercent,
      hardLimitEnabled: req.hardLimitEnabled,
    };
    return successResponse(_mockBudget);
  });
}

// Fix #5: Usage records listing endpoint
export interface UsageRecordsFilter {
  featureId?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

export interface UsageRecordsResponse {
  records: import('../../types/ai.types').AIUsageRecord[];
  total: number;
  offset: number;
  limit: number;
}

/** GET /api/v1/ai/usage/records */
export async function getUsageRecords(filters?: UsageRecordsFilter): Promise<ApiResult<UsageRecordsResponse>> {
  const params = new URLSearchParams();
  if (filters?.featureId) params.set('featureId', filters.featureId);
  if (filters?.startDate) params.set('startDate', filters.startDate);
  if (filters?.endDate) params.set('endDate', filters.endDate);
  if (filters?.limit) params.set('limit', filters.limit.toString());
  if (filters?.offset) params.set('offset', filters.offset.toString());
  const qs = params.toString();
  const path = `/ai/usage/records${qs ? `?${qs}` : ''}`;

  return apiCall(`GET /api/v1/ai/usage/records`, path, () => {
    // Mock: generate sample records
    const records: import('../../types/ai.types').AIUsageRecord[] = Array.from({ length: filters?.limit || 10 }, (_, i) => ({
      id: `rec-${Date.now()}-${i}`,
      tenantId: 'tenant_default',
      featureId: (['comment_summarization', 'smart_search', 'chat_assistant', 'comment_to_task', 'qc_analysis'] as const)[i % 5],
      providerId: 'openai' as const,
      modelId: 'gpt-4o',
      inputTokens: 200 + Math.floor(Math.random() * 800),
      outputTokens: 100 + Math.floor(Math.random() * 400),
      totalTokens: 0,
      estimatedCostUsd: 0.001 + Math.random() * 0.05,
      latencyMs: 200 + Math.floor(Math.random() * 2000),
      success: Math.random() > 0.05,
      userId: 'current_user',
      createdAt: new Date(Date.now() - i * 3600000).toISOString(),
    }));
    records.forEach(r => { r.totalTokens = r.inputTokens + r.outputTokens; });
    return successResponse<UsageRecordsResponse>({
      records,
      total: 150,
      offset: filters?.offset || 0,
      limit: filters?.limit || 10,
    });
  });
}
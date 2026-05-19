/**
 * AI Feature Toggle Panel
 *
 * Lets tenants enable/disable individual AI features,
 * set per-feature model overrides, and configure token budgets.
 */

import { useState } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { toast } from 'sonner@2.0.3';
import {
  Brain, Search, ListTodo, AudioLines, Languages,
  Copy, Eye, FileText, TrendingUp, MessageCircle,
  Loader2, Settings, ChevronDown, ChevronRight, AlertTriangle,
} from 'lucide-react';
import { api } from '../../../lib/api';
import { isApiSuccess } from '../../../lib/api/types';
import type {
  AIFeatureConfig, AIFeatureId, AIProviderDefinition,
} from '../../../types/ai.types';

interface AIFeatureToggleProps {
  features: AIFeatureConfig[];
  provider: AIProviderDefinition | null;
  isConnected: boolean;
  onUpdated: () => void;
}

const FEATURE_ICONS: Record<AIFeatureId, typeof Brain> = {
  comment_summarization: Brain,
  smart_search: Search,
  comment_to_task: ListTodo,
  subtitle_transcription: AudioLines,
  subtitle_translation: Languages,
  duplicate_detection: Copy,
  qc_analysis: Eye,
  version_changelog: FileText,
  schedule_prediction: TrendingUp,
  chat_assistant: MessageCircle,
};

const CATEGORY_LABELS: Record<string, string> = {
  content: 'Content & Media',
  search: 'Search & Discovery',
  automation: 'Automation',
  analysis: 'Analysis & Insights',
};

const CATEGORY_ORDER = ['content', 'search', 'automation', 'analysis'];

// Feature dependency map — features that require other features to be enabled first
const FEATURE_DEPENDENCIES: Partial<Record<AIFeatureId, { requires: AIFeatureId; label: string }>> = {
  subtitle_translation: {
    requires: 'subtitle_transcription',
    label: 'Requires Transcription to be enabled first (translation uses transcription output as input)',
  },
};

export function AIFeatureToggle({ features, provider, isConnected, onUpdated }: AIFeatureToggleProps) {
  const [loadingFeature, setLoadingFeature] = useState<string | null>(null);
  const [expandedFeature, setExpandedFeature] = useState<string | null>(null);

  const grouped = CATEGORY_ORDER.map(cat => ({
    category: cat,
    label: CATEGORY_LABELS[cat],
    features: features.filter(f => f.category === cat),
  })).filter(g => g.features.length > 0);

  const toggleFeature = async (featureId: AIFeatureId, enabled: boolean) => {
    if (!isConnected) {
      toast.error('Connect an AI provider before enabling features');
      return;
    }

    setLoadingFeature(featureId);
    try {
      const res = await api.ai.updateFeature(featureId, { featureId, isEnabled: enabled });
      if (isApiSuccess(res)) {
        toast.success(`${res.data.name} ${enabled ? 'enabled' : 'disabled'}`);

        // Auto-disable dependent features when a prerequisite is disabled
        if (!enabled) {
          const dependents = Object.entries(FEATURE_DEPENDENCIES)
            .filter(([_, dep]) => dep.requires === featureId)
            .map(([depId]) => depId as AIFeatureId);

          for (const depId of dependents) {
            const depFeature = features.find(f => f.featureId === depId);
            if (depFeature?.isEnabled) {
              await api.ai.updateFeature(depId, { featureId: depId, isEnabled: false });
              toast.info(`${depFeature.name} auto-disabled (depends on ${res.data.name})`);
            }
          }
        }

        onUpdated();
      } else {
        toast.error(res.error?.message || 'Failed to update feature');
      }
    } catch {
      toast.error('Error updating feature');
    } finally {
      setLoadingFeature(null);
    }
  };

  const enabledCount = features.filter(f => f.isEnabled).length;

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold">AI Features</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {enabledCount} of {features.length} features enabled
          </p>
        </div>
        {!isConnected && (
          <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 gap-1">
            <AlertTriangle className="w-3 h-3" />
            Provider not connected
          </Badge>
        )}
      </div>

      {/* Feature Groups */}
      {grouped.map(group => (
        <div key={group.category}>
          <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
            {group.label}
          </h4>
          <div className="space-y-2">
            {group.features.map(feature => {
              const Icon = FEATURE_ICONS[feature.featureId] || Brain;
              const isExpanded = expandedFeature === feature.featureId;
              const isLoading = loadingFeature === feature.featureId;

              // Check if the provider supports the required capabilities
              const missingCaps = feature.requiredCapabilities.filter(
                cap => !provider?.capabilities.includes(cap)
              );
              const isSupported = missingCaps.length === 0;

              // Check if the feature has dependencies
              const dependency = FEATURE_DEPENDENCIES[feature.featureId];
              const isDependencyEnabled = dependency ? features.find(f => f.featureId === dependency.requires)?.isEnabled : true;

              return (
                <Card key={feature.featureId} className={`transition-all ${feature.isEnabled ? 'border-primary/30 bg-primary/5' : ''}`}>
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        feature.isEnabled ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h5 className="text-sm font-medium">{feature.name}</h5>
                          {!isSupported && (
                            <Badge variant="secondary" className="text-[10px] bg-orange-500/10 text-orange-600">
                              Not supported
                            </Badge>
                          )}
                          {!isDependencyEnabled && (
                            <Badge variant="secondary" className="text-[10px] bg-red-500/10 text-red-600">
                              {dependency?.label}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                          {feature.description}
                        </p>

                        {/* Required capabilities */}
                        <div className="flex gap-1 mt-2">
                          {feature.requiredCapabilities.map(cap => (
                            <Badge
                              key={cap}
                              variant="secondary"
                              className={`text-[10px] px-1.5 py-0 ${
                                missingCaps.includes(cap)
                                  ? 'bg-red-500/10 text-red-600 line-through'
                                  : ''
                              }`}
                            >
                              {cap.replace('_', ' ')}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* Settings expand */}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-2"
                          onClick={() => setExpandedFeature(isExpanded ? null : feature.featureId)}
                        >
                          {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <Settings className="w-3.5 h-3.5" />}
                        </Button>

                        {/* Toggle */}
                        <button
                          className={`relative w-11 h-6 rounded-full transition-colors ${
                            feature.isEnabled ? 'bg-primary' : 'bg-muted-foreground/20'
                          } ${(!isConnected || !isSupported || !isDependencyEnabled) ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                          onClick={() => isSupported && toggleFeature(feature.featureId, !feature.isEnabled)}
                          disabled={isLoading || !isConnected || !isSupported || !isDependencyEnabled}
                        >
                          {isLoading ? (
                            <Loader2 className="w-4 h-4 animate-spin absolute top-1 left-1 text-white" />
                          ) : (
                            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                              feature.isEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                            }`} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Expanded settings */}
                    {isExpanded && (
                      <div className="mt-4 pt-3 border-t border-border space-y-3">
                        {provider && (
                          <div>
                            <label className="text-xs font-medium mb-1 block">Model Override</label>
                            <select
                              className="w-full px-2 py-1.5 rounded-md border border-border bg-background text-xs"
                              defaultValue={feature.modelOverride || ''}
                            >
                              <option value="">Use default ({provider.models.find(m => m.isDefault)?.name})</option>
                              {provider.models
                                .filter(m => feature.requiredCapabilities.every(c => m.capabilities.includes(c)))
                                .map(m => (
                                  <option key={m.id} value={m.id}>
                                    {m.name} (${m.inputCostPer1kTokens}/1K in)
                                  </option>
                                ))}
                            </select>
                          </div>
                        )}

                        <div>
                          <label className="text-xs font-medium mb-1 block">Monthly Token Budget</label>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              className="text-xs h-8"
                              defaultValue={feature.monthlyTokenBudget || ''}
                              placeholder="0 = unlimited"
                            />
                            <span className="text-xs text-muted-foreground whitespace-nowrap">tokens/month</span>
                          </div>
                          {(feature.currentMonthUsage ?? 0) > 0 && (
                            <p className="text-[11px] text-muted-foreground mt-1">
                              Current usage: {(feature.currentMonthUsage ?? 0).toLocaleString()} tokens
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
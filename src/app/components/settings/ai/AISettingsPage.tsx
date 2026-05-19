/**
 * AI Settings Page — Main container
 *
 * Three sub-tabs:
 *   1. Provider — Choose & connect an AI provider (BYOK)
 *   2. Features — Enable/disable individual AI features
 *   3. Usage   — Analytics dashboard with cost tracking & budgets
 */

import { useState, useEffect, useCallback } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import { toast } from 'sonner@2.0.3';
import {
  Plug, Sliders, BarChart3, Zap, Loader2,
  CheckCircle2, XCircle, Trash2, AlertTriangle,
} from 'lucide-react';
import { api } from '../../../lib/api';
import { isApiSuccess } from '../../../lib/api/types';
import { AIProviderCard } from './AIProviderCard';
import { AIConnectionDialog } from './AIConnectionDialog';
import { AIFeatureToggle } from './AIFeatureToggle';
import { AIUsageDashboard } from './AIUsageDashboard';
import type {
  AIProviderDefinition, AIProviderId, AIConfiguration, AIFeatureConfig,
} from '../../../types/ai.types';
import { useAI } from '../../../contexts/AIContext';

export function AISettingsPage() {
  const [providers, setProviders] = useState<AIProviderDefinition[]>([]);
  const [configuration, setConfiguration] = useState<AIConfiguration | null>(null);
  const [features, setFeatures] = useState<AIFeatureConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvider, setSelectedProvider] = useState<AIProviderId | null>(null);
  const [showConnectionDialog, setShowConnectionDialog] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [activeTab, setActiveTab] = useState('provider');
  const { refresh: refreshGlobalAIContext } = useAI();

  const loadData = useCallback(async () => {
    setLoading(true);
    const [provRes, confRes, featRes] = await Promise.all([
      api.ai.getProviderDefinitions(),
      api.ai.getConfiguration(),
      api.ai.getFeatures(),
    ]);
    if (isApiSuccess(provRes)) setProviders(provRes.data);
    if (isApiSuccess(confRes)) {
      setConfiguration(confRes.data);
      if (confRes.data) setSelectedProvider(confRes.data.providerId);
    }
    if (isApiSuccess(featRes)) setFeatures(featRes.data);
    setLoading(false);
    // Sync the global AIContext so feature gates update across the app
    await refreshGlobalAIContext();
  }, [refreshGlobalAIContext]);

  useEffect(() => { loadData(); }, [loadData]);

  const isConnected = !!configuration?.isConnected && configuration?.connectionStatus === 'connected';
  const selectedProviderDef = providers.find(p => p.id === selectedProvider) || null;
  const enabledFeatureCount = features.filter(f => f.isEnabled).length;

  const handleDisconnect = async () => {
    if (!confirm('Disconnect AI provider? All AI features will be disabled.')) return;
    setDisconnecting(true);
    const res = await api.ai.removeConfiguration();
    if (isApiSuccess(res)) {
      setConfiguration(null);
      setSelectedProvider(null);
      toast.success('AI provider disconnected');
      await loadData();
    }
    setDisconnecting(false);
  };

  const handleProviderSelect = (id: AIProviderId) => {
    setSelectedProvider(id);
    // If not yet connected, open dialog immediately
    if (!configuration?.isConnected || configuration.providerId !== id) {
      setShowConnectionDialog(true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Loading AI settings...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with status */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Zap className="w-5 h-5" />
            AI Configuration
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Connect your AI provider and manage AI-powered features across PostFlow.
          </p>
        </div>

        {/* Connection status badge */}
        {configuration && (
          <div className="flex items-center gap-2">
            {isConnected ? (
              <Badge variant="secondary" className="bg-green-500/10 text-green-600 gap-1.5 px-3 py-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {configuration.providerName} Connected
              </Badge>
            ) : (
              <Badge variant="secondary" className="bg-yellow-500/10 text-yellow-600 gap-1.5 px-3 py-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                {configuration.connectionStatus === 'failed' ? 'Connection Failed' : 'Not Tested'}
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-red-500 hover:text-red-600 hover:bg-red-500/10 h-8 px-2"
              onClick={handleDisconnect}
              disabled={disconnecting}
            >
              {disconnecting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            </Button>
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="provider" className="gap-1.5">
            <Plug className="w-3.5 h-3.5" />
            Provider
          </TabsTrigger>
          <TabsTrigger value="features" className="gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            Features
            {enabledFeatureCount > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0">{enabledFeatureCount}</Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="usage" className="gap-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            Usage & Costs
          </TabsTrigger>
        </TabsList>

        {/* Provider Tab */}
        <TabsContent value="provider">
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose your AI provider below. PostFlow uses <strong>BYOK (Bring Your Own Key)</strong> 
              — your API keys are encrypted and used server-side only.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {providers.map(provider => (
                <AIProviderCard
                  key={provider.id}
                  provider={provider}
                  isSelected={selectedProvider === provider.id}
                  isConnected={isConnected && configuration?.providerId === provider.id}
                  onSelect={handleProviderSelect}
                />
              ))}
            </div>

            {/* Current configuration details */}
            {configuration && isConnected && (
              <Card className="p-4 bg-green-500/5 border-green-500/20">
                <h4 className="text-sm font-medium flex items-center gap-2 mb-3">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  Active Configuration
                </h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-xs text-muted-foreground">Provider</p>
                    <p className="font-medium">{configuration.providerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Default Model</p>
                    <p className="font-medium">{configuration.defaultModelId}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Connected</p>
                    <p className="font-medium">
                      {configuration.connectionTestedAt
                        ? new Date(configuration.connectionTestedAt).toLocaleDateString()
                        : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Features Active</p>
                    <p className="font-medium">{enabledFeatureCount} of {features.length}</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => setShowConnectionDialog(true)}
                  >
                    Reconfigure
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => setActiveTab('features')}
                  >
                    Manage Features
                  </Button>
                </div>
              </Card>
            )}
          </div>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features">
          <AIFeatureToggle
            features={features}
            provider={selectedProviderDef}
            isConnected={isConnected}
            onUpdated={loadData}
          />
        </TabsContent>

        {/* Usage Tab */}
        <TabsContent value="usage">
          <AIUsageDashboard isConnected={isConnected} />
        </TabsContent>
      </Tabs>

      {/* Connection Dialog */}
      {showConnectionDialog && selectedProviderDef && (
        <AIConnectionDialog
          provider={selectedProviderDef}
          onClose={() => { setShowConnectionDialog(false); setActiveTab('features'); }}
          onConnected={() => { loadData(); }}
        />
      )}
    </div>
  );
}
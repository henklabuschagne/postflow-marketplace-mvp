/**
 * PostFlow AI Context
 *
 * Global React context that tracks whether AI is enabled for the current tenant,
 * which provider is connected, and which features are active.
 * Components throughout the app can check `useAI().isEnabled` to conditionally
 * render AI-powered options.
 */

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { api } from '../lib/api';
import { isApiSuccess } from '../lib/api/types';
import type {
  AIProviderId,
  AIConfiguration,
  AIFeatureConfig,
  AIFeatureId,
} from '../types/ai.types';

interface AIContextType {
  /** Whether AI is fully configured and connected (connection tested successfully) */
  isEnabled: boolean;

  /** Whether the initial load is in progress */
  isLoading: boolean;

  /** The active AI provider configuration, or null if not configured */
  configuration: AIConfiguration | null;

  /** All feature configs (enabled/disabled state) */
  features: AIFeatureConfig[];

  /** Check if a specific AI feature is enabled */
  isFeatureEnabled: (featureId: AIFeatureId) => boolean;

  /** The connected provider ID, or null */
  providerId: AIProviderId | null;

  /** The connected provider display name */
  providerName: string | null;

  /** Reload AI configuration from the API */
  refresh: () => Promise<void>;
}

const AIContext = createContext<AIContextType | undefined>(undefined);

export function AIProvider({ children }: { children: ReactNode }) {
  const [configuration, setConfiguration] = useState<AIConfiguration | null>(null);
  const [features, setFeatures] = useState<AIFeatureConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const [configRes, featuresRes] = await Promise.all([
        api.ai.getConfiguration(),
        api.ai.getFeatures(),
      ]);

      if (isApiSuccess(configRes)) setConfiguration(configRes.data);
      if (isApiSuccess(featuresRes)) setFeatures(featuresRes.data);
    } catch (err) {
      console.error('Failed to load AI configuration:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const isEnabled = !!configuration?.isConnected && configuration?.connectionStatus === 'connected';
  const providerId = configuration?.providerId ?? null;
  const providerName = configuration?.providerName ?? null;

  const isFeatureEnabled = useCallback(
    (featureId: AIFeatureId) => {
      if (!isEnabled) return false;
      return features.some(f => f.featureId === featureId && f.isEnabled);
    },
    [isEnabled, features],
  );

  return (
    <AIContext.Provider
      value={{
        isEnabled,
        isLoading,
        configuration,
        features,
        isFeatureEnabled,
        providerId,
        providerName,
        refresh,
      }}
    >
      {children}
    </AIContext.Provider>
  );
}

export function useAI(): AIContextType {
  const context = useContext(AIContext);
  if (!context) {
    // Return a safe fallback instead of throwing — prevents cascading blank-screen
    // when AIProvider hasn't mounted yet (e.g. during module-load errors upstream).
    return {
      isEnabled: false,
      isLoading: true,
      configuration: null,
      features: [],
      isFeatureEnabled: () => false,
      providerId: null,
      providerName: null,
      refresh: async () => {},
    };
  }
  return context;
}
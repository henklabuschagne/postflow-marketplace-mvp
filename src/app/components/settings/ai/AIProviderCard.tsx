/**
 * AI Provider selection card.
 * Shows provider info, capabilities, and model pricing.
 */

import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import {
  CheckCircle2, ExternalLink, Zap, Brain, Languages,
  Eye, Code, AudioLines,
} from 'lucide-react';
import type { AIProviderDefinition, AIProviderId, AICapability } from '../../../types/ai.types';

interface AIProviderCardProps {
  provider: AIProviderDefinition;
  isSelected: boolean;
  isConnected: boolean;
  onSelect: (providerId: AIProviderId) => void;
}

const CAPABILITY_ICONS: Record<AICapability, { icon: typeof Zap; label: string }> = {
  text_generation: { icon: Brain, label: 'Text Generation' },
  embeddings: { icon: Zap, label: 'Embeddings' },
  transcription: { icon: AudioLines, label: 'Transcription' },
  translation: { icon: Languages, label: 'Translation' },
  vision: { icon: Eye, label: 'Vision' },
  code_generation: { icon: Code, label: 'Code' },
};

const PROVIDER_COLORS: Record<AIProviderId, string> = {
  openai: 'border-emerald-500/50 bg-emerald-500/5',
  anthropic: 'border-orange-500/50 bg-orange-500/5',
  google: 'border-blue-500/50 bg-blue-500/5',
  aws_bedrock: 'border-amber-500/50 bg-amber-500/5',
  azure_openai: 'border-sky-500/50 bg-sky-500/5',
  grok: 'border-red-500/50 bg-red-500/5',
};

const PROVIDER_LOGOS: Record<AIProviderId, string> = {
  openai: 'O',
  anthropic: 'A',
  google: 'G',
  aws_bedrock: 'B',
  azure_openai: 'Az',
  grok: 'X',
};

const PROVIDER_LOGO_COLORS: Record<AIProviderId, string> = {
  openai: 'bg-emerald-500/20 text-emerald-600',
  anthropic: 'bg-orange-500/20 text-orange-600',
  google: 'bg-blue-500/20 text-blue-600',
  aws_bedrock: 'bg-amber-500/20 text-amber-600',
  azure_openai: 'bg-sky-500/20 text-sky-600',
  grok: 'bg-red-500/20 text-red-600',
};

export function AIProviderCard({ provider, isSelected, isConnected, onSelect }: AIProviderCardProps) {
  const defaultModel = provider.models.find(m => m.isDefault) || provider.models[0];

  return (
    <Card
      className={`p-5 cursor-pointer transition-all hover:shadow-md ${
        isSelected
          ? `ring-2 ring-primary ${PROVIDER_COLORS[provider.id]}`
          : isConnected
            ? 'ring-1 ring-green-500/30 bg-green-500/5'
            : 'hover:border-muted-foreground/30'
      }`}
      onClick={() => onSelect(provider.id)}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-semibold ${PROVIDER_LOGO_COLORS[provider.id]}`}>
            {PROVIDER_LOGOS[provider.id]}
          </div>
          <div>
            <h4 className="font-semibold">{provider.name}</h4>
            <p className="text-xs text-muted-foreground">{provider.models.length} models</p>
          </div>
        </div>
        {isConnected && (
          <Badge variant="secondary" className="bg-green-500/10 text-green-600 gap-1">
            <CheckCircle2 className="w-3 h-3" />
            Connected
          </Badge>
        )}
      </div>

      <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
        {provider.description}
      </p>

      {/* Capabilities */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {provider.capabilities.map(cap => {
          const info = CAPABILITY_ICONS[cap];
          const Icon = info.icon;
          return (
            <Badge key={cap} variant="secondary" className="text-[10px] gap-1 px-1.5 py-0.5">
              <Icon className="w-3 h-3" />
              {info.label}
            </Badge>
          );
        })}
      </div>

      {/* Default model pricing */}
      <div className="text-[11px] text-muted-foreground border-t border-border pt-2 mt-2">
        <span className="font-medium">{defaultModel.name}:</span>{' '}
        ${defaultModel.inputCostPer1kTokens}/1K in, ${defaultModel.outputCostPer1kTokens}/1K out
        {defaultModel.contextWindow > 0 && ` | ${(defaultModel.contextWindow / 1000).toFixed(0)}K ctx`}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 mt-3">
        <Button
          variant={isSelected ? 'default' : 'outline'}
          size="sm"
          className="flex-1"
          onClick={(e) => { e.stopPropagation(); onSelect(provider.id); }}
        >
          {isSelected ? 'Selected' : isConnected ? 'Reconfigure' : 'Select'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="px-2"
          onClick={(e) => { e.stopPropagation(); window.open(provider.docsUrl, '_blank'); }}
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </Button>
      </div>
    </Card>
  );
}
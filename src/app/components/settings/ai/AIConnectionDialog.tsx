/**
 * AI Connection Dialog
 *
 * Multi-step dialog for entering BYOK credentials,
 * selecting a default model, testing the connection,
 * and activating AI for the tenant.
 */

import { useState, useMemo } from 'react';
import { Card } from '../../ui/card';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { Badge } from '../../ui/badge';
import { toast } from 'sonner@2.0.3';
import {
  X, ChevronRight, ChevronLeft, Loader2, CheckCircle2,
  XCircle, AlertTriangle, Shield, Eye, EyeOff, Zap
} from 'lucide-react';
import { api } from '../../../lib/api';
import { isApiSuccess } from '../../../lib/api/types';
import type {
  AIProviderDefinition, AIProviderId, AIConnectionTestResult,
} from '../../../types/ai.types';

interface AIConnectionDialogProps {
  provider: AIProviderDefinition;
  onClose: () => void;
  onConnected: () => void;
}

type Step = 'credentials' | 'model' | 'test' | 'complete';

export function AIConnectionDialog({ provider, onClose, onConnected }: AIConnectionDialogProps) {
  const [step, setStep] = useState<Step>('credentials');
  const [credentials, setCredentials] = useState<Record<string, string>>({});
  const [selectedModel, setSelectedModel] = useState(
    provider.models.find(m => m.isDefault)?.id || provider.models[0]?.id || ''
  );
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<AIConnectionTestResult | null>(null);
  const [saving, setSaving] = useState(false);

  const allFields = [...provider.requiredFields, ...provider.optionalFields];

  const requiredFieldsFilled = useMemo(() => {
    return provider.requiredFields.every(f => (credentials[f.key] || '').trim().length > 0);
  }, [credentials, provider.requiredFields]);

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await api.ai.testConnection({
        providerId: provider.id,
        credentials,
      });
      if (isApiSuccess(res)) {
        setTestResult(res.data);
        if (res.data.success) {
          toast.success(`${provider.name} connection verified!`);
        } else {
          toast.error(res.data.error || 'Connection test failed');
        }
      }
    } catch (err) {
      toast.error('Connection test error');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveAndActivate = async () => {
    setSaving(true);
    try {
      const res = await api.ai.saveConfiguration({
        providerId: provider.id,
        credentials,
        defaultModelId: selectedModel,
      });
      if (isApiSuccess(res)) {
        toast.success(`${provider.name} activated! AI features are now available.`);
        setStep('complete');
        onConnected();
      } else {
        toast.error('Failed to save configuration');
      }
    } catch (err) {
      toast.error('Error saving configuration');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Zap className="w-4 h-4 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold">Connect {provider.name}</h2>
              <p className="text-xs text-muted-foreground">BYOK: Bring Your Own Key</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Progress Steps */}
        <div className="px-6 py-3 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2 text-xs">
            {(['credentials', 'model', 'test', 'complete'] as Step[]).map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                {i > 0 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                <span
                  className={`px-2 py-1 rounded-full ${
                    step === s
                      ? 'bg-primary text-primary-foreground'
                      : (['credentials', 'model', 'test', 'complete'].indexOf(step) > i)
                        ? 'bg-green-500/10 text-green-600'
                        : 'text-muted-foreground'
                  }`}
                >
                  {s === 'credentials' ? '1. Credentials' : s === 'model' ? '2. Model' : s === 'test' ? '3. Test' : '4. Done'}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6">
          {/* Step 1: Credentials */}
          {step === 'credentials' && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 p-3 rounded-lg bg-blue-500/5 border border-blue-500/20">
                <Shield className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                <div className="text-xs text-blue-800 dark:text-blue-300">
                  <p className="font-medium mb-1">Your keys stay private</p>
                  <p>API keys are encrypted at rest and never shared. They are used server-side only to call {provider.name} on your behalf. You can revoke access anytime.</p>
                </div>
              </div>

              {allFields.map(field => {
                const isPassword = field.type === 'password';
                const isVisible = showPasswords[field.key];
                const isRequired = provider.requiredFields.some(f => f.key === field.key);

                return (
                  <div key={field.key}>
                    <label className="text-sm font-medium mb-1.5 flex items-center gap-1.5">
                      {field.label}
                      {isRequired && <span className="text-red-500">*</span>}
                      {!isRequired && <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Optional</Badge>}
                    </label>

                    {field.type === 'select' ? (
                      <select
                        className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm"
                        value={credentials[field.key] || (field.options?.[0]?.value ?? '')}
                        onChange={e => setCredentials(prev => ({ ...prev, [field.key]: e.target.value }))}
                      >
                        {field.options?.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <div className="relative">
                        <Input
                          type={isPassword && !isVisible ? 'password' : 'text'}
                          placeholder={field.placeholder}
                          value={credentials[field.key] || ''}
                          onChange={e => setCredentials(prev => ({ ...prev, [field.key]: e.target.value }))}
                          className="pr-10"
                        />
                        {isPassword && (
                          <button
                            type="button"
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            onClick={() => setShowPasswords(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
                          >
                            {isVisible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        )}
                      </div>
                    )}

                    {field.helpText && (
                      <p className="text-[11px] text-muted-foreground mt-1">{field.helpText}</p>
                    )}
                  </div>
                );
              })}

              <div className="flex justify-end pt-4">
                <Button
                  onClick={() => setStep('model')}
                  disabled={!requiredFieldsFilled}
                >
                  Continue
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 2: Model Selection */}
          {step === 'model' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Choose a default model for AI features. You can override per-feature later.
              </p>

              <div className="space-y-2">
                {provider.models.map(model => (
                  <div
                    key={model.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedModel === model.id
                        ? 'border-primary bg-primary/5 ring-1 ring-primary'
                        : 'border-border hover:border-muted-foreground/30'
                    }`}
                    onClick={() => setSelectedModel(model.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className={`w-3 h-3 rounded-full border-2 ${
                          selectedModel === model.id ? 'border-primary bg-primary' : 'border-muted-foreground/30'
                        }`} />
                        <span className="text-sm font-medium">{model.name}</span>
                        {model.isDefault && (
                          <Badge variant="secondary" className="text-[10px]">Recommended</Badge>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {model.contextWindow > 0 ? `${(model.contextWindow / 1000).toFixed(0)}K ctx` : 'Audio'}
                      </span>
                    </div>
                    <div className="ml-5 mt-1 flex items-center gap-3">
                      <span className="text-[11px] text-muted-foreground">
                        ${model.inputCostPer1kTokens}/1K in
                      </span>
                      {model.outputCostPer1kTokens > 0 && (
                        <span className="text-[11px] text-muted-foreground">
                          ${model.outputCostPer1kTokens}/1K out
                        </span>
                      )}
                      <div className="flex gap-1 ml-auto">
                        {model.capabilities.map(cap => (
                          <Badge key={cap} variant="secondary" className="text-[9px] px-1 py-0">
                            {cap.replace('_', ' ')}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep('credentials')}>
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <Button onClick={() => setStep('test')}>
                  Continue
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}

          {/* Step 3: Test Connection */}
          {step === 'test' && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Let's verify your {provider.name} credentials work. We'll make a small test request.
              </p>

              {/* Pre-test summary */}
              <Card className="p-4 bg-muted/30">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Provider</span>
                    <span className="font-medium">{provider.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Default Model</span>
                    <span className="font-medium">{provider.models.find(m => m.id === selectedModel)?.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Credentials</span>
                    <span className="font-medium text-green-600">
                      {provider.requiredFields.length} field{provider.requiredFields.length !== 1 ? 's' : ''} provided
                    </span>
                  </div>
                </div>
              </Card>

              {/* Test button / results */}
              {!testResult && (
                <div className="flex justify-center py-6">
                  <Button
                    onClick={handleTestConnection}
                    disabled={testing}
                    className="px-8"
                    size="lg"
                  >
                    {testing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Testing Connection...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4 mr-2" />
                        Test Connection
                      </>
                    )}
                  </Button>
                </div>
              )}

              {testResult && (
                <Card className={`p-4 ${testResult.success ? 'bg-green-500/5 border-green-500/30' : 'bg-red-500/5 border-red-500/30'}`}>
                  <div className="flex items-start gap-3">
                    {testResult.success ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <h4 className="font-medium text-sm">
                        {testResult.success ? 'Connection Successful!' : 'Connection Failed'}
                      </h4>
                      {testResult.success && testResult.details && (
                        <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                          <p>Latency: {testResult.latencyMs}ms</p>
                          <p>Models available: {testResult.details.modelsAvailable.length}</p>
                          {testResult.details.quotaRemaining && (
                            <p>Account balance: {testResult.details.quotaRemaining}</p>
                          )}
                          {testResult.details.rateLimitInfo && (
                            <p>Rate limit: {testResult.details.rateLimitInfo}</p>
                          )}
                        </div>
                      )}
                      {!testResult.success && testResult.error && (
                        <p className="text-xs text-red-600 mt-1">{testResult.error}</p>
                      )}
                    </div>
                  </div>
                </Card>
              )}

              {testResult && !testResult.success && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20">
                  <AlertTriangle className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-yellow-800 dark:text-yellow-300">
                    Check that your API key is correct and has the necessary permissions.
                    You can still save and test again later.
                  </p>
                </div>
              )}

              <div className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep('model')}>
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </Button>
                <div className="flex gap-2">
                  {testResult && !testResult.success && (
                    <Button variant="outline" onClick={handleTestConnection} disabled={testing}>
                      Retry Test
                    </Button>
                  )}
                  <Button
                    onClick={handleSaveAndActivate}
                    disabled={saving || !testResult?.success}
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Activating...
                      </>
                    ) : (
                      'Save & Activate AI'
                    )}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Complete */}
          {step === 'complete' && (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">AI is Active!</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {provider.name} has been connected. You can now enable individual AI features from the Features tab.
                </p>
              </div>
              <Button onClick={onClose}>
                Configure Features
              </Button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}

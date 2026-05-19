/**
 * AI Usage Dashboard
 *
 * Analytics view for AI token consumption, cost tracking per feature,
 * daily usage charts, and budget management.
 */

import { useState, useEffect, useMemo } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import { toast } from 'sonner@2.0.3';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts';
import {
  TrendingUp, DollarSign, Zap, Clock, AlertTriangle,
  Loader2, Shield, Activity, ChevronDown,
} from 'lucide-react';
import { api } from '../../../lib/api';
import { isApiSuccess } from '../../../lib/api/types';
import type { AIUsageSummary, AIBudgetConfig } from '../../../types/ai.types';

interface AIUsageDashboardProps {
  isConnected: boolean;
}

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

export function AIUsageDashboard({ isConnected }: AIUsageDashboardProps) {
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('month');
  const [usage, setUsage] = useState<AIUsageSummary | null>(null);
  const [budget, setBudget] = useState<AIBudgetConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [thresholdInput, setThresholdInput] = useState('80');
  const [hardLimit, setHardLimit] = useState(false);
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const [usageRes, budgetRes] = await Promise.all([
        api.ai.getUsageSummary(period),
        api.ai.getBudgetConfig(),
      ]);
      if (isApiSuccess(usageRes)) setUsage(usageRes.data);
      if (isApiSuccess(budgetRes)) {
        setBudget(budgetRes.data);
        setBudgetInput(budgetRes.data.monthlyBudgetUsd?.toString() || '');
        setThresholdInput(budgetRes.data.alertThresholdPercent.toString());
        setHardLimit(budgetRes.data.hardLimitEnabled);
      }
      setLoading(false);
    })();
  }, [period]);

  const budgetPercent = useMemo(() => {
    if (!budget?.monthlyBudgetUsd || !budget.currentMonthSpendUsd) return 0;
    return Math.round((budget.currentMonthSpendUsd / budget.monthlyBudgetUsd) * 100);
  }, [budget]);

  const handleSaveBudget = async () => {
    setSavingBudget(true);
    const res = await api.ai.updateBudgetConfig({
      monthlyBudgetUsd: budgetInput ? parseFloat(budgetInput) : null,
      alertThresholdPercent: parseInt(thresholdInput) || 80,
      hardLimitEnabled: hardLimit,
    });
    if (isApiSuccess(res)) {
      setBudget(res.data);
      setEditingBudget(false);
      toast.success('Budget settings updated');
    }
    setSavingBudget(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
        <span className="ml-2 text-sm text-muted-foreground">Loading usage data...</span>
      </div>
    );
  }

  if (!isConnected || !usage) {
    return (
      <Card className="p-8 text-center">
        <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
        <h3 className="font-semibold mb-1">No Usage Data</h3>
        <p className="text-sm text-muted-foreground">
          Connect an AI provider and enable features to see usage analytics.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Fix #6: Budget alert banner */}
      {budget?.budgetAlert && (
        <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${
          budget.budgetAlert.level === 'critical' ? 'bg-red-500/10 border-red-500/30 text-red-700' :
          budget.budgetAlert.level === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-600' :
          budget.budgetAlert.level === 'warning' ? 'bg-amber-500/10 border-amber-500/20 text-amber-700' :
          'bg-blue-500/10 border-blue-500/20 text-blue-700'
        }`}>
          <AlertTriangle className={`w-4 h-4 shrink-0 ${
            budget.budgetAlert.level === 'critical' || budget.budgetAlert.level === 'error' ? 'text-red-500' :
            budget.budgetAlert.level === 'warning' ? 'text-amber-500' : 'text-blue-500'
          }`} />
          <span className="text-sm">{budget.budgetAlert.message}</span>
          {budget.budgetAlert.level === 'critical' && (
            <Shield className="w-4 h-4 text-red-500 shrink-0 ml-auto" />
          )}
        </div>
      )}

      {/* Period selector */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Usage Analytics</h3>
        <div className="flex gap-1 bg-muted rounded-lg p-0.5">
          {(['day', 'week', 'month'] as const).map(p => (
            <Button
              key={p}
              variant={period === p ? 'default' : 'ghost'}
              size="sm"
              className="text-xs h-7 px-3"
              onClick={() => setPeriod(p)}
            >
              {p === 'day' ? 'Today' : p === 'week' ? '7 Days' : '30 Days'}
            </Button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Zap className="w-4 h-4 text-blue-600" />
            <span className="text-xs text-muted-foreground">Total Requests</span>
          </div>
          <p className="text-2xl font-bold">{usage.totalRequests.toLocaleString()}</p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {usage.successfulRequests.toLocaleString()} successful
            {usage.failedRequests > 0 && (
              <span className="text-red-500"> | {usage.failedRequests} failed</span>
            )}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span className="text-xs text-muted-foreground">Total Tokens</span>
          </div>
          <p className="text-2xl font-bold">{(usage.totalTokens / 1000).toFixed(0)}K</p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {(usage.totalInputTokens / 1000).toFixed(0)}K in / {(usage.totalOutputTokens / 1000).toFixed(0)}K out
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-amber-600" />
            <span className="text-xs text-muted-foreground">Est. Cost</span>
          </div>
          <p className="text-2xl font-bold">${usage.estimatedTotalCostUsd.toFixed(2)}</p>
          {budget?.monthlyBudgetUsd && period === 'month' && (
            <p className="text-[11px] text-muted-foreground mt-1">
              of ${budget.monthlyBudgetUsd.toFixed(0)} budget ({budgetPercent}%)
            </p>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <Clock className="w-4 h-4 text-purple-600" />
            <span className="text-xs text-muted-foreground">Avg Latency</span>
          </div>
          <p className="text-2xl font-bold">{usage.avgLatencyMs}ms</p>
          <p className="text-[11px] text-muted-foreground mt-1">
            {usage.avgLatencyMs < 500 ? 'Excellent' : usage.avgLatencyMs < 1500 ? 'Good' : 'Moderate'}
          </p>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Usage Line Chart */}
        <Card className="p-4">
          <h4 className="text-sm font-medium mb-3">Daily Usage Trend</h4>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={usage.byDay}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="date"
                tickFormatter={(v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                className="text-xs"
                tick={{ fontSize: 10 }}
              />
              <YAxis className="text-xs" tick={{ fontSize: 10 }} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid var(--border)' }}
                labelFormatter={(v) => new Date(v).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              />
              <Legend iconSize={8} wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} dot={false} name="Requests" />
              <Line type="monotone" dataKey="estimatedCostUsd" stroke="#f59e0b" strokeWidth={2} dot={false} name="Cost ($)" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Cost by Feature Pie Chart */}
        <Card className="p-4">
          <h4 className="text-sm font-medium mb-3">Cost by Feature</h4>
          {usage.byFeature.length > 0 ? (
            <div className="flex items-start gap-4">
              <ResponsiveContainer width="50%" height={220}>
                <PieChart>
                  <Pie
                    data={usage.byFeature.filter(f => f.estimatedCostUsd > 0)}
                    dataKey="estimatedCostUsd"
                    nameKey="featureName"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    innerRadius={40}
                    strokeWidth={1}
                  >
                    {usage.byFeature.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ fontSize: 11, borderRadius: 8, border: '1px solid var(--border)' }}
                    formatter={(value: number) => `$${value.toFixed(2)}`}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-1.5 pt-2">
                {usage.byFeature
                  .filter(f => f.estimatedCostUsd > 0)
                  .sort((a, b) => b.estimatedCostUsd - a.estimatedCostUsd)
                  .map((f, i) => (
                    <div key={f.featureId} className="flex items-center gap-2 text-xs">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="truncate flex-1">{f.featureName}</span>
                      <span className="font-medium">${f.estimatedCostUsd.toFixed(2)}</span>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-48 text-sm text-muted-foreground">
              No feature usage data yet
            </div>
          )}
        </Card>
      </div>

      {/* Feature Breakdown Table */}
      <Card className="p-4">
        <h4 className="text-sm font-medium mb-3">Feature Breakdown</h4>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Feature</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Requests</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Tokens</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Cost</th>
                <th className="text-right py-2 px-3 font-medium text-muted-foreground">Avg Latency</th>
                <th className="text-right py-2 pl-3 font-medium text-muted-foreground">Success</th>
              </tr>
            </thead>
            <tbody>
              {usage.byFeature
                .sort((a, b) => b.estimatedCostUsd - a.estimatedCostUsd)
                .map(f => (
                  <tr key={f.featureId} className="border-b border-border/50">
                    <td className="py-2 pr-4 font-medium">{f.featureName}</td>
                    <td className="py-2 px-3 text-right">{f.requests.toLocaleString()}</td>
                    <td className="py-2 px-3 text-right">{(f.tokens / 1000).toFixed(1)}K</td>
                    <td className="py-2 px-3 text-right font-medium">${f.estimatedCostUsd.toFixed(2)}</td>
                    <td className="py-2 px-3 text-right">{f.avgLatencyMs}ms</td>
                    <td className="py-2 pl-3 text-right">
                      <Badge
                        variant="secondary"
                        className={`text-[10px] ${
                          f.successRate > 0.98
                            ? 'bg-green-500/10 text-green-600'
                            : f.successRate > 0.95
                              ? 'bg-yellow-500/10 text-yellow-600'
                              : 'bg-red-500/10 text-red-600'
                        }`}
                      >
                        {(f.successRate * 100).toFixed(1)}%
                      </Badge>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Budget Configuration */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-primary" />
            <h4 className="text-sm font-medium">Budget & Limits</h4>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="text-xs h-7"
            onClick={() => setEditingBudget(!editingBudget)}
          >
            {editingBudget ? 'Cancel' : 'Edit'}
          </Button>
        </div>

        {editingBudget ? (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium mb-1 block">Monthly Budget (USD)</label>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">$</span>
                <Input
                  type="number"
                  className="text-sm h-8 max-w-[200px]"
                  value={budgetInput}
                  onChange={e => setBudgetInput(e.target.value)}
                  placeholder="Leave empty for unlimited"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium mb-1 block">Alert Threshold (%)</label>
              <Input
                type="number"
                className="text-sm h-8 max-w-[200px]"
                value={thresholdInput}
                onChange={e => setThresholdInput(e.target.value)}
                min="1"
                max="100"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                You'll be notified when spending reaches this % of your budget
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                className={`relative w-11 h-6 rounded-full transition-colors ${hardLimit ? 'bg-red-500' : 'bg-muted-foreground/20'}`}
                onClick={() => setHardLimit(!hardLimit)}
              >
                <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  hardLimit ? 'translate-x-5.5' : 'translate-x-0.5'
                }`} />
              </button>
              <div>
                <p className="text-xs font-medium">Hard Limit</p>
                <p className="text-[11px] text-muted-foreground">
                  {hardLimit ? 'AI calls will be blocked when budget is exceeded' : 'AI calls continue even after budget is reached'}
                </p>
              </div>
            </div>

            <Button onClick={handleSaveBudget} disabled={savingBudget} size="sm">
              {savingBudget ? <Loader2 className="w-3 h-3 mr-1 animate-spin" /> : null}
              Save Budget Settings
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-xs text-muted-foreground">Monthly Budget</p>
              <p className="font-semibold">
                {budget?.monthlyBudgetUsd ? `$${budget.monthlyBudgetUsd.toFixed(0)}` : 'Unlimited'}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Alert At</p>
              <p className="font-semibold">{budget?.alertThresholdPercent || 80}%</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Hard Limit</p>
              <p className="font-semibold">{budget?.hardLimitEnabled ? 'Enabled' : 'Disabled'}</p>
            </div>
          </div>
        )}

        {/* Budget progress bar */}
        {budget?.monthlyBudgetUsd && !editingBudget && (
          <div className="mt-4">
            <div className="flex justify-between text-[11px] text-muted-foreground mb-1">
              <span>${budget.currentMonthSpendUsd.toFixed(2)} spent</span>
              <span>${budget.monthlyBudgetUsd.toFixed(0)} budget</span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  budgetPercent > 90 ? 'bg-red-500' : budgetPercent > 70 ? 'bg-yellow-500' : 'bg-primary'
                }`}
                style={{ width: `${Math.min(budgetPercent, 100)}%` }}
              />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
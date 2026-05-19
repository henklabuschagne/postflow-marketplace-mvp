/**
 * AI Schedule Risk Prediction — renders inside ScheduleManager.
 * Gated behind useAI().isFeatureEnabled('schedule_prediction').
 */
import { useState } from 'react';
import { api } from '../../lib/api';
import { isApiSuccess } from '../../lib/api/types';
import type { SchedulePredictionResult, TaskRiskAssessment } from '../../lib/api/aiFeatures';
import { Brain, Loader2, AlertTriangle, TrendingUp, TrendingDown, Calendar, ChevronDown, ChevronRight, Lightbulb, Target } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { useAIUsageTracking } from '../../hooks/useAIUsageTracking';

interface AISchedulePredictionProps {
  projectId: string;
  tasks: { id: string; title: string; status: string; endDate: string; assignedTo: string[]; dependencies?: string[] }[];
}

const RISK_CONFIG: Record<string, { color: string; bg: string; icon: typeof TrendingUp }> = {
  low: { color: 'text-green-600', bg: 'bg-green-500/10 border-green-200', icon: TrendingUp },
  medium: { color: 'text-amber-600', bg: 'bg-amber-500/10 border-amber-200', icon: TrendingDown },
  high: { color: 'text-red-600', bg: 'bg-red-500/10 border-red-200', icon: AlertTriangle },
  critical: { color: 'text-red-700', bg: 'bg-red-600/10 border-red-300', icon: AlertTriangle },
};

export function AISchedulePrediction({ projectId, tasks }: AISchedulePredictionProps) {
  const [result, setResult] = useState<SchedulePredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [showRecommendations, setShowRecommendations] = useState(true);
  const { trackAICall } = useAIUsageTracking();

  const handlePredict = async () => {
    setLoading(true);
    const req = { projectId, tasks };
    const res = await trackAICall('schedule_prediction', () => api.aiFeatures.schedulePrediction(req), req);
    if (isApiSuccess(res)) setResult(res.data);
    else toast.error('Prediction failed');
    setLoading(false);
  };

  if (!result && !loading) {
    return (
      <Card className="p-4 bg-gradient-to-r from-violet-50/50 to-blue-50/50 border-violet-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="w-4 h-4 text-violet-600" />
            <span className="text-sm font-medium text-violet-700">AI Schedule Risk Prediction</span>
          </div>
          <button
            onClick={handlePredict}
            className="px-3 py-1.5 rounded bg-violet-600 text-white text-xs hover:bg-violet-700 transition-colors flex items-center gap-1.5"
          >
            <Brain className="w-3.5 h-3.5" />
            Analyze Risk
          </button>
        </div>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="p-4 bg-gradient-to-r from-violet-50/50 to-blue-50/50 border-violet-200">
        <div className="flex items-center justify-center gap-2 py-4">
          <Loader2 className="w-5 h-5 animate-spin text-violet-500" />
          <span className="text-sm text-violet-600">Analyzing schedule patterns and predicting risk...</span>
        </div>
      </Card>
    );
  }

  if (!result) return null;

  const riskCfg = RISK_CONFIG[result.overallRisk];
  const RiskIcon = riskCfg.icon;

  return (
    <Card className={`p-4 border ${riskCfg.bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-violet-600" />
          <span className="text-sm font-medium text-zinc-800">AI Risk Prediction</span>
          <Badge variant="secondary" className={`text-xs ${riskCfg.color} bg-white/50`}>
            <RiskIcon className="w-3 h-3 mr-0.5" />
            {result.overallRisk.toUpperCase()} RISK
          </Badge>
        </div>
        <button onClick={handlePredict} className="text-xs text-violet-500 hover:text-violet-700">Refresh</button>
      </div>

      {/* Key metrics */}
      <div className="grid grid-cols-3 gap-3 mb-3">
        <div className="p-2 rounded bg-white/50 border border-violet-100">
          <p className="text-[10px] text-zinc-500">Predicted Completion</p>
          <p className="text-sm font-semibold text-zinc-800">{result.predictedCompletionDate}</p>
        </div>
        <div className="p-2 rounded bg-white/50 border border-violet-100">
          <p className="text-[10px] text-zinc-500">Original Deadline</p>
          <p className="text-sm font-semibold text-zinc-800">{result.originalDeadline}</p>
        </div>
        <div className="p-2 rounded bg-white/50 border border-violet-100">
          <p className="text-[10px] text-zinc-500">Predicted Slippage</p>
          <p className={`text-sm font-semibold ${result.slippage > 0 ? 'text-red-600' : 'text-green-600'}`}>
            {result.slippage > 0 ? `+${result.slippage} days` : 'On track'}
          </p>
        </div>
      </div>

      {/* At-risk tasks */}
      {result.taskRisks.length > 0 && (
        <div className="mb-3">
          <p className="text-xs font-medium text-zinc-700 mb-1.5 flex items-center gap-1">
            <Target className="w-3 h-3" />
            At-Risk Tasks ({result.taskRisks.length})
          </p>
          <div className="space-y-1">
            {result.taskRisks.map(tr => {
              const trCfg = RISK_CONFIG[tr.riskLevel];
              const isExpanded = expandedTask === tr.taskId;
              return (
                <div key={tr.taskId} className="rounded border border-white/50 bg-white/30 p-2">
                  <button
                    onClick={() => setExpandedTask(isExpanded ? null : tr.taskId)}
                    className="flex items-center gap-2 w-full text-left"
                  >
                    {isExpanded ? <ChevronDown className="w-3 h-3 text-zinc-400" /> : <ChevronRight className="w-3 h-3 text-zinc-400" />}
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${trCfg.color} bg-white/50`}>{tr.riskLevel}</span>
                    <span className="text-xs text-zinc-700 flex-1 truncate">{tr.taskTitle}</span>
                    <span className="text-[10px] text-red-500 shrink-0">+{tr.predictedDelay}d</span>
                  </button>
                  {isExpanded && (
                    <div className="mt-1.5 ml-5 pl-2 border-l-2 border-violet-200 space-y-1">
                      {tr.factors.map((f, fi) => (
                        <p key={fi} className="text-[10px] text-zinc-500">• {f}</p>
                      ))}
                      <p className="text-[10px] text-violet-600 italic">{tr.recommendation}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Bottlenecks */}
      <div className="mb-3">
        <p className="text-xs font-medium text-zinc-700 mb-1 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          Bottlenecks
        </p>
        <ul className="space-y-0.5">
          {result.bottlenecks.map((b, i) => (
            <li key={i} className="text-[11px] text-zinc-600 flex items-start gap-1.5">
              <span className="text-amber-500 mt-0.5 shrink-0">•</span>
              {b}
            </li>
          ))}
        </ul>
      </div>

      {/* Recommendations */}
      <div>
        <button
          onClick={() => setShowRecommendations(!showRecommendations)}
          className="text-xs font-medium text-violet-700 mb-1 flex items-center gap-1"
        >
          <Lightbulb className="w-3 h-3" />
          AI Recommendations ({result.recommendations.length})
          {showRecommendations ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
        </button>
        {showRecommendations && (
          <ul className="space-y-0.5">
            {result.recommendations.map((r, i) => (
              <li key={i} className="text-[11px] text-zinc-600 flex items-start gap-1.5">
                <span className="text-violet-500 mt-0.5 shrink-0">{i + 1}.</span>
                {r}
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-[9px] text-violet-400 mt-3">
        Generated {new Date(result.generatedAt).toLocaleTimeString()} · Based on {tasks.length} tasks
      </p>
    </Card>
  );
}
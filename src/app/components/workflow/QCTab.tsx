import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { CheckSquare, Info, AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';
import { useAI } from '../../contexts/AIContext';
import { AIQCAnalysis } from '../ai/AIQCAnalysis';

interface QCTabProps {
  deliverableId?: string;
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function QCTab({ deliverableId, workflowStatus }: QCTabProps) {
  const { isFeatureEnabled } = useAI();
  const aiQCEnabled = isFeatureEnabled('qc_analysis');

  const qcChecklist = [
    { category: 'Video Quality', items: 12, passed: 8, failed: 1, pending: 3, details: 'Luminance range, color space, resolution, frame rate, cadence, compression artifacts' },
    { category: 'Audio Quality', items: 8, passed: 6, failed: 0, pending: 2, details: 'Loudness (LUFS), dynamic range, channel mapping, sync offset, noise floor' },
    { category: 'Subtitles/Captions', items: 6, passed: 4, failed: 1, pending: 1, details: 'Timing accuracy, character encoding, positioning, reading speed, line breaks' },
    { category: 'Sync Issues', items: 4, passed: 3, failed: 0, pending: 1, details: 'A/V lip sync, music cue alignment, SFX timing, subtitle sync' },
    { category: 'Legal/Compliance', items: 10, passed: 7, failed: 0, pending: 3, details: 'Rights clearance, rating card, credits, copyright notices, accessibility' },
    { category: 'Delivery Format', items: 6, passed: 5, failed: 0, pending: 1, details: 'Container format, codec, bitrate, HDR metadata, closed captions track' },
  ];

  const totalItems = qcChecklist.reduce((sum, cat) => sum + cat.items, 0);
  const completedItems = qcChecklist.reduce((sum, cat) => sum + cat.passed + cat.failed, 0);
  const failedItems = qcChecklist.reduce((sum, cat) => sum + cat.failed, 0);
  const progressPct = Math.round((completedItems / totalItems) * 100);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
            <CheckSquare className="w-5 h-5 text-green-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Quality Control</h2>
            <p className="text-muted-foreground text-sm">Final QC and compliance checks</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">{completedItems}/{totalItems} Complete</Badge>
        )}
      </div>

      {/* AI QC Analysis — only when AI is connected and feature enabled */}
      {aiQCEnabled && (
        <AIQCAnalysis deliverableId={deliverableId || 'current-deliverable'} />
      )}

      {failedItems > 0 && (
        <Card className="p-6 bg-red-500/10 border-red-500/20">
          <div className="flex items-center gap-2 text-sm font-medium text-red-600">
            <AlertTriangle className="w-4 h-4" />
            {failedItems} QC Issue{failedItems > 1 ? 's' : ''} Detected
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Video: 1 failed check (black frame detected at 00:22:14) · Subtitles: 1 failed check (timing drift in scene 8)
          </p>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">QC Checklist</h3>
          <span className="text-sm text-muted-foreground">{progressPct}% complete</span>
        </div>
        <Progress value={progressPct} className="mb-4 h-2" />
        <div className="space-y-3">
          {qcChecklist.map((cat, i) => {
            const catProgress = Math.round(((cat.passed + cat.failed) / cat.items) * 100);
            return (
              <div key={i} className="p-3 bg-secondary/50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium text-sm">{cat.category}</span>
                  <div className="flex gap-2 text-xs">
                    <Badge variant="outline" className="bg-green-500/10 text-green-600">
                      <CheckCircle2 className="w-3 h-3 mr-1" />{cat.passed}
                    </Badge>
                    {cat.failed > 0 && (
                      <Badge variant="outline" className="bg-red-500/10 text-red-600">
                        <XCircle className="w-3 h-3 mr-1" />{cat.failed}
                      </Badge>
                    )}
                    <Badge variant="outline" className="bg-gray-500/10">{cat.pending} pending</Badge>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{cat.details}</p>
                <Progress value={catProgress} className="h-1" />
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-4">QC Standards</h3>
        <div className="space-y-2 text-sm">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
            <span>Streaming Platform Technical Specification v8.1</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
            <span>DCI Compliance for theatrical release</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckSquare className="w-4 h-4 text-muted-foreground mt-0.5" />
            <span>WCAG 2.1 AA accessibility standards</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
            <span>Dolby Atmos certification</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckSquare className="w-4 h-4 text-muted-foreground mt-0.5" />
            <span>EBU R128 loudness normalization (-24 LUFS)</span>
          </div>
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" />
            <span>HDR10 / Dolby Vision metadata validation</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
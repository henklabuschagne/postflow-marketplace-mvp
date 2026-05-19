/**
 * ShotProgressDashboard — Executive summary of shot completion status.
 * Phase 1.5: UI Component
 *
 * Shows overall progress bars, per-department breakdowns, and per-episode summaries.
 */

import { useMemo } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Progress } from '../../ui/progress';
import {
  CheckCircle2,
  Clock,
  Eye,
  PlayCircle,
  Circle,
  Shield,
  TrendingUp,
} from 'lucide-react';
import type { Shot, Episode, ShotProgress, ShotDepartment } from '../../../types/production.types';

interface ShotProgressDashboardProps {
  shots: Shot[];
  episodes: Episode[];
  progress: ShotProgress;
}

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  'not-started': { label: 'Not Started', color: 'bg-zinc-400', icon: Circle },
  'in-progress': { label: 'In Progress', color: 'bg-blue-500', icon: PlayCircle },
  'in-review':   { label: 'In Review',   color: 'bg-amber-500', icon: Eye },
  'approved':    { label: 'Approved',     color: 'bg-green-500', icon: CheckCircle2 },
  'final':       { label: 'Final',        color: 'bg-emerald-600', icon: Shield },
};

const DEPT_LABELS: Record<ShotDepartment, string> = {
  editorial: 'Editorial',
  vfx: 'VFX',
  color: 'Color',
  sound: 'Sound',
  music: 'Music',
  graphics: 'Graphics',
  subtitles: 'Subtitles',
  qc: 'QC',
  other: 'Other',
};

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'text-red-500',
  high: 'text-orange-500',
  medium: 'text-yellow-500',
  low: 'text-zinc-400',
};

export function ShotProgressDashboard({ shots, episodes, progress }: ShotProgressDashboardProps) {
  const deptBreakdown = useMemo(() => {
    const map: Record<string, { total: number; approved: number; final: number }> = {};
    for (const s of shots) {
      if (!map[s.department]) map[s.department] = { total: 0, approved: 0, final: 0 };
      map[s.department].total++;
      if (s.status === 'approved') map[s.department].approved++;
      if (s.status === 'final') map[s.department].final++;
    }
    return Object.entries(map)
      .sort((a, b) => b[1].total - a[1].total);
  }, [shots]);

  const priorityBreakdown = useMemo(() => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0 };
    for (const s of shots) {
      if (s.status !== 'approved' && s.status !== 'final') {
        counts[s.priority]++;
      }
    }
    return counts;
  }, [shots]);

  const episodeProgress = useMemo(() => {
    return episodes.map(ep => {
      const epShots = shots.filter(s => s.episodeId === ep.id);
      const done = epShots.filter(s => s.status === 'approved' || s.status === 'final').length;
      return {
        ...ep,
        shotCount: epShots.length,
        doneCount: done,
        pct: epShots.length > 0 ? Math.round((done / epShots.length) * 100) : 0,
      };
    });
  }, [episodes, shots]);

  return (
    <div className="space-y-6">
      {/* Top-level progress */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {Object.entries(STATUS_CONFIG).map(([key, cfg]) => {
          const count = key === 'not-started' ? progress.notStarted
            : key === 'in-progress' ? progress.inProgress
            : key === 'in-review' ? progress.inReview
            : key === 'approved' ? progress.approved
            : progress.final;
          const Icon = cfg.icon;
          return (
            <Card key={key} className="p-4 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <Icon className="w-3.5 h-3.5" />
                {cfg.label}
              </div>
              <span className="text-2xl" style={{ fontWeight: 600 }}>{count}</span>
              <div className={`h-1 rounded-full ${cfg.color} opacity-70`} style={{ width: `${progress.total > 0 ? (count / progress.total) * 100 : 0}%`, minWidth: count > 0 ? 8 : 0 }} />
            </Card>
          );
        })}
      </div>

      {/* Overall completion bar */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span className="text-sm" style={{ fontWeight: 500 }}>Overall Completion</span>
          </div>
          <span className="text-sm text-muted-foreground">
            {progress.approved + progress.final} / {progress.total} shots
          </span>
        </div>
        <Progress value={progress.completionPercent} className="h-3" />
        <span className="text-xs text-muted-foreground mt-1 block">{progress.completionPercent}% complete</span>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Department breakdown */}
        <Card className="p-5">
          <h3 className="text-sm mb-4" style={{ fontWeight: 500 }}>By Department</h3>
          <div className="space-y-3">
            {deptBreakdown.map(([dept, data]) => {
              const pct = data.total > 0 ? Math.round(((data.approved + data.final) / data.total) * 100) : 0;
              return (
                <div key={dept} className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground w-20 shrink-0">
                    {DEPT_LABELS[dept as ShotDepartment] ?? dept}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground w-16 text-right">
                    {data.approved + data.final}/{data.total}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Priority breakdown (remaining work) */}
        <Card className="p-5">
          <h3 className="text-sm mb-4" style={{ fontWeight: 500 }}>Remaining by Priority</h3>
          <div className="space-y-3">
            {(['critical', 'high', 'medium', 'low'] as const).map(pri => (
              <div key={pri} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className={`w-3.5 h-3.5 ${PRIORITY_COLORS[pri]}`} />
                  <span className="text-sm capitalize">{pri}</span>
                </div>
                <Badge variant={pri === 'critical' ? 'destructive' : 'secondary'} className="text-xs">
                  {priorityBreakdown[pri]}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Episode progress */}
      {episodeProgress.length > 0 && (
        <Card className="p-5">
          <h3 className="text-sm mb-4" style={{ fontWeight: 500 }}>Episode Progress</h3>
          <div className="space-y-4">
            {episodeProgress.map(ep => (
              <div key={ep.id}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm">{ep.name}</span>
                  <span className="text-xs text-muted-foreground">{ep.doneCount}/{ep.shotCount} ({ep.pct}%)</span>
                </div>
                <Progress value={ep.pct} className="h-2" />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/**
 * ShotsList — List/Grid view of shots with status badges, filtering, and selection.
 * Phase 1.5: UI Component
 */

import { useState, useMemo } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Input } from '../../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select';
import {
  CheckCircle2,
  Circle,
  Eye,
  Film,
  Flag,
  Grid3x3,
  List,
  MessageSquare,
  PlayCircle,
  Shield,
  Layers,
  Search,
} from 'lucide-react';
import { cn } from '../../../lib/utils';
import type { Shot, ShotStatus, ShotDepartment, ShotPriority } from '../../../types/production.types';

interface ShotsListProps {
  shots: Shot[];
  onShotClick: (shot: Shot) => void;
  onBulkStatusChange?: (shotIds: string[], status: ShotStatus) => void;
}

const STATUS_CONFIG: Record<ShotStatus, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  'not-started': { label: 'Not Started', icon: Circle,       color: 'text-zinc-400',    bg: 'bg-zinc-100 dark:bg-zinc-800' },
  'in-progress': { label: 'In Progress', icon: PlayCircle,   color: 'text-blue-500',    bg: 'bg-blue-50 dark:bg-blue-950' },
  'in-review':   { label: 'In Review',   icon: Eye,          color: 'text-amber-500',   bg: 'bg-amber-50 dark:bg-amber-950' },
  'approved':    { label: 'Approved',     icon: CheckCircle2, color: 'text-green-500',   bg: 'bg-green-50 dark:bg-green-950' },
  'final':       { label: 'Final',        icon: Shield,       color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950' },
};

const DEPT_LABELS: Record<ShotDepartment, string> = {
  editorial: 'Editorial', vfx: 'VFX', color: 'Color', sound: 'Sound',
  music: 'Music', graphics: 'Graphics', subtitles: 'Subtitles', qc: 'QC', other: 'Other',
};

const PRIORITY_COLORS: Record<ShotPriority, string> = {
  critical: 'text-red-500',
  high: 'text-orange-500',
  medium: 'text-yellow-500',
  low: 'text-zinc-400',
};

export function ShotsList({ shots, onShotClick, onBulkStatusChange }: ShotsListProps) {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    return shots.filter(s => {
      if (search && !s.shotCode.toLowerCase().includes(search.toLowerCase()) &&
          !(s.description || '').toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (deptFilter !== 'all' && s.department !== deptFilter) return false;
      return true;
    });
  }, [shots, search, statusFilter, deptFilter]);

  const toggleSelect = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(s => s.id)));
    }
  };

  const handleBulkStatus = (status: ShotStatus) => {
    if (onBulkStatusChange && selectedIds.size > 0) {
      onBulkStatusChange(Array.from(selectedIds), status);
      setSelectedIds(new Set());
    }
  };

  // Unique departments in the data for filter
  const departments = useMemo(() => {
    const set = new Set(shots.map(s => s.department));
    return Array.from(set).sort();
  }, [shots]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search shots..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-[140px]">
            <SelectValue placeholder="Department" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Depts</SelectItem>
            {departments.map(d => (
              <SelectItem key={d} value={d}>{DEPT_LABELS[d as ShotDepartment] ?? d}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center gap-1 border rounded-lg p-1 ml-auto">
          <Button variant={viewMode === 'list' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-7 p-0" onClick={() => setViewMode('list')}>
            <List className="w-3.5 h-3.5" />
          </Button>
          <Button variant={viewMode === 'grid' ? 'secondary' : 'ghost'} size="sm" className="h-7 w-7 p-0" onClick={() => setViewMode('grid')}>
            <Grid3x3 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 p-3 bg-primary/5 border rounded-lg">
          <span className="text-sm">{selectedIds.size} selected</span>
          <Select onValueChange={(v) => handleBulkStatus(v as ShotStatus)}>
            <SelectTrigger className="w-[160px] h-8 text-xs">
              <SelectValue placeholder="Set status..." />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Button>
        </div>
      )}

      {/* Summary */}
      <div className="text-xs text-muted-foreground">
        {filtered.length} shot{filtered.length !== 1 ? 's' : ''}
        {filtered.length !== shots.length && ` (of ${shots.length})`}
        {onBulkStatusChange && (
          <button className="ml-3 underline hover:text-foreground" onClick={selectAll}>
            {selectedIds.size === filtered.length ? 'Deselect all' : 'Select all'}
          </button>
        )}
      </div>

      {/* List view */}
      {viewMode === 'list' && (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted/50">
              <tr>
                {onBulkStatusChange && <th className="w-10 px-3 py-2" />}
                <th className="text-left px-3 py-2">Shot Code</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Dept</th>
                <th className="text-left px-3 py-2">Priority</th>
                <th className="text-left px-3 py-2">Frames</th>
                <th className="text-right px-3 py-2">Versions</th>
                <th className="text-right px-3 py-2">Comments</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(shot => {
                const stCfg = STATUS_CONFIG[shot.status];
                const StIcon = stCfg.icon;
                return (
                  <tr
                    key={shot.id}
                    className={cn(
                      "border-t border-border cursor-pointer hover:bg-muted/30 transition-colors",
                      selectedIds.has(shot.id) && "bg-primary/5"
                    )}
                    onClick={() => onShotClick(shot)}
                  >
                    {onBulkStatusChange && (
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.has(shot.id)}
                          onChange={() => {}}
                          onClick={(e) => toggleSelect(shot.id, e)}
                          className="rounded"
                        />
                      </td>
                    )}
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <Film className="w-3.5 h-3.5 text-muted-foreground" />
                        <span style={{ fontWeight: 500 }}>{shot.shotCode}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="secondary" className="gap-1 text-xs">
                        <StIcon className={`w-3 h-3 ${stCfg.color}`} />
                        {stCfg.label}
                      </Badge>
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{DEPT_LABELS[shot.department]}</td>
                    <td className="px-3 py-2">
                      <Flag className={`w-3.5 h-3.5 ${PRIORITY_COLORS[shot.priority]}`} />
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">{shot.frameStart}–{shot.frameEnd}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{shot.totalVersions}</td>
                    <td className="px-3 py-2 text-right text-muted-foreground">{shot.totalComments}</td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                    No shots match filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Grid view */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {filtered.map(shot => {
            const stCfg = STATUS_CONFIG[shot.status];
            const StIcon = stCfg.icon;
            return (
              <Card
                key={shot.id}
                className={cn(
                  "p-3 cursor-pointer hover:ring-1 hover:ring-primary/30 transition-all",
                  selectedIds.has(shot.id) && "ring-1 ring-primary"
                )}
                onClick={() => onShotClick(shot)}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm" style={{ fontWeight: 500 }}>{shot.shotCode}</span>
                  {onBulkStatusChange && (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(shot.id)}
                      onChange={() => {}}
                      onClick={(e) => toggleSelect(shot.id, e)}
                      className="rounded"
                    />
                  )}
                </div>
                <div className={`h-16 rounded-md ${stCfg.bg} flex items-center justify-center mb-2`}>
                  <StIcon className={`w-6 h-6 ${stCfg.color}`} />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{DEPT_LABELS[shot.department]}</span>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-0.5">
                      <Layers className="w-3 h-3" />{shot.totalVersions}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <MessageSquare className="w-3 h-3" />{shot.totalComments}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                    {stCfg.label}
                  </Badge>
                  <Flag className={`w-3 h-3 ${PRIORITY_COLORS[shot.priority]}`} />
                </div>
              </Card>
            );
          })}
          {filtered.length === 0 && (
            <div className="col-span-full py-8 text-center text-muted-foreground">
              No shots match filters.
            </div>
          )}
        </div>
      )}
    </div>
  );
}

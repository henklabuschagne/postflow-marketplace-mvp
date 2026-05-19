/**
 * ShotManagement — Main orchestrator for the Shots tab.
 * Phase 1.5: UI Component
 *
 * Layout: Left sidebar (episodes/sequences), right content (shots list/grid or progress dashboard).
 */

import { useState, useMemo, useCallback } from 'react';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import { Tabs, TabsList, TabsTrigger } from '../../ui/tabs';
import {
  BarChart3,
  Film,
  Plus,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../../../hooks/useAppStore';
import { EpisodesList } from './EpisodesList';
import { ShotsList } from './ShotsList';
import { ShotDetailPanel } from './ShotDetailPanel';
import { ShotProgressDashboard } from './ShotProgressDashboard';
import { BulkShotImport } from './BulkShotImport';
import type {
  Shot,
  ShotStatus,
  ShotPriority,
  ShotImportResult,
  ShotCSVRow,
} from '../../../types/production.types';
import { toast } from 'sonner@2.0.3';

interface ShotManagementProps {
  projectId: string;
  projectName: string;
}

type SubView = 'shots' | 'progress';

export function ShotManagement({ projectId, projectName }: ShotManagementProps) {
  const { reads, actions, episodes, sequences, shots } = useAppStore('episodes', 'sequences', 'shots');

  const [subView, setSubView] = useState<SubView>('shots');
  const [selectedSequenceId, setSelectedSequenceId] = useState<string | null>(null);
  const [detailShot, setDetailShot] = useState<Shot | null>(null);
  const [showImport, setShowImport] = useState(false);

  // Filter data to current project
  const projectEpisodes = useMemo(() =>
    reads.getEpisodesByProject(projectId),
    [episodes, projectId]
  );

  const projectSequences = useMemo(() => {
    const epIds = new Set(projectEpisodes.map(e => e.id));
    return (sequences || []).filter(s => epIds.has(s.episodeId));
  }, [sequences, projectEpisodes]);

  const projectShots = useMemo(() =>
    reads.getShotsByProject(projectId),
    [shots, projectId]
  );

  const progress = useMemo(() =>
    reads.getShotProgress(projectId),
    [shots, projectId]
  );

  // Shots for the currently selected sequence (or all if none selected)
  const visibleShots = useMemo(() => {
    if (!selectedSequenceId) return projectShots;
    return projectShots.filter(s => s.sequenceId === selectedSequenceId);
  }, [projectShots, selectedSequenceId]);

  const selectedSequence = useMemo(() =>
    projectSequences.find(s => s.id === selectedSequenceId) ?? null,
    [projectSequences, selectedSequenceId]
  );

  // Find episode for the selected sequence (for bulk import)
  const selectedEpisodeId = useMemo(() =>
    selectedSequence?.episodeId,
    [selectedSequence]
  );

  // ── Actions ──────────────────────────────────────────

  const handleShotClick = useCallback((shot: Shot) => {
    setDetailShot(shot);
  }, []);

  const handleUpdateStatus = useCallback(async (id: string, status: ShotStatus) => {
    const result = await actions.updateShot(id, { status });
    if (result.success) {
      toast.success(`Shot status updated to ${status.replace('-', ' ')}`);
      // Refresh detail panel if it's the same shot
      setDetailShot(prev => prev?.id === id ? { ...prev, status } : prev);
    }
  }, [actions]);

  const handleUpdatePriority = useCallback(async (id: string, priority: ShotPriority) => {
    const result = await actions.updateShot(id, { priority });
    if (result.success) {
      toast.success(`Priority updated to ${priority}`);
      setDetailShot(prev => prev?.id === id ? { ...prev, priority } : prev);
    }
  }, [actions]);

  const handleDelete = useCallback(async (id: string) => {
    const result = await actions.deleteShot(id);
    if (result.success) {
      toast.success('Shot deleted');
      setDetailShot(null);
    }
  }, [actions]);

  const handleBulkStatusChange = useCallback(async (shotIds: string[], status: ShotStatus) => {
    const result = await actions.bulkUpdateShotStatus({ shotIds, status });
    if (result.success) {
      toast.success(`${result.data} shot${result.data !== 1 ? 's' : ''} updated to ${status.replace('-', ' ')}`);
    }
  }, [actions]);

  const handleImport = useCallback(async (
    sequenceId: string,
    episodeId: string | undefined,
    pId: string,
    rows: ShotCSVRow[]
  ): Promise<ShotImportResult | null> => {
    const result = await actions.importShotsFromCSV(sequenceId, episodeId, pId, rows);
    if (result.success && result.data) {
      toast.success(`Imported ${result.data.created} shots`);
      return result.data;
    }
    return null;
  }, [actions]);

  const handleAddShot = useCallback(async () => {
    if (!selectedSequenceId) {
      toast.error('Select a sequence first');
      return;
    }
    // Find the next shot number for the sequence
    const seqShots = projectShots.filter(s => s.sequenceId === selectedSequenceId);
    const nextNum = seqShots.length + 1;
    const seq = selectedSequence;
    const epPrefix = selectedEpisodeId ? `${projectEpisodes.find(e => e.id === selectedEpisodeId)?.name?.split(':')[0]?.replace(/\s/g, '') || 'EP'}_` : '';
    const shotCode = `${epPrefix}${seq?.name?.replace(/\s/g, '') || 'SEQ'}_SH${String(nextNum * 10).padStart(3, '0')}`;

    const result = await actions.createShot({
      sequenceId: selectedSequenceId,
      episodeId: selectedEpisodeId,
      projectId,
      shotCode,
      frameStart: 1001 + (nextNum - 1) * 48,
      frameEnd: 1001 + nextNum * 48,
      department: 'editorial',
    });

    if (result.success) {
      toast.success(`Created shot ${shotCode}`);
    }
  }, [selectedSequenceId, projectShots, selectedSequence, selectedEpisodeId, projectEpisodes, projectId, actions]);

  return (
    <div className="flex h-full w-full">
      {/* Left sidebar — Episodes & Sequences */}
      <div className="w-72 shrink-0 border-r border-border overflow-y-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm" style={{ fontWeight: 600 }}>Production</h3>
          <Badge variant="secondary" className="text-xs">
            {projectShots.length} shots
          </Badge>
        </div>

        {/* "All shots" selector */}
        <button
          onClick={() => setSelectedSequenceId(null)}
          className={`w-full text-left text-sm px-3 py-2 rounded-md transition-colors ${
            !selectedSequenceId
              ? 'bg-primary/10 text-primary'
              : 'hover:bg-muted/50 text-muted-foreground'
          }`}
          style={!selectedSequenceId ? { fontWeight: 500 } : undefined}
        >
          All Shots ({projectShots.length})
        </button>

        <EpisodesList
          episodes={projectEpisodes}
          sequences={projectSequences}
          shots={projectShots}
          selectedSequenceId={selectedSequenceId}
          onSelectSequence={setSelectedSequenceId}
        />
      </div>

      {/* Main content area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg" style={{ fontWeight: 600 }}>
              {selectedSequence ? selectedSequence.name : 'All Shots'}
            </h2>
            <p className="text-sm text-muted-foreground">
              {selectedSequence
                ? `${visibleShots.length} shot${visibleShots.length !== 1 ? 's' : ''} in sequence`
                : `${projectName} — ${projectShots.length} total shots across ${projectEpisodes.length} episodes`
              }
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Sub-view toggle */}
            <Tabs value={subView} onValueChange={(v) => setSubView(v as SubView)}>
              <TabsList className="h-9">
                <TabsTrigger value="shots" className="text-xs gap-1.5 px-3">
                  <Film className="w-3.5 h-3.5" />
                  Shots
                </TabsTrigger>
                <TabsTrigger value="progress" className="text-xs gap-1.5 px-3">
                  <BarChart3 className="w-3.5 h-3.5" />
                  Progress
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {subView === 'shots' && selectedSequenceId && (
              <>
                <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>
                  <Upload className="w-3.5 h-3.5 mr-1.5" />
                  Import CSV
                </Button>
                <Button size="sm" onClick={handleAddShot}>
                  <Plus className="w-3.5 h-3.5 mr-1.5" />
                  Add Shot
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Content */}
        {subView === 'shots' ? (
          <ShotsList
            shots={visibleShots}
            onShotClick={handleShotClick}
            onBulkStatusChange={handleBulkStatusChange}
          />
        ) : (
          <ShotProgressDashboard
            shots={projectShots}
            episodes={projectEpisodes}
            progress={progress}
          />
        )}
      </div>

      {/* Detail panel */}
      <ShotDetailPanel
        shot={detailShot}
        open={!!detailShot}
        onClose={() => setDetailShot(null)}
        onUpdateStatus={handleUpdateStatus}
        onUpdatePriority={handleUpdatePriority}
        onDelete={handleDelete}
      />

      {/* Bulk import dialog */}
      {selectedSequenceId && (
        <BulkShotImport
          open={showImport}
          onClose={() => setShowImport(false)}
          sequenceId={selectedSequenceId}
          episodeId={selectedEpisodeId}
          projectId={projectId}
          onImport={handleImport}
        />
      )}
    </div>
  );
}

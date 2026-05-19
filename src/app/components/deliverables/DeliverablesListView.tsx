import { useState } from 'react';
import { Button } from '../ui/button';
import { Film, Plus, Grid3x3, List } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Input } from '../ui/input';
import { DeliverableCard } from './DeliverableCard';
import { DeliverableListItem } from './DeliverableListItem';
import { EditDeliverableDialog } from './EditDeliverableDialog';
import { ProjectOverviewDashboard } from '../project/ProjectOverviewDashboard';
import { ProjectAssetsView } from '../project/ProjectAssetsView';
import { ProjectScheduleView } from '../project/ProjectScheduleView';
import { ProjectTeam } from '../project/ProjectTeam';
import { ProjectSettings } from '../project/ProjectSettings';
import { ProjectParticipationTab } from '../participation/ProjectParticipationTab';
import { ProjectLevelLayout } from '../layouts/ProjectLevelLayout';
import type { ProjectWithDeliverables, Deliverable } from '../../types/project.types';
import { useRBAC } from '../../hooks/useRBAC';

interface DeliverablesListViewProps {
  project: ProjectWithDeliverables;
  onBackToProjects: () => void;
  onDeliverableClick: (deliverableId: string) => void;
  onCreateDeliverable?: () => void;
  selectedOrgId: string;
}

type ViewMode = 'grid' | 'list';
type FilterMode = 'all' | 'active' | 'review' | 'final' | 'delivered' | 'archived';

export function DeliverablesListView({
  project,
  onBackToProjects,
  onDeliverableClick,
  onCreateDeliverable,
  selectedOrgId,
}: DeliverablesListViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingDeliverable, setEditingDeliverable] = useState<Deliverable | null>(null);
  const { ctx } = useRBAC();

  const canCreateDeliverable = ctx.actions.canCreateDeliverable && !!onCreateDeliverable;
  const canEditDeliverable = ctx.actions.canEditDeliverable;

  // Filter deliverables
  const filteredDeliverables = project.deliverables.filter(deliverable => {
    const matchesSearch = deliverable.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      deliverable.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterMode === 'all' || deliverable.status === filterMode;
    return matchesSearch && matchesStatus;
  });

  // Calculate stats
  const stats = {
    total: project.deliverables.length,
    active: project.deliverables.filter(d => d.status === 'active').length,
    review: project.deliverables.filter(d => d.status === 'review').length,
    final: project.deliverables.filter(d => d.status === 'final').length,
    delivered: project.deliverables.filter(d => d.status === 'delivered').length,
    archived: project.deliverables.filter(d => d.status === 'archived').length,
  };

  // DELIVERABLES LIST CONTENT (no header/breadcrumb - handled by ProjectLevelLayout)
  const deliverablesContent = (
    <div className="pf-page-shell p-4 sm:p-6 space-y-6 w-full max-w-full overflow-x-hidden">
      {/* Stats Summary */}
      <div className="text-sm text-muted-foreground">
        {stats.total} total • {stats.active} active • {stats.review} in review • {stats.delivered} delivered
      </div>

      {/* Toolbar: Search, Filters, View Toggle, Create Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          {/* Search */}
          <Input
            type="search"
            placeholder={`Search ${project.deliverableTerminologyPlural.toLowerCase()}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:max-w-xs"
          />

          {/* Status Filter */}
          <Select value={filterMode} onValueChange={(value) => setFilterMode(value as FilterMode)}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active ({stats.active})</SelectItem>
              <SelectItem value="review">In Review ({stats.review})</SelectItem>
              <SelectItem value="final">Final ({stats.final})</SelectItem>
              <SelectItem value="delivered">Delivered ({stats.delivered})</SelectItem>
              <SelectItem value="archived">Archived ({stats.archived})</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 border rounded-lg p-1">
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('grid')}
              className="h-8 w-8 p-0"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setViewMode('list')}
              className="h-8 w-8 p-0"
            >
              <List className="w-4 h-4" />
            </Button>
          </div>

          {/* Create Button */}
          {canCreateDeliverable && (
            <Button onClick={onCreateDeliverable}>
              <Plus className="w-4 h-4 mr-2" />
              New {project.deliverableTerminology}
            </Button>
          )}
        </div>
      </div>

      {/* Deliverables Grid/List */}
      {filteredDeliverables.length === 0 ? (
        <div className="text-center py-12">
          <Film className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
          <h3 className="text-xl font-semibold mb-2">
            No {project.deliverableTerminologyPlural.toLowerCase()} found
          </h3>
          <p className="text-muted-foreground mb-6">
            {searchQuery || filterMode !== 'all'
              ? `No ${project.deliverableTerminologyPlural.toLowerCase()} matching your filters`
              : `Get started by creating your first ${project.deliverableTerminology.toLowerCase()}`
            }
          </p>
          {!searchQuery && filterMode === 'all' && canCreateDeliverable && (
            <Button onClick={onCreateDeliverable}>
              <Plus className="w-4 h-4 mr-2" />
              New {project.deliverableTerminology}
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-6">
          {filteredDeliverables.map((deliverable) => (
            <DeliverableCard
              key={deliverable.id}
              deliverable={deliverable}
              onClick={() => onDeliverableClick(deliverable.id)}
              onEdit={canEditDeliverable ? setEditingDeliverable : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDeliverables.map((deliverable) => (
            <DeliverableListItem
              key={deliverable.id}
              deliverable={deliverable}
              onClick={() => onDeliverableClick(deliverable.id)}
              onEdit={canEditDeliverable ? setEditingDeliverable : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );

  // Edit deliverable dialog
  const editDeliverableDialog = editingDeliverable ? (
    <EditDeliverableDialog
      isOpen={!!editingDeliverable}
      onClose={() => setEditingDeliverable(null)}
      deliverable={editingDeliverable}
      project={project}
    />
  ) : null;

  // OVERVIEW CONTENT (wrapped in standard padding)
  const overviewContent = (
    <ProjectOverviewDashboard project={project} />
  );

  // PARTICIPATION CONTENT (read-only commercial/points view)
  const participationContent = <ProjectParticipationTab project={project} />;

  // SCHEDULE CONTENT (full-width, manages own padding)
  const scheduleContent = <ProjectScheduleView project={project} />;

  // ASSETS CONTENT (full-width)
  const assetsContent = <ProjectAssetsView project={project} />;

  // TEAM CONTENT (wrapped in standard padding)
  const teamContent = (
    <div className="pf-page-shell p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <ProjectTeam project={project} />
    </div>
  );

  // SETTINGS CONTENT (wrapped in standard padding)
  const settingsContent = (
    <div className="pf-page-shell p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <ProjectSettings project={project} />
    </div>
  );

  // Use the standardized ProjectLevelLayout
  return (
    <>
      <ProjectLevelLayout
        project={project}
        onBackToProjects={onBackToProjects}
        selectedOrgId={selectedOrgId}
      >
        {{
          deliverables: deliverablesContent,
          overview: overviewContent,
          participation: participationContent,
          schedule: scheduleContent,
          assets: assetsContent,
          team: teamContent,
          settings: settingsContent,
        }}
      </ProjectLevelLayout>
      {editDeliverableDialog}
    </>
  );
}
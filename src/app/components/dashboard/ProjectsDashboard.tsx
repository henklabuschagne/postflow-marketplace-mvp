import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import { Input } from '../ui/input';
import {
  Plus,
  Film,
  Tv,
  Music,
  Package,
  ArrowRight,
  Grid3x3,
  List,
  Pencil,
} from 'lucide-react';
import { useAppStore } from '../../hooks/useAppStore';
import type { Project } from '../../types/project.types';
import { useAuth } from '../../contexts/AuthContext';
import { canManageProjects } from '../../lib/permissions';
import { useRBAC } from '../../hooks/useRBAC';
import { EditProjectDialog } from '../project/EditProjectDialog';
import { RoleEmptyState } from '../common/RoleEmptyState';

interface ProjectsDashboardProps {
  onProjectSelect: (projectId: string, projectName: string) => void;
  onCreateProject?: () => void;
}

type ViewMode = 'grid' | 'list';
type FilterMode = 'all' | 'active' | 'review' | 'final' | 'delivered' | 'archived';

export function ProjectsDashboard({ onProjectSelect, onCreateProject }: ProjectsDashboardProps) {
  const { user } = useAuth();
  const { projects: hierarchicalProjects } = useAppStore('projects');
  const { ctx } = useRBAC();
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  
  // Use RBAC permissions
  const canCreateProject = canManageProjects(user);

  // Scope projects to what the current user can access
  const accessibleProjectIds = new Set(ctx.accessibleProjectIds);

  // Scope projects first, then apply search/status filters. Admin/Producer users
  // should see all projects in their tenant only, while talent/viewer/client users
  // should see explicit project memberships only.
  const scopedProjects = hierarchicalProjects.filter(project => {
    if (ctx.isPlatformOnly) return false;
    if (ctx.isOrgAdmin) return project.organizationId === user?.organizationId;
    return accessibleProjectIds.has(project.id);
  });

  // Filter projects
  const filteredProjects = scopedProjects.filter(project => {
    const matchesFilter = filterMode === 'all' || project.status === filterMode;
    const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          project.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          project.description?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const activeCount = scopedProjects.filter(p => p.status === 'active').length;
  const reviewCount = scopedProjects.filter(p => p.status === 'review').length;

  return (
    <div className="space-y-6">
      {/* Stats Summary */}
      <div className="text-sm text-muted-foreground">
        {filteredProjects.length} {filterMode === 'all' ? 'total' : filterMode} production{filteredProjects.length !== 1 ? 's' : ''}
      </div>

      {/* Toolbar: Search, Filters, View Toggle, Create Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1">
          {/* Search */}
          <Input
            type="search"
            placeholder="Search productions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="max-w-xs"
          />

          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <Button
              variant={filterMode === 'all' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterMode('all')}
            >
              All Productions
            </Button>
            <Button
              variant={filterMode === 'active' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterMode('active')}
            >
              Active
              <Badge variant="secondary" className="ml-2">{activeCount}</Badge>
            </Button>
            <Button
              variant={filterMode === 'review' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterMode('review')}
            >
              Review
              <Badge variant="secondary" className="ml-2">{reviewCount}</Badge>
            </Button>
            <Button
              variant={filterMode === 'archived' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setFilterMode('archived')}
            >
              Archived
            </Button>
          </div>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <Button
            variant={viewMode === 'grid' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('grid')}
          >
            <Grid3x3 className="w-4 h-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
          >
            <List className="w-4 h-4" />
          </Button>

          {/* Create Project Button */}
          {canCreateProject && (
            <Button onClick={onCreateProject}>
              <Plus className="w-4 h-4 mr-2" />
              New Production
            </Button>
          )}
        </div>
      </div>

      {/* Projects Grid/List */}
      {filteredProjects.length === 0 ? (
        <RoleEmptyState
          icon={Package}
          title={searchQuery || filterMode !== 'all' ? 'No matching productions found' : canCreateProject ? 'No productions created yet' : 'No productions assigned yet'}
          description={
            searchQuery || filterMode !== 'all'
              ? 'Try clearing your search or filters. The project list only shows productions that match your current view and your role permissions.'
              : canCreateProject
              ? 'Create a production to define deliverables, recruit talent, manage reviews, and track participation value.'
              : 'You will see productions here when a producer assigns you to a role, accepts your application, or shares project access with you.'
          }
          guidance={
            canCreateProject
              ? 'This keeps project creation with tenant/project owners while talent and viewers stay scoped to assigned work.'
              : 'If you expected to see a project, ask the project owner to confirm your role assignment or shared access.'
          }
          action={!searchQuery && filterMode === 'all' && canCreateProject && onCreateProject ? { label: 'Create Production', onClick: onCreateProject } : undefined}
          secondaryAction={searchQuery || filterMode !== 'all' ? { label: 'Clear Filters', onClick: () => { setSearchQuery(''); setFilterMode('all'); } } : undefined}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredProjects.map((project) => (
            <ProjectCard 
              key={project.id} 
              project={project} 
              onSelect={() => onProjectSelect(project.id, project.name)}
              onEdit={canCreateProject ? () => setEditingProject(project) : undefined}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProjects.map((project) => (
            <ProjectListItem 
              key={project.id} 
              project={project} 
              onSelect={() => onProjectSelect(project.id, project.name)}
              onEdit={canCreateProject ? () => setEditingProject(project) : undefined}
            />
          ))}
        </div>
      )}
      {editingProject && (
        <EditProjectDialog
          isOpen={!!editingProject}
          project={editingProject}
          onClose={() => setEditingProject(null)}
        />
      )}
    </div>
  );
}

// Project Card Component (Grid View)
function ProjectCard({ project, onSelect, onEdit }: { project: Project; onSelect: () => void; onEdit?: () => void }) {
  const getProjectTypeIcon = (type: Project['type']) => {
    switch (type) {
      case 'movie': return <Film className="w-4 h-4" />;
      case 'tv': return <Tv className="w-4 h-4" />;
      case 'music': return <Music className="w-4 h-4" />;
      default: return <Package className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: Project['status']) => {
    switch (status) {
      case 'active': return 'bg-blue-500';
      case 'review': return 'bg-yellow-500';
      case 'final': return 'bg-purple-500';
      case 'delivered': return 'bg-green-500';
      case 'archived': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusLabel = (status: Project['status']) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const completionPercentage = project.totalDeliverables 
    ? Math.round((project.completedDeliverables || 0) / project.totalDeliverables * 100)
    : 0;

  return (
    <Card 
      className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
      onClick={onSelect}
    >
      {/* Thumbnail */}
      <div className="h-40 bg-gradient-to-br from-blue-500 to-purple-600 relative overflow-hidden">
        {project.thumbnail ? (
          <img 
            src={project.thumbnail} 
            alt={project.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-white/70">
              <Package className="w-12 h-12 mx-auto mb-2" />
              <p className="text-xs">No thumbnail</p>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
        
        <div className="absolute top-3 left-3">
          <Badge className="bg-white/90 text-black backdrop-blur-sm">
            {getProjectTypeIcon(project.type)}
            <span className="ml-1 capitalize">{project.type}</span>
          </Badge>
        </div>
        <div className="absolute top-3 right-3 flex items-center gap-2">
          {onEdit && (
            <Button
              variant="secondary"
              size="sm"
              className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => { e.stopPropagation(); onEdit(); }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          )}
          <div className={`w-2 h-2 rounded-full ${getStatusColor(project.status)}`} />
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate group-hover:text-primary transition-colors">
              {project.name}
            </h3>
            <p className="text-xs text-muted-foreground mt-1">
              {project.totalDeliverables || 0} {project.deliverableTerminologyPlural}
            </p>
          </div>
          <Badge variant="outline" className="ml-2">
            {getStatusLabel(project.status)}
          </Badge>
        </div>

        {project.description && (
          <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
            {project.description}
          </p>
        )}

        {/* Progress */}
        {project.totalDeliverables && project.totalDeliverables > 0 && (
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Completion</span>
              <span className="text-xs font-semibold">{completionPercentage}%</span>
            </div>
            <Progress value={completionPercentage} className="h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">
              {project.completedDeliverables || 0} of {project.totalDeliverables} complete
            </p>
          </div>
        )}

        {/* Metadata */}
        {project.metadata?.clientName && (
          <div className="text-xs text-muted-foreground mb-3">
            Client: {project.metadata.clientName}
          </div>
        )}

        {/* Actions */}
        <div className="mt-4 pt-4 border-t border-border">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-full justify-between group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
          >
            View {project.deliverableTerminologyPlural}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

// Project List Item Component (List View)
function ProjectListItem({ project, onSelect, onEdit }: { project: Project; onSelect: () => void; onEdit?: () => void }) {
  const getProjectTypeIcon = (type: Project['type']) => {
    switch (type) {
      case 'movie': return <Film className="w-4 h-4" />;
      case 'tv': return <Tv className="w-4 h-4" />;
      case 'music': return <Music className="w-4 h-4" />;
      default: return <Package className="w-4 h-4" />;
    }
  };

  const completionPercentage = project.totalDeliverables 
    ? Math.round((project.completedDeliverables || 0) / project.totalDeliverables * 100)
    : 0;

  return (
    <Card 
      className="p-4 hover:shadow-md transition-shadow cursor-pointer group"
      onClick={onSelect}
    >
      <div className="flex items-center gap-4">
        {/* Thumbnail */}
        <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white flex-shrink-0 overflow-hidden relative">
          {project.thumbnail ? (
            <img 
              src={project.thumbnail} 
              alt={project.name}
              className="w-full h-full object-cover"
            />
          ) : (
            getProjectTypeIcon(project.type)
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold group-hover:text-primary transition-colors">
              {project.name}
            </h3>
            <Badge variant="outline" className="capitalize">
              {project.status}
            </Badge>
          </div>
          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="capitalize flex items-center gap-1">
              {getProjectTypeIcon(project.type)}
              {project.type}
            </span>
            <span>{project.totalDeliverables || 0} {project.deliverableTerminologyPlural}</span>
            {project.metadata?.clientName && (
              <span>Client: {project.metadata.clientName}</span>
            )}
          </div>
        </div>

        {/* Progress */}
        {project.totalDeliverables && project.totalDeliverables > 0 && (
          <div className="w-48 flex-shrink-0">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-muted-foreground">Completion</span>
              <span className="text-xs font-semibold">{completionPercentage}%</span>
            </div>
            <Progress value={completionPercentage} className="h-2" />
          </div>
        )}

        {/* Action */}
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={(e) => { e.stopPropagation(); onEdit(); }}
          >
            <Pencil className="w-4 h-4" />
          </Button>
        )}
        <Button 
          variant="ghost" 
          size="sm"
          className="flex-shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
        >
          Open
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </Card>
  );
}
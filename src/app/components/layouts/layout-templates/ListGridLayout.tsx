import { ReactNode } from 'react';
import { ChevronRight, Grid3x3, List } from 'lucide-react';
import { Button } from '../../ui/button';

interface BreadcrumbItem {
  label: string;
  onClick?: () => void;
}

type ViewMode = 'grid' | 'list';

export interface ListGridLayoutProps {
  // Navigation
  breadcrumb?: BreadcrumbItem[];
  
  // Header
  title: string;
  description?: string;
  icon?: ReactNode;
  
  // Primary action (e.g., "Create Project", "Upload Asset")
  primaryAction?: ReactNode;
  
  // Filter bar
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  filters?: ReactNode;
  sorting?: ReactNode;
  
  // View mode toggle
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  showViewModeToggle?: boolean;
  
  // Additional filter bar actions
  filterActions?: ReactNode;
  
  // Content
  children: ReactNode;
  
  // Options
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'full';
  showFilterBar?: boolean;
}

/**
 * Template D: List/Grid Layout
 * 
 * ⚠️ IMPORTANT: This layout does NOT include TopBar
 * TopBar should be rendered at the root level and is always visible.
 * This layout provides structure for page content BELOW TopBar.
 * 
 * Best for: Projects List, Deliverables List, Asset Gallery, Team Members
 * 
 * Structure:
 * - Page header with title and primary action
 * - Filter bar with search, filters, sort, view mode
 * - Content area displaying grid or list
 * - Consistent card styling
 */
export function ListGridLayout({
  breadcrumb,
  title,
  description,
  icon,
  primaryAction,
  searchPlaceholder = 'Search...',
  onSearchChange,
  filters,
  sorting,
  viewMode = 'grid',
  onViewModeChange,
  showViewModeToggle = true,
  filterActions,
  children,
  maxWidth = '7xl',
  showFilterBar = true,
}: ListGridLayoutProps) {
  const maxWidthClass = maxWidth === 'full' ? 'max-w-full' : `max-w-${maxWidth}`;
  
  return (
    <div className="flex flex-col h-full">
      {/* Page Header */}
      <div className="border-b border-border bg-card">
        <div className={`${maxWidthClass} mx-auto px-6 py-6`}>
          {/* Breadcrumb */}
          {breadcrumb && breadcrumb.length > 0 && (
            <div className="flex items-center gap-2 mb-3">
              {breadcrumb.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  {item.onClick ? (
                    <button
                      onClick={item.onClick}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {item.label}
                    </button>
                  ) : (
                    <span className="text-sm font-medium text-foreground">
                      {item.label}
                    </span>
                  )}
                  {index < breadcrumb.length - 1 && (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )}
                </div>
              ))}
            </div>
          )}
          
          {/* Title & Primary Action */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              {icon && (
                <div className="mt-1 text-primary shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                {description && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {description}
                  </p>
                )}
              </div>
            </div>
            
            {primaryAction && (
              <div className="shrink-0">
                {primaryAction}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Filter Bar */}
      {showFilterBar && (
        <div className="h-14 px-6 border-b border-border bg-muted/5 shrink-0">
          <div className={`${maxWidthClass} mx-auto h-full flex items-center gap-3`}>
            {/* Search */}
            {onSearchChange && (
              <div className="flex-1 max-w-sm">
                <input
                  type="text"
                  placeholder={searchPlaceholder}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            )}
            
            {/* Filters */}
            {filters && (
              <div className="flex items-center gap-2">
                {filters}
              </div>
            )}
            
            {/* Sorting */}
            {sorting && (
              <div className="flex items-center gap-2">
                {sorting}
              </div>
            )}
            
            <div className="flex-1" />
            
            {/* Additional Actions */}
            {filterActions && (
              <div className="flex items-center gap-2">
                {filterActions}
              </div>
            )}
            
            {/* View Mode Toggle */}
            {showViewModeToggle && onViewModeChange && (
              <div className="flex items-center gap-1 border border-border rounded-md">
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('grid')}
                  className="h-8"
                >
                  <Grid3x3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => onViewModeChange('list')}
                  className="h-8"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
      
      {/* Content Area */}
      <div className="flex-1 overflow-auto bg-background">
        <div className={`${maxWidthClass} mx-auto p-6`}>
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Example Usage - Projects Dashboard:
 * 
 * <ListGridLayout
 *   breadcrumb={[
 *     { label: "Dashboard", onClick: () => navigate('/') },
 *     { label: "Projects" }
 *   ]}
 *   title="Projects"
 *   description="12 active projects • 3 in review"
 *   icon={<Film className="w-8 h-8" />}
 *   primaryAction={
 *     <Button>
 *       <Plus className="w-4 h-4 mr-2" />
 *       New Project
 *     </Button>
 *   }
 *   searchPlaceholder="Search projects..."
 *   onSearchChange={setSearchQuery}
 *   filters={
 *     <>
 *       <Select value={statusFilter} onValueChange={setStatusFilter}>
 *         <SelectTrigger className="w-32">
 *           <SelectValue placeholder="Status" />
 *         </SelectTrigger>
 *         <SelectContent>
 *           <SelectItem value="all">All Status</SelectItem>
 *           <SelectItem value="active">Active</SelectItem>
 *           <SelectItem value="review">In Review</SelectItem>
 *         </SelectContent>
 *       </Select>
 *       
 *       <Select value={typeFilter} onValueChange={setTypeFilter}>
 *         <SelectTrigger className="w-32">
 *           <SelectValue placeholder="Type" />
 *         </SelectTrigger>
 *         <SelectContent>
 *           <SelectItem value="all">All Types</SelectItem>
 *           <SelectItem value="movie">Movie</SelectItem>
 *           <SelectItem value="tv">TV</SelectItem>
 *           <SelectItem value="music">Music</SelectItem>
 *         </SelectContent>
 *       </Select>
 *     </>
 *   }
 *   sorting={
 *     <Select value={sortBy} onValueChange={setSortBy}>
 *       <SelectTrigger className="w-40">
 *         <SelectValue />
 *       </SelectTrigger>
 *       <SelectContent>
 *         <SelectItem value="updated">Recently Updated</SelectItem>
 *         <SelectItem value="created">Recently Created</SelectItem>
 *         <SelectItem value="name">Name A-Z</SelectItem>
 *       </SelectContent>
 *     </Select>
 *   }
 *   viewMode={viewMode}
 *   onViewModeChange={setViewMode}
 * >
 *   {viewMode === 'grid' ? (
 *     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 *       {projects.map(project => (
 *         <ProjectCard key={project.id} project={project} />
 *       ))}
 *     </div>
 *   ) : (
 *     <div className="space-y-3">
 *       {projects.map(project => (
 *         <ProjectListItem key={project.id} project={project} />
 *       ))}
 *     </div>
 *   )}
 * </ListGridLayout>
 * 
 * 
 * Example Usage - Deliverables List:
 * 
 * <ListGridLayout
 *   breadcrumb={[
 *     { label: "Projects", onClick: () => navigate('/projects') },
 *     { label: project.name }
 *   ]}
 *   title={project.deliverableTerminologyPlural}
 *   description={`${project.totalDeliverables} total • ${project.completedDeliverables} completed`}
 *   primaryAction={
 *     <Button>
 *       <Plus className="w-4 h-4 mr-2" />
 *       New {project.deliverableTerminology}
 *     </Button>
 *   }
 *   searchPlaceholder={`Search ${project.deliverableTerminologyPlural.toLowerCase()}...`}
 *   onSearchChange={setSearchQuery}
 *   filters={
 *     <Select value={statusFilter} onValueChange={setStatusFilter}>
 *       <SelectTrigger className="w-32">
 *         <SelectValue placeholder="Status" />
 *       </SelectTrigger>
 *     </Select>
 *   }
 *   viewMode={viewMode}
 *   onViewModeChange={setViewMode}
 * >
 *   // Deliverable cards/list here
 * </ListGridLayout>
 */
import { ReactNode } from 'react';
import { Input } from '../../ui/input';
import { Button } from '../../ui/button';
import { Grid3x3, List as ListIcon } from 'lucide-react';

/**
 * GridListTemplate - Consistent layout for browsing collections
 * 
 * Use for: Assets, Team members, Episodes list, Projects list
 * 
 * Features:
 * - Search bar
 * - Filter controls
 * - Grid/List view toggle
 * - Action buttons
 * - Summary stats (optional)
 * - Empty state
 */

interface GridListTemplateProps {
  // Summary (optional) - displayed at top
  summary?: ReactNode;
  
  // Search
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  
  // Filters
  filters?: ReactNode;
  
  // View mode
  viewMode: 'grid' | 'list';
  onViewModeChange: (mode: 'grid' | 'list') => void;
  
  // Actions
  primaryAction?: ReactNode;
  secondaryActions?: ReactNode;
  
  // Content
  children: ReactNode;
  
  // Empty state
  emptyState?: ReactNode;
  isEmpty?: boolean;
}

export function GridListTemplate({
  summary,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  filters,
  viewMode,
  onViewModeChange,
  primaryAction,
  secondaryActions,
  children,
  emptyState,
  isEmpty = false,
}: GridListTemplateProps) {
  return (
    <div className="space-y-6">
      {/* Summary Stats (optional) */}
      {summary && (
        <div className="text-sm text-muted-foreground">
          {summary}
        </div>
      )}

      {/* Toolbar: Search, Filters, View Toggle, Actions */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {/* Left: Search + Filters */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Input
            type="search"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            className="max-w-xs"
          />
          {filters}
        </div>

        {/* Right: View Toggle + Actions */}
        <div className="flex items-center gap-2">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 border rounded-lg p-1">
            <Button
              variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange('grid')}
              className="h-8 w-8 p-0"
              aria-label="Grid view"
            >
              <Grid3x3 className="w-4 h-4" />
            </Button>
            <Button
              variant={viewMode === 'list' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => onViewModeChange('list')}
              className="h-8 w-8 p-0"
              aria-label="List view"
            >
              <ListIcon className="w-4 h-4" />
            </Button>
          </div>

          {/* Secondary Actions */}
          {secondaryActions}

          {/* Primary Action */}
          {primaryAction}
        </div>
      </div>

      {/* Content or Empty State */}
      {isEmpty && emptyState ? emptyState : children}
    </div>
  );
}
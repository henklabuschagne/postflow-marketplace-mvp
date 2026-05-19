import React, { ReactNode } from 'react';
import { Card } from '../../ui/card';
import { Badge } from '../../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../ui/tabs';
import {
  List,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  Circle,
  AlertCircle as AlertCircleIcon,
  RefreshCw,
} from 'lucide-react';
import { Button } from '../../ui/button';

/**
 * ScheduleTemplate - Consistent layout for schedule views
 * 
 * Use for: Project Schedule, Deliverable Schedule
 * 
 * Features:
 * - Optional stats summary cards
 * - View mode tabs (Gantt, Calendar, List)
 * - Toolbar with actions
 * - Consistent spacing
 */

export interface ScheduleStats {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  notStartedTasks: number;
  overdueTasks: number;
  health: 'on-track' | 'at-risk' | 'delayed';
}

interface ScheduleTemplateProps {
  // Stats (optional - can be hidden for cleaner view)
  stats?: ScheduleStats;
  showStats?: boolean;
  
  // View mode tabs
  viewMode: 'gantt' | 'calendar' | 'list';
  onViewModeChange: (mode: 'gantt' | 'calendar' | 'list') => void;
  
  // Toolbar actions
  toolbar?: ReactNode;
  
  // Tab content
  ganttContent: ReactNode;
  calendarContent: ReactNode;
  listContent: ReactNode;
}

export function ScheduleTemplate({
  stats,
  showStats = false,
  viewMode,
  onViewModeChange,
  toolbar,
  ganttContent,
  calendarContent,
  listContent,
}: ScheduleTemplateProps) {
  return (
    <div className="flex flex-col h-full w-full">
      {/* Stats Summary (optional) */}
      {showStats && stats && (
        <div className="w-full px-6 pt-6 pb-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Total Tasks</div>
                  <div className="text-2xl font-bold">{stats.totalTasks}</div>
                </div>
                <List className="w-8 h-8 text-muted-foreground" />
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Completed</div>
                  <div className="text-2xl font-bold text-green-600">
                    {stats.completedTasks}
                  </div>
                </div>
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">In Progress</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {stats.inProgressTasks}
                  </div>
                </div>
                <Clock className="w-8 h-8 text-blue-600" />
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Not Started</div>
                  <div className="text-2xl font-bold text-muted-foreground">
                    {stats.notStartedTasks}
                  </div>
                </div>
                <Circle className="w-8 h-8 text-muted-foreground" />
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Overdue</div>
                  <div className="text-2xl font-bold text-orange-600">
                    {stats.overdueTasks}
                  </div>
                </div>
                <AlertTriangle className="w-8 h-8 text-orange-600" />
              </div>
            </Card>

            <Card className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">Health</div>
                  <Badge
                    variant={
                      stats.health === 'on-track'
                        ? 'default'
                        : stats.health === 'at-risk'
                        ? 'secondary'
                        : 'destructive'
                    }
                    className="text-xs"
                  >
                    {stats.health === 'on-track'
                      ? 'On Track'
                      : stats.health === 'at-risk'
                      ? 'At Risk'
                      : 'Delayed'}
                  </Badge>
                </div>
                <TrendingUp
                  className={`w-8 h-8 ${
                    stats.health === 'on-track'
                      ? 'text-green-600'
                      : stats.health === 'at-risk'
                      ? 'text-yellow-600'
                      : 'text-red-600'
                  }`}
                />
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Schedule Tabs */}
      <Tabs
        value={viewMode}
        onValueChange={(v) => onViewModeChange(v as 'gantt' | 'calendar' | 'list')}
        className="flex-1 flex flex-col overflow-hidden"
      >
        {/* Tabs Header with Toolbar */}
        <div className="border-b border-border bg-card px-6">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="gantt">Gantt Chart</TabsTrigger>
              <TabsTrigger value="calendar">Calendar</TabsTrigger>
              <TabsTrigger value="list">List</TabsTrigger>
            </TabsList>

            {toolbar && <div className="flex items-center gap-2 py-2">{toolbar}</div>}
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-hidden flex flex-col">
          <TabsContent value="gantt" className="flex-1 m-0 overflow-hidden flex flex-col">
            <TabErrorBoundary tabName="Gantt">
              {ganttContent}
            </TabErrorBoundary>
          </TabsContent>

          <TabsContent value="calendar" className="flex-1 m-0 overflow-hidden flex flex-col">
            <TabErrorBoundary tabName="Calendar">
              {calendarContent}
            </TabErrorBoundary>
          </TabsContent>

          <TabsContent value="list" className="flex-1 m-0 overflow-hidden flex flex-col">
            <TabErrorBoundary tabName="List">
              {listContent}
            </TabErrorBoundary>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}

// ── Error Boundary for individual tab content ──────────────────────────
interface TabErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class TabErrorBoundary extends React.Component<
  { children: ReactNode; tabName: string },
  TabErrorBoundaryState
> {
  constructor(props: { children: ReactNode; tabName: string }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): TabErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error(`[ScheduleTemplate] ${this.props.tabName} tab crashed:`, error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full gap-4 p-8 text-center">
          <div className="p-3 rounded-full bg-destructive/10">
            <AlertCircleIcon className="w-8 h-8 text-destructive" />
          </div>
          <div>
            <h3 className="text-lg font-semibold mb-1">
              {this.props.tabName} view encountered an error
            </h3>
            <p className="text-sm text-muted-foreground max-w-md">
              {this.state.error?.message || 'An unexpected error occurred.'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => this.setState({ hasError: false, error: null })}
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
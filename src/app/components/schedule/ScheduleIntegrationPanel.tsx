import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Input } from '../ui/input';
import {
  ListChecks,
  FileCheck,
  Users,
  Plus,
  Search,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Circle,
  ArrowRight,
  ExternalLink
} from 'lucide-react';
import { ActionItem, ReviewSession } from '../../types/schedule.types';
import { Approval } from '../../types/approval.types';
import { format } from 'date-fns';
import { getWorkflowDisplayName } from '../../lib/permissions';

interface ScheduleIntegrationPanelProps {
  projectId: string;
  actionItems: ActionItem[];
  reviewSessions: ReviewSession[];
  approvals: Approval[];
  onCreateActionItem?: () => void;
  onCreateReview?: () => void;
  onActionItemClick?: (item: ActionItem) => void;
  onReviewClick?: (session: ReviewSession) => void;
  onApprovalClick?: (approval: Approval) => void;
}

export function ScheduleIntegrationPanel({
  projectId,
  actionItems,
  reviewSessions,
  approvals,
  onCreateActionItem,
  onCreateReview,
  onActionItemClick,
  onReviewClick,
  onApprovalClick,
}: ScheduleIntegrationPanelProps) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'actions' | 'reviews' | 'approvals'>('actions');

  const getActionItemStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'open': return 'bg-gray-400';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getActionItemStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
      case 'in_progress': return <Clock className="w-4 h-4 text-blue-600" />;
      case 'open': return <Circle className="w-4 h-4 text-gray-400" />;
      case 'cancelled': return <AlertTriangle className="w-4 h-4 text-red-600" />;
      default: return <Circle className="w-4 h-4 text-gray-400" />;
    }
  };

  const getPriorityBadgeVariant = (priority: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (priority) {
      case 'critical': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getReviewStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-500';
      case 'in_progress': return 'bg-blue-500';
      case 'scheduled': return 'bg-yellow-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getApprovalStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'bg-green-500';
      case 'rejected': return 'bg-red-500';
      case 'changes_requested': return 'bg-yellow-500';
      case 'pending': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  const filteredActionItems = actionItems.filter(item =>
    item.title.toLowerCase().includes(search.toLowerCase()) ||
    item.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredReviewSessions = reviewSessions.filter(session =>
    session.title.toLowerCase().includes(search.toLowerCase()) ||
    session.description?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredApprovals = approvals.filter(approval =>
    approval.title.toLowerCase().includes(search.toLowerCase()) ||
    approval.description?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="border-b border-border bg-card px-4 py-3">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold">Schedule Integration</h2>
          <div className="flex items-center gap-2">
            {activeTab === 'actions' && onCreateActionItem && (
              <Button size="sm" onClick={onCreateActionItem}>
                <Plus className="w-4 h-4 mr-2" />
                Action Item
              </Button>
            )}
            {activeTab === 'reviews' && onCreateReview && (
              <Button size="sm" onClick={onCreateReview}>
                <Plus className="w-4 h-4 mr-2" />
                Review
              </Button>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'actions' | 'reviews' | 'approvals')} className="flex flex-col flex-1 overflow-hidden">
        <div className="border-b border-border bg-card px-4">
          <TabsList className="w-full justify-start">
            <TabsTrigger value="actions" className="flex items-center gap-2">
              <ListChecks className="w-4 h-4" />
              Action Items
              <Badge variant="secondary" className="ml-1">{actionItems.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="reviews" className="flex items-center gap-2">
              <Users className="w-4 h-4" />
              Reviews
              <Badge variant="secondary" className="ml-1">{reviewSessions.length}</Badge>
            </TabsTrigger>
            <TabsTrigger value="approvals" className="flex items-center gap-2">
              <FileCheck className="w-4 h-4" />
              Approvals
              <Badge variant="secondary" className="ml-1">{approvals.length}</Badge>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Action Items Tab */}
        <TabsContent value="actions" className="flex-1 overflow-auto m-0 p-4">
          <div className="space-y-2">
            {filteredActionItems.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <ListChecks className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No action items found</p>
              </div>
            ) : (
              filteredActionItems.map((item) => (
                <Card
                  key={item.id}
                  className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => onActionItemClick?.(item)}
                >
                  <div className="flex items-start gap-3">
                    {getActionItemStatusIcon(item.status)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3 className="font-semibold">{item.title}</h3>
                          {item.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {item.description}
                            </p>
                          )}
                        </div>
                        <Badge variant={getPriorityBadgeVariant(item.priority)} className="flex-shrink-0">
                          {item.priority}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                        {item.dueDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {format(new Date(item.dueDate), 'MMM d, yyyy')}
                          </div>
                        )}
                        {item.assignedTo && item.assignedTo.length > 0 && (
                          <div className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {item.assignedTo.length} assigned
                          </div>
                        )}
                        {item.workflowType && (
                          <Badge
                            variant="outline"
                            className="text-xs"
                            style={{ borderColor: item.workflowColor, color: item.workflowColor }}
                          >
                            {getWorkflowDisplayName(item.workflowType)}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-xs">
                          {item.source}
                        </Badge>
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Review Sessions Tab */}
        <TabsContent value="reviews" className="flex-1 overflow-auto m-0 p-4">
          <div className="space-y-2">
            {filteredReviewSessions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No review sessions found</p>
              </div>
            ) : (
              filteredReviewSessions.map((session) => (
                <Card
                  key={session.id}
                  className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => onReviewClick?.(session)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 ${getReviewStatusColor(session.status)}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3 className="font-semibold">{session.title}</h3>
                          {session.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {session.description}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className="flex-shrink-0">
                          {session.type}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {format(new Date(session.scheduledDate), 'MMM d, yyyy')}
                          {session.scheduledTime && ` at ${session.scheduledTime}`}
                        </div>
                        {session.duration && (
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {session.duration} min
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {session.participants.length} participants
                        </div>
                        {session.actionItems.length > 0 && (
                          <div className="flex items-center gap-1">
                            <ListChecks className="w-3 h-3" />
                            {session.actionItems.length} action items
                          </div>
                        )}
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Approvals Tab */}
        <TabsContent value="approvals" className="flex-1 overflow-auto m-0 p-4">
          <div className="space-y-2">
            {filteredApprovals.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <FileCheck className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No approvals found</p>
              </div>
            ) : (
              filteredApprovals.map((approval) => (
                <Card
                  key={approval.id}
                  className="p-4 hover:bg-muted/50 transition-colors cursor-pointer"
                  onClick={() => onApprovalClick?.(approval)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-2 ${getApprovalStatusColor(approval.status)}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h3 className="font-semibold">{approval.title}</h3>
                          {approval.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {approval.description}
                            </p>
                          )}
                        </div>
                        <Badge variant="outline" className="flex-shrink-0">
                          {approval.type}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
                        {approval.dueDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            Due {format(new Date(approval.dueDate), 'MMM d, yyyy')}
                          </div>
                        )}
                        <div className="flex items-center gap-1">
                          <FileCheck className="w-3 h-3" />
                          {approval.currentApprovals}/{approval.requiredApprovals} approved
                        </div>
                        <div className="flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {approval.approvers.length} approvers
                        </div>
                      </div>

                      {/* Approvers */}
                      <div className="flex items-center gap-2 mt-2">
                        {approval.approvers.slice(0, 5).map((approver) => (
                          <div
                            key={approver.userId}
                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                              approver.status === 'approved'
                                ? 'bg-green-100 text-green-700 ring-2 ring-green-500'
                                : approver.status === 'rejected'
                                ? 'bg-red-100 text-red-700 ring-2 ring-red-500'
                                : approver.status === 'changes_requested'
                                ? 'bg-yellow-100 text-yellow-700 ring-2 ring-yellow-500'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                            title={`${approver.userName} - ${approver.status}`}
                          >
                            {approver.userName.charAt(0).toUpperCase()}
                          </div>
                        ))}
                        {approval.approvers.length > 5 && (
                          <div className="text-xs text-muted-foreground">
                            +{approval.approvers.length - 5} more
                          </div>
                        )}
                      </div>
                    </div>
                    <ExternalLink className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
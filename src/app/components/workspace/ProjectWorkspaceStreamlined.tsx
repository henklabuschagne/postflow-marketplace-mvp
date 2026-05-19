import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { TimelinePlayer } from '../mockup/TimelinePlayer';
import { EnhancedTimeline } from '../timeline/EnhancedTimeline';
import { useAuth } from '../../contexts/AuthContext';
import { canAccessWorkflow, getUserAccessibleWorkflows, WORKFLOWS, type WorkflowType } from '../../lib/permissions';
import { useKeyboardShortcuts, playbackShortcuts, navigationShortcuts, commentShortcuts } from '../../hooks/useKeyboardShortcuts';
import { KeyboardShortcutsHelp } from '../help/KeyboardShortcutsHelp';

import { 
  Scissors, 
  Palette, 
  Sparkles, 
  Volume2, 
  Subtitles, 
  Mic, 
  Footprints, 
  Music, 
  CheckSquare, 
  Package,
  Search,
  Bell,
  Filter,
  LayoutGrid,
  List,
  Maximize2,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  User,
  X,
  GitBranch,
  Film
} from 'lucide-react';

import { 
  mockWorkflowStatuses, 
} from '../../lib/projectWorkspaceMockData';

import { getWorkflowTeam } from '../../lib/teamWorkflowMockData';

import { toast } from "sonner@2.0.3";
import { useAppStore } from '../../hooks/useAppStore';

interface ProjectWorkspaceProps {
  projectId: string;
  projectName: string;
  initialWorkflowTab?: string;
}

type ViewMode = 'overview' | 'timeline' | 'workflow';
type RightPanelMode = 'comments' | 'activity' | 'files' | 'team';

export function ProjectWorkspaceStreamlined({ projectId, projectName, initialWorkflowTab }: ProjectWorkspaceProps) {
  const { user } = useAuth();
  const { timelineComments: mockTimelineComments } = useAppStore('timelineComments');
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterView, setFilterView] = useState<'all' | 'my-tasks' | 'needs-approval' | 'blocked'>('all');
  const [showVersionHistory, setShowVersionHistory] = useState(false);
  const [showKeyboardHelp, setShowKeyboardHelp] = useState(false);

  const duration = 320;

  // Keyboard shortcuts
  const shortcuts = [
    playbackShortcuts.playPause(() => setIsPlaying(!isPlaying)),
    playbackShortcuts.skipBackward(() => setCurrentTime(Math.max(0, currentTime - 1))),
    playbackShortcuts.skipForward(() => setCurrentTime(Math.min(duration, currentTime + 1))),
    playbackShortcuts.frameBackward(() => setCurrentTime(Math.max(0, currentTime - (1/24)))),
    playbackShortcuts.frameForward(() => setCurrentTime(Math.min(duration, currentTime + (1/24)))),
    navigationShortcuts.help(() => setShowKeyboardHelp(true)),
    navigationShortcuts.escape(() => {
      if (showKeyboardHelp) setShowKeyboardHelp(false);
      if (showVersionHistory) setShowVersionHistory(false);
    }),
  ];

  useKeyboardShortcuts({ shortcuts, enabled: true });

  // All available workflows
  const allWorkflows = [
    { id: WORKFLOWS.EDITING, name: 'Editing', icon: Scissors, color: 'text-primary' },
    { id: WORKFLOWS.COLOR, name: 'Color', icon: Palette, color: 'text-purple-600' },
    { id: WORKFLOWS.VFX, name: 'VFX', icon: Sparkles, color: 'text-pink-600' },
    { id: WORKFLOWS.SOUND_DESIGN, name: 'Sound', icon: Volume2, color: 'text-orange-600' },
    { id: WORKFLOWS.SUBTITLES, name: 'Subtitles', icon: Subtitles, color: 'text-cyan-600' },
    { id: WORKFLOWS.ADR, name: 'ADR', icon: Mic, color: 'text-red-600' },
    { id: WORKFLOWS.FOLEY, name: 'Foley', icon: Footprints, color: 'text-emerald-600' },
    { id: WORKFLOWS.MUSIC, name: 'Music', icon: Music, color: 'text-violet-600' },
    { id: WORKFLOWS.QC, name: 'QC', icon: CheckSquare, color: 'text-green-600' },
    { id: WORKFLOWS.DELIVERY, name: 'Delivery', icon: Package, color: 'text-indigo-600' },
  ];

  // Filter workflows based on user's access permissions
  const accessibleWorkflows = allWorkflows.filter(workflow => {
    if (!user) return false;
    return canAccessWorkflow(user, workflow.id as WorkflowType);
  });

  // Use first accessible workflow as default selected
  const [selectedWorkflow, setSelectedWorkflow] = useState(
    accessibleWorkflows.length > 0 ? accessibleWorkflows[0].id : WORKFLOWS.EDITING
  );

  const getWorkflowStatus = (workflowId: string) => {
    return mockWorkflowStatuses.find(w => 
      w.name.toLowerCase().includes(workflowId) || 
      workflowId.includes(w.name.toLowerCase())
    );
  };

  const getWorkflowComments = () => {
    const workflowName = accessibleWorkflows.find(w => w.id === selectedWorkflow)?.name || '';
    return mockTimelineComments.filter(comment => {
      if (!comment.workflow) return false;
      return comment.workflow.toLowerCase().includes(selectedWorkflow) || 
             selectedWorkflow.includes(comment.workflow.toLowerCase().split(' ')[0].toLowerCase());
    });
  };

  const workflowComments = getWorkflowComments();

  // Get all unresolved comments across workflows
  const unresolvedComments = mockTimelineComments.filter(c => !c.resolved);
  const needsApproval = mockWorkflowStatuses.filter(w => w.status === 'review').length;
  const blockedItems = mockWorkflowStatuses.filter(w => w.status === 'blocked').length;

  return (
    <div className="flex h-full flex-col w-full">
      {/* Keyboard Shortcuts Help Modal */}
      {showKeyboardHelp && <KeyboardShortcutsHelp onClose={() => setShowKeyboardHelp(false)} />}
      
      {/* Timeline View */}
      {viewMode === 'timeline' && <EnhancedTimeline deliverableId={projectId} initialWorkflowTab={initialWorkflowTab} />}
    </div>
  );
}

// Activity Panel Component
function ActivityPanel({ workflows }: { workflows: any[] }) {
  const recentActivity = [
    {
      id: '1',
      type: 'comment',
      user: 'Sarah Chen',
      userAvatar: 'SC',
      action: 'commented on Color Grading',
      time: '5m ago',
      workflow: 'color',
    },
    {
      id: '2',
      type: 'approval',
      user: 'Director',
      userAvatar: 'DR',
      action: 'approved Editing workflow',
      time: '1h ago',
      workflow: 'editing',
    },
    {
      id: '3',
      type: 'upload',
      user: 'David Kim',
      userAvatar: 'DK',
      action: 'uploaded Final_Mix_v2.wav',
      time: '2h ago',
      workflow: 'sound',
    },
    {
      id: '4',
      type: 'comment',
      user: 'Mike Johnson',
      userAvatar: 'MJ',
      action: 'commented on VFX',
      time: '3h ago',
      workflow: 'vfx',
    },
    {
      id: '5',
      type: 'version',
      user: 'Emma Davis',
      userAvatar: 'ED',
      action: 'uploaded version 6',
      time: '5h ago',
      workflow: 'editing',
    },
  ];

  return (
    <div className="p-4 space-y-3">
      <h3 className="font-semibold text-sm">Recent Activity</h3>
      {recentActivity.map((activity) => (
        <Card key={activity.id} className="p-3 hover:shadow-sm transition-shadow cursor-pointer">
          <div className="flex items-start gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {activity.userAvatar}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm">
                <span className="font-medium">{activity.user}</span>{' '}
                <span className="text-muted-foreground">{activity.action}</span>
              </p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-muted-foreground">{activity.time}</span>
                <Badge variant="outline" className="text-[10px] capitalize">
                  {activity.workflow}
                </Badge>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}

// Comments Panel Component  
function CommentsPanel({ 
  comments, 
  workflowName,
  onTimelineJump 
}: { 
  comments: any[];
  workflowName: string;
  onTimelineJump: (time: number) => void;
}) {
  const getRelativeTime = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffMs = now.getTime() - past.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">{workflowName} Comments</h3>
        <Button variant="outline" size="sm" onClick={() => toast.info('Add Comment', { description: 'Use the Comments panel in the main project view for full commenting features.' })}>Add</Button>
      </div>

      {comments.length === 0 ? (
        <Card className="p-6 text-center">
          <MessageSquare className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">No comments</p>
        </Card>
      ) : (
        comments.map((comment) => (
          <Card 
            key={comment.id}
            className={`p-3 hover:shadow-sm transition-shadow cursor-pointer ${
              comment.resolved ? 'opacity-60' : ''
            }`}
            onClick={() => onTimelineJump(comment.timeInSeconds)}
          >
            <div className="flex items-start gap-2 mb-2">
              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                {comment.userAvatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">{comment.userName}</span>
                  {comment.resolved && (
                    <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600">✓</Badge>
                  )}
                </div>
                <div className="text-xs font-mono text-muted-foreground">
                  {comment.timecode}
                </div>
              </div>
            </div>
            <p className="text-sm">{comment.content}</p>
            <div className="text-xs text-muted-foreground mt-2">
              {getRelativeTime(comment.createdAt)}
            </div>
          </Card>
        ))
      )}
    </div>
  );
}

// Files Panel Component
function FilesPanel() {
  const files = [
    { id: '1', name: 'Final_Edit_v8.mp4', versionNumber: 8, fileSize: '4.2 GB', uploadedBy: 'Sarah Chen', uploadedAt: Date.now() - 3600000, storageProvider: 'Frame.io', isCurrentVersion: true },
    { id: '2', name: 'Color_Grade_v6.dpx', versionNumber: 6, fileSize: '12 GB', uploadedBy: 'Emma Davis', uploadedAt: Date.now() - 7200000, storageProvider: 'Dropbox', isCurrentVersion: false },
    { id: '3', name: 'Sound_Mix_v4.wav', versionNumber: 4, fileSize: '1.8 GB', uploadedBy: 'David Kim', uploadedAt: Date.now() - 10800000, storageProvider: 'Google Drive', isCurrentVersion: false },
  ];

  const getRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diffMs = now - timestamp;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm">Recent Files</h3>
          <Button variant="outline" size="sm" onClick={() => toast.info('Link from Storage', { description: 'External storage linking will be available when connected to a backend.' })}>Link from Storage</Button>
        </div>

        {files.map((file) => (
          <Card key={file.id} className="p-3 hover:shadow-sm transition-shadow cursor-pointer">
            <div className="flex items-center justify-between mb-2">
              <span className="font-medium text-sm truncate">{file.name}</span>
              {file.isCurrentVersion && (
                <Badge className="text-xs">Current</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground space-y-1">
              <div>v{file.versionNumber} • {file.fileSize}</div>
              <div>{file.uploadedBy} • {getRelativeTime(file.uploadedAt)}</div>
              <div>Storage: {file.storageProvider}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// Team Panel Component
function TeamPanel({ workflowId }: { workflowId: string }) {
  const teamMembers = getWorkflowTeam(workflowId);

  return (
    <div className="p-4 space-y-3">
      <h3 className="font-semibold text-sm">Workflow Team</h3>
      <p className="text-xs text-muted-foreground">Team members for this workflow</p>
      <div className="space-y-2">
        {teamMembers.map((member) => (
          <Card key={member.id} className="p-3 hover:shadow-sm transition-shadow cursor-pointer">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                {member.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm">
                  <span className="font-medium">{member.name}</span>{' '}
                  <span className="text-muted-foreground">{member.role}</span>
                </p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
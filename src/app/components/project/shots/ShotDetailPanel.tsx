/**
 * ShotDetailPanel — Slide-out panel showing shot details, versions, and comments.
 * Phase 1.5+: Shot-level version & comment panels
 */

import { useState, useMemo, useCallback } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '../../ui/sheet';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Separator } from '../../ui/separator';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../ui/tabs';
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
  Clock,
  Eye,
  Film,
  Hash,
  Layers,
  MessageSquare,
  PlayCircle,
  Shield,
  Trash2,
  User,
  Flag,
  Upload,
  CornerDownRight,
  Send,
  AlertCircle,
  FileText,
  Download,
  MoreHorizontal,
  Pencil,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import type { Shot, ShotStatus, ShotPriority, ShotDepartment } from '../../../types/production.types';
import { useAppStore } from '../../../hooks/useAppStore';
import { MentionCommentInput } from './MentionCommentInput';
import type { MentionableMember } from './MentionCommentInput';
import { FrameAnnotationCanvas } from './FrameAnnotationCanvas';

// ─── Types for shot-level versions and comments ──────────────────────

interface ShotVersion {
  id: string;
  shotId: string;
  versionNumber: number;
  label: string;
  status: 'wip' | 'for-review' | 'approved' | 'rejected';
  uploadedBy: string;
  uploadedAt: string;
  fileSize: string;
  format: string;
  notes?: string;
  thumbnailColor: string; // placeholder for thumbnail
}

interface ShotComment {
  id: string;
  shotId: string;
  versionId?: string;
  author: string;
  authorRole: string;
  text: string;
  createdAt: string;
  isResolved: boolean;
  timecode?: string;
  replies: ShotCommentReply[];
}

interface ShotCommentReply {
  id: string;
  author: string;
  authorRole: string;
  text: string;
  createdAt: string;
}

// ─── Props ───────────────────────────────────────────────────────────

interface ShotDetailPanelProps {
  shot: Shot | null;
  open: boolean;
  onClose: () => void;
  onUpdateStatus: (id: string, status: ShotStatus) => void;
  onUpdatePriority: (id: string, priority: ShotPriority) => void;
  onDelete: (id: string) => void;
}

// ─── Constants ───────────────────────────────────────────────────────

const STATUS_OPTIONS: { value: ShotStatus; label: string; icon: React.ElementType; color: string }[] = [
  { value: 'not-started', label: 'Not Started', icon: Circle,      color: 'text-zinc-400' },
  { value: 'in-progress', label: 'In Progress', icon: PlayCircle,  color: 'text-blue-500' },
  { value: 'in-review',   label: 'In Review',   icon: Eye,         color: 'text-amber-500' },
  { value: 'approved',    label: 'Approved',     icon: CheckCircle2, color: 'text-green-500' },
  { value: 'final',       label: 'Final',        icon: Shield,      color: 'text-emerald-600' },
];

const PRIORITY_OPTIONS: { value: ShotPriority; label: string; color: string }[] = [
  { value: 'critical', label: 'Critical', color: 'text-red-500' },
  { value: 'high',     label: 'High',     color: 'text-orange-500' },
  { value: 'medium',   label: 'Medium',   color: 'text-yellow-500' },
  { value: 'low',      label: 'Low',      color: 'text-zinc-400' },
];

const DEPT_LABELS: Record<ShotDepartment, string> = {
  editorial: 'Editorial', vfx: 'VFX', color: 'Color', sound: 'Sound',
  music: 'Music', graphics: 'Graphics', subtitles: 'Subtitles', qc: 'QC', other: 'Other',
};

const VERSION_STATUS_COLORS: Record<string, string> = {
  'wip': 'bg-zinc-100 text-zinc-600',
  'for-review': 'bg-amber-100 text-amber-700',
  'approved': 'bg-green-100 text-green-700',
  'rejected': 'bg-red-100 text-red-700',
};

const PLACEHOLDER_COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ef4444'];

// ─── Mock data generators ────────────────────────────────────────────

function generateMockVersions(shot: Shot): ShotVersion[] {
  const vCount = shot.totalVersions || 0;
  if (vCount === 0) return [];

  const artists = ['Alex M.', 'Sarah K.', 'David L.', 'Mike R.', 'Yuki T.'];
  const formats = ['EXR', 'ProRes 4444', 'DPX', 'ProRes HQ', 'DNxHR'];
  const sizes = ['145 MB', '320 MB', '890 MB', '1.2 GB', '2.4 GB'];

  return Array.from({ length: vCount }, (_, i) => {
    const vNum = i + 1;
    const isLatest = vNum === vCount;
    const status: ShotVersion['status'] = isLatest
      ? (shot.status === 'approved' || shot.status === 'final' ? 'approved' :
         shot.status === 'in-review' ? 'for-review' : 'wip')
      : (vNum === vCount - 1 ? 'rejected' : 'approved');

    const daysAgo = (vCount - vNum) * 3 + Math.floor(Math.random() * 2);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    return {
      id: `${shot.id}-v${vNum}`,
      shotId: shot.id,
      versionNumber: vNum,
      label: `v${String(vNum).padStart(2, '0')}`,
      status,
      uploadedBy: artists[vNum % artists.length],
      uploadedAt: date.toISOString(),
      fileSize: sizes[vNum % sizes.length],
      format: formats[vNum % formats.length],
      notes: isLatest ? 'Latest submission — awaiting review' :
             status === 'rejected' ? 'Tracking drift in frames 12-18, needs fix' :
             status === 'approved' ? 'Approved by supervisor' : undefined,
      thumbnailColor: PLACEHOLDER_COLORS[vNum % PLACEHOLDER_COLORS.length],
    };
  });
}

function generateMockComments(shot: Shot): ShotComment[] {
  const cCount = shot.totalComments || 0;
  if (cCount === 0) return [];

  const commentData: Array<{ author: string; role: string; text: string; timecode?: string; resolved: boolean; replies: Array<{ author: string; role: string; text: string }> }> = [
    {
      author: 'Alex M.',
      role: 'VFX Supervisor',
      text: 'The particle sim looks great but needs more density in the upper-left quadrant. Also check the edge blending on the plate integration.',
      timecode: '01:02:14:08',
      resolved: false,
      replies: [
        { author: 'Sarah K.', role: 'VFX Artist', text: 'Updated density — will push v03 shortly.' },
      ],
    },
    {
      author: 'David L.',
      role: 'Director',
      text: 'Love the overall look. Can we warm up the lighting slightly to match the preceding shot?',
      timecode: '01:02:15:12',
      resolved: true,
      replies: [],
    },
    {
      author: 'Mike R.',
      role: 'Color Supervisor',
      text: 'Color space looks correct. The CDL values match our show LUT. Approved from color side.',
      resolved: true,
      replies: [],
    },
    {
      author: 'Yuki T.',
      role: 'Compositing Lead',
      text: 'There is a slight edge artifact on the roto around frame 24. Might be motion blur related.',
      timecode: '01:02:15:00',
      resolved: false,
      replies: [
        { author: 'Alex M.', role: 'VFX Supervisor', text: 'Good catch. Flagged for the roto team.' },
        { author: 'Sarah K.', role: 'VFX Artist', text: 'Fixed in the latest comp. Should be clean now.' },
      ],
    },
    {
      author: 'Producer',
      role: 'Producer',
      text: 'This shot is on the critical path for next week\'s review. Please prioritize.',
      resolved: false,
      replies: [],
    },
  ];

  return commentData.slice(0, cCount).map((c, i) => {
    const daysAgo = (cCount - i) * 2;
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    return {
      id: `${shot.id}-c${i + 1}`,
      shotId: shot.id,
      author: c.author,
      authorRole: c.role,
      text: c.text,
      createdAt: date.toISOString(),
      isResolved: c.resolved,
      timecode: c.timecode,
      replies: c.replies.map((r, ri) => {
        const replyDate = new Date(date);
        replyDate.setHours(replyDate.getHours() + (ri + 1) * 4);
        return {
          id: `${shot.id}-c${i + 1}-r${ri + 1}`,
          author: r.author,
          authorRole: r.role,
          text: r.text,
          createdAt: replyDate.toISOString(),
        };
      }),
    };
  });
}

// ─── Sub-components ──────────────────────────────────────────────────

function StatusBadge({ status }: { status: ShotStatus }) {
  const cfg = STATUS_OPTIONS.find(o => o.value === status)!;
  const Icon = cfg.icon;
  return (
    <Badge variant="secondary" className="gap-1.5">
      <Icon className={`w-3 h-3 ${cfg.color}`} />
      {cfg.label}
    </Badge>
  );
}

function VersionStatusBadge({ status }: { status: ShotVersion['status'] }) {
  const labels: Record<string, string> = {
    'wip': 'WIP', 'for-review': 'For Review', 'approved': 'Approved', 'rejected': 'Rejected',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] ${VERSION_STATUS_COLORS[status]}`}
      style={{ fontWeight: 500 }}
    >
      {labels[status]}
    </span>
  );
}

function TimeAgo({ date }: { date: string }) {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));

  let text: string;
  if (diffDays > 30) text = d.toLocaleDateString();
  else if (diffDays > 0) text = `${diffDays}d ago`;
  else if (diffHours > 0) text = `${diffHours}h ago`;
  else text = 'Just now';

  return <span className="text-muted-foreground">{text}</span>;
}

function AuthorAvatar({ name }: { name: string }) {
  const initials = name.split(' ').map(w => w[0]).join('').slice(0, 2);
  const hue = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] text-white shrink-0"
      style={{ backgroundColor: `hsl(${hue}, 55%, 50%)`, fontWeight: 600 }}
    >
      {initials}
    </div>
  );
}

// ─── Details Tab ─────────────────────────────────────────────────────

function DetailsTab({
  shot, onUpdateStatus, onUpdatePriority, onDelete,
}: {
  shot: Shot;
  onUpdateStatus: (id: string, status: ShotStatus) => void;
  onUpdatePriority: (id: string, priority: ShotPriority) => void;
  onDelete: (id: string) => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const frameCount = shot.frameEnd - shot.frameStart;
  const durationSec = (frameCount / 24).toFixed(2);

  return (
    <div className="space-y-5">
      {/* Status + Priority */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-xs text-muted-foreground mb-1.5 block">Status</label>
          <Select
            value={shot.status}
            onValueChange={(v) => onUpdateStatus(shot.id, v as ShotStatus)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(opt => {
                const Icon = opt.icon;
                return (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className="flex items-center gap-2">
                      <Icon className={`w-3.5 h-3.5 ${opt.color}`} />
                      {opt.label}
                    </span>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1.5 block">Priority</label>
          <Select
            value={shot.priority}
            onValueChange={(v) => onUpdatePriority(shot.id, v as ShotPriority)}
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PRIORITY_OPTIONS.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>
                  <span className="flex items-center gap-2">
                    <Flag className={`w-3.5 h-3.5 ${opt.color}`} />
                    {opt.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <Separator />

      {/* Metadata */}
      <div className="space-y-3">
        <h4 className="text-xs text-muted-foreground uppercase tracking-wider">Details</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Layers className="w-3.5 h-3.5" />
            Department
          </div>
          <span>{DEPT_LABELS[shot.department]}</span>

          <div className="flex items-center gap-2 text-muted-foreground">
            <Hash className="w-3.5 h-3.5" />
            Frames
          </div>
          <span>{shot.frameStart}–{shot.frameEnd} ({frameCount} frames)</span>

          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            Duration
          </div>
          <span>{durationSec}s @ 24fps</span>

          <div className="flex items-center gap-2 text-muted-foreground">
            <User className="w-3.5 h-3.5" />
            Assigned
          </div>
          <span>{shot.assignedTo.length > 0 ? shot.assignedTo.join(', ') : 'Unassigned'}</span>
        </div>
      </div>

      <Separator />

      {/* Timestamps */}
      <div className="space-y-2 text-xs text-muted-foreground">
        <div>Created: {new Date(shot.createdAt).toLocaleDateString()}</div>
        <div>Updated: {new Date(shot.updatedAt).toLocaleDateString()}</div>
      </div>

      <Separator />

      {/* Delete */}
      <div>
        {!confirmDelete ? (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Delete Shot
          </Button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-sm text-destructive">Delete this shot?</span>
            <Button variant="destructive" size="sm" onClick={() => { onDelete(shot.id); }}>
              Confirm
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Versions Tab ────────────────────────────────────────────────────

function VersionsTab({ shot }: { shot: Shot }) {
  const versions = useMemo(() => generateMockVersions(shot), [shot.id, shot.totalVersions, shot.status]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (versions.length === 0) {
    return (
      <div className="py-12 text-center">
        <Upload className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
        <p className="text-sm text-muted-foreground">No versions uploaded yet</p>
        <p className="text-xs text-muted-foreground mt-1">Upload a file to create the first version</p>
        <Button size="sm" className="mt-4">
          <Upload className="w-3.5 h-3.5 mr-1.5" />
          Upload Version
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-muted-foreground">{versions.length} version{versions.length !== 1 ? 's' : ''}</span>
        <Button size="sm" variant="outline" className="h-7 text-xs">
          <Upload className="w-3 h-3 mr-1" />
          Upload New
        </Button>
      </div>

      {/* Version list — newest first */}
      {[...versions].reverse().map((v, i) => {
        const isLatest = i === 0;
        const isExpanded = expandedId === v.id;

        return (
          <div
            key={v.id}
            className={`border rounded-lg transition-all ${isLatest ? 'border-primary/30 bg-primary/5' : 'border-border'}`}
          >
            <button
              onClick={() => setExpandedId(isExpanded ? null : v.id)}
              className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/30 transition-colors rounded-lg"
            >
              {/* Thumbnail placeholder */}
              <div
                className="w-16 h-10 rounded flex items-center justify-center text-white text-[10px] shrink-0"
                style={{ backgroundColor: v.thumbnailColor, fontWeight: 600 }}
              >
                {v.label}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm" style={{ fontWeight: 500 }}>{v.label}</span>
                  <VersionStatusBadge status={v.status} />
                  {isLatest && (
                    <Badge variant="outline" className="text-[10px] h-4 px-1.5">Latest</Badge>
                  )}
                </div>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  {v.uploadedBy} &middot; <TimeAgo date={v.uploadedAt} />
                </div>
              </div>

              <MoreHorizontal className="w-4 h-4 text-muted-foreground shrink-0" />
            </button>

            {/* Expanded details */}
            {isExpanded && (
              <div className="px-3 pb-3 border-t border-border/50 pt-2 space-y-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="text-muted-foreground">Format</div>
                  <div>{v.format}</div>
                  <div className="text-muted-foreground">File Size</div>
                  <div>{v.fileSize}</div>
                  <div className="text-muted-foreground">Uploaded</div>
                  <div>{new Date(v.uploadedAt).toLocaleString()}</div>
                </div>
                {v.notes && (
                  <div className="text-xs bg-muted/50 rounded p-2 text-muted-foreground">
                    <FileText className="w-3 h-3 inline mr-1" />
                    {v.notes}
                  </div>
                )}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="h-7 text-xs">
                    <Download className="w-3 h-3 mr-1" />
                    Download
                  </Button>
                  <Button variant="outline" size="sm" className="h-7 text-xs">
                    <Eye className="w-3 h-3 mr-1" />
                    Compare
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Comments Tab ────────────────────────────────────────────────────

function CommentsTab({ shot }: { shot: Shot }) {
  const { reads, team: _teamSlice } = useAppStore('team');
  const comments = useMemo(() => generateMockComments(shot), [shot.id, shot.totalComments]);
  const [newComment, setNewComment] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [showAnnotation, setShowAnnotation] = useState(false);
  const [pendingAnnotation, setPendingAnnotation] = useState<string | null>(null);

  // Get team members for @mention autocomplete
  const mentionMembers: MentionableMember[] = useMemo(() => {
    const team = reads.getTeamMembersForProject(shot.projectId);
    return team.map(m => ({
      id: m.id,
      name: m.name,
      role: m.role,
      avatar: m.avatar,
      color: m.color,
    }));
  }, [_teamSlice, shot.projectId, reads]);

  const unresolved = comments.filter(c => !c.isResolved);
  const resolved = comments.filter(c => c.isResolved);
  const displayComments = showResolved ? comments : unresolved;

  const handleSubmitComment = useCallback(() => {
    if (!newComment.trim() && !pendingAnnotation) return;
    // In production this would call actions.addShotComment with text + annotation data URL
    setNewComment('');
    setPendingAnnotation(null);
  }, [newComment, pendingAnnotation]);

  const handleSubmitReply = useCallback(() => {
    if (!replyText.trim()) return;
    setReplyText('');
    setReplyingTo(null);
  }, [replyText]);

  const handleAnnotationSave = useCallback((dataUrl: string) => {
    setPendingAnnotation(dataUrl);
    setShowAnnotation(false);
  }, []);

  // Pick the latest version's thumbnail color for annotation background
  const versions = useMemo(() => generateMockVersions(shot), [shot.id, shot.totalVersions, shot.status]);
  const latestColor = versions.length > 0
    ? versions[versions.length - 1].thumbnailColor
    : PLACEHOLDER_COLORS[0];

  return (
    <div className="space-y-4">
      {/* Annotation canvas (expanded above the comment input) */}
      {showAnnotation && (
        <FrameAnnotationCanvas
          shotCode={shot.shotCode}
          frameColor={latestColor}
          frameStart={shot.frameStart}
          frameEnd={shot.frameEnd}
          onSave={handleAnnotationSave}
          onCancel={() => setShowAnnotation(false)}
        />
      )}

      {/* New comment input with @mention autocomplete */}
      <div className="space-y-2">
        <MentionCommentInput
          value={newComment}
          onChange={setNewComment}
          onSubmit={handleSubmitComment}
          placeholder="Add a comment... (@ to mention)"
          members={mentionMembers}
          frameStart={shot.frameStart}
          frameEnd={shot.frameEnd}
        />

        {/* Annotation toolbar + preview */}
        <div className="flex items-center gap-2">
          {!showAnnotation && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-[10px] px-2 gap-1"
              onClick={() => setShowAnnotation(true)}
            >
              <Pencil className="w-3 h-3" />
              Annotate Frame
            </Button>
          )}

          {/* Pending annotation preview */}
          {pendingAnnotation && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <img
                  src={pendingAnnotation}
                  alt="Frame annotation"
                  className="h-10 rounded border border-primary/30"
                />
                <button
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center"
                  onClick={() => setPendingAnnotation(null)}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
              <span className="text-[10px] text-muted-foreground">Annotation attached</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {unresolved.length} open{resolved.length > 0 ? ` / ${resolved.length} resolved` : ''}
        </span>
        {resolved.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-[10px] px-2"
            onClick={() => setShowResolved(!showResolved)}
          >
            {showResolved ? 'Hide Resolved' : 'Show Resolved'}
          </Button>
        )}
      </div>

      {/* Comments list */}
      {displayComments.length === 0 ? (
        <div className="py-8 text-center">
          <MessageSquare className="w-8 h-8 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground">No comments yet</p>
          <p className="text-xs text-muted-foreground mt-1">Be the first to leave feedback</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayComments.map(comment => (
            <div
              key={comment.id}
              className={`border rounded-lg overflow-hidden ${comment.isResolved ? 'opacity-60' : ''}`}
            >
              {/* Comment header + body */}
              <div className="p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <AuthorAvatar name={comment.author} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm" style={{ fontWeight: 500 }}>{comment.author}</span>
                      <span className="text-[10px] text-muted-foreground">{comment.authorRole}</span>
                      <span className="text-[10px]"><TimeAgo date={comment.createdAt} /></span>
                    </div>
                    {comment.timecode && (
                      <button className="text-[10px] text-primary hover:underline mt-0.5 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {comment.timecode}
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {comment.isResolved ? (
                      <Badge variant="secondary" className="text-[10px] h-5 gap-1 bg-green-50 text-green-600">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        Resolved
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] h-5 gap-1 bg-amber-50 text-amber-600">
                        <AlertCircle className="w-2.5 h-2.5" />
                        Open
                      </Badge>
                    )}
                  </div>
                </div>
                {/* Render comment text with @mention highlighting */}
                <p className="text-sm text-foreground/90 pl-9">
                  {renderCommentText(comment.text)}
                </p>
              </div>

              {/* Replies */}
              {comment.replies.length > 0 && (
                <div className="border-t border-border/50 bg-muted/20">
                  {comment.replies.map(reply => (
                    <div key={reply.id} className="px-3 py-2 flex items-start gap-2">
                      <CornerDownRight className="w-3 h-3 text-muted-foreground mt-1.5 shrink-0 ml-3" />
                      <AuthorAvatar name={reply.author} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs" style={{ fontWeight: 500 }}>{reply.author}</span>
                          <span className="text-[10px] text-muted-foreground">{reply.authorRole}</span>
                          <span className="text-[10px]"><TimeAgo date={reply.createdAt} /></span>
                        </div>
                        <p className="text-xs text-foreground/80 mt-0.5">{renderCommentText(reply.text)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Reply action */}
              <div className="border-t border-border/50 px-3 py-1.5">
                {replyingTo === comment.id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply..."
                      className="flex-1 text-xs bg-transparent border-none outline-none placeholder:text-muted-foreground"
                      autoFocus
                      onKeyDown={(e) => { if (e.key === 'Enter') handleSubmitReply(); if (e.key === 'Escape') { setReplyingTo(null); setReplyText(''); } }}
                    />
                    <Button size="sm" className="h-6 text-[10px] px-2" disabled={!replyText.trim()} onClick={handleSubmitReply}>
                      Reply
                    </Button>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={() => { setReplyingTo(null); setReplyText(''); }}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <button
                    className="text-[10px] text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setReplyingTo(comment.id)}
                  >
                    Reply
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Render comment text with @mention and [TC:...] highlighting */
function renderCommentText(text: string): React.ReactNode {
  // Split on @mentions and [TC:...] patterns
  const parts = text.split(/(@\w[\w\s]*?\b|@\w+|\[TC:\d{2}:\d{2}:\d{2}:\d{2}\])/g);
  if (parts.length === 1) return text;

  return parts.map((part, i) => {
    if (part.startsWith('@')) {
      return (
        <span key={i} className="text-primary bg-primary/10 rounded px-0.5" style={{ fontWeight: 500 }}>
          {part.trim()}
        </span>
      );
    }
    if (part.startsWith('[TC:') && part.endsWith(']')) {
      const tc = part.slice(4, -1);
      return (
        <button key={i} className="text-primary bg-primary/10 rounded px-1 inline-flex items-center gap-0.5 hover:underline">
          <Clock className="w-2.5 h-2.5 inline" />
          {tc}
        </button>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

// ─── Main Component ──────────────────────────────────────────────────

export function ShotDetailPanel({ shot, open, onClose, onUpdateStatus, onUpdatePriority, onDelete }: ShotDetailPanelProps) {
  const [activeTab, setActiveTab] = useState<string>('details');

  if (!shot) return null;

  return (
    <Sheet open={open} onOpenChange={(v) => { if (!v) { onClose(); setActiveTab('details'); } }}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto p-0">
        <SheetHeader className="px-6 pt-6 pb-0">
          <SheetTitle className="flex items-center gap-2">
            <Film className="w-5 h-5 text-primary" />
            {shot.shotCode}
          </SheetTitle>
          <SheetDescription className="line-clamp-2">{shot.description || 'No description provided.'}</SheetDescription>
        </SheetHeader>

        {/* Activity summary bar */}
        <div className="flex items-center gap-4 px-6 pt-3 pb-2 text-xs text-muted-foreground">
          <StatusBadge status={shot.status} />
          <span className="flex items-center gap-1">
            <Layers className="w-3 h-3" />
            {shot.totalVersions} version{shot.totalVersions !== 1 ? 's' : ''}
          </span>
          <span className="flex items-center gap-1">
            <MessageSquare className="w-3 h-3" />
            {shot.totalComments} comment{shot.totalComments !== 1 ? 's' : ''}
          </span>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
          <div className="px-6">
            <TabsList className="w-full h-9">
              <TabsTrigger value="details" className="flex-1 text-xs gap-1.5">
                <Film className="w-3 h-3" />
                Details
              </TabsTrigger>
              <TabsTrigger value="versions" className="flex-1 text-xs gap-1.5">
                <Layers className="w-3 h-3" />
                Versions
                {shot.totalVersions > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[9px] ml-0.5">{shot.totalVersions}</Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="comments" className="flex-1 text-xs gap-1.5">
                <MessageSquare className="w-3 h-3" />
                Comments
                {shot.totalComments > 0 && (
                  <Badge variant="secondary" className="h-4 px-1 text-[9px] ml-0.5">{shot.totalComments}</Badge>
                )}
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="details" className="px-6 pb-6 pt-4 mt-0">
            <DetailsTab
              shot={shot}
              onUpdateStatus={onUpdateStatus}
              onUpdatePriority={onUpdatePriority}
              onDelete={onDelete}
            />
          </TabsContent>

          <TabsContent value="versions" className="px-6 pb-6 pt-4 mt-0">
            <VersionsTab shot={shot} />
          </TabsContent>

          <TabsContent value="comments" className="px-6 pb-6 pt-4 mt-0">
            <CommentsTab shot={shot} />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
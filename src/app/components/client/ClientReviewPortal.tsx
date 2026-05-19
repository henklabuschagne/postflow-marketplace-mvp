import { useState, useEffect, useCallback } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  MessageSquare,
  Clock,
  Send,
  ThumbsUp,
  ThumbsDown,
  CheckCircle2,
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  ListChecks,
  Lock,
  LogOut,
  ShieldCheck,
  User,
} from 'lucide-react';
import { formatTimecode, type TimelineComment } from '../../lib/timelineMockData';
import { useAppStore } from '../../hooks/useAppStore';
import { toast } from 'sonner@2.0.3';
import { useAuth } from '../../contexts/AuthContext';
import { ProfileSettings } from '../ProfileSettings';
import * as clientPortalApi from '../../lib/api/clientPortal';
import * as commentsApi from '../../lib/api/comments';
import * as shareLinkApi from '../../lib/api/shareLinks';
import { isApiSuccess } from '../../lib/api/types';
import {
  getLatestClientReviewRecord,
  recordClientReviewComment,
  recordClientReviewDownload,
  submitClientReviewDecision,
} from '../../lib/clientReviewStateService';

interface ClientReviewPortalProps {
  reviewId?: string;
  projectId?: string;
  deliverableId?: string;
  deliverableName?: string;
  projectName: string;
  versionName: string;
  shareToken?: string;
  shareLinkId?: string;
  clientName?: string;
  clientEmail?: string;
  reviewDeadline?: string;
  reviewScope?: string;
  reviewRound?: string;
  allowedActions?: string[];
  reviewChecklist?: string[];
  deliveryNotes?: string[];
}

export function ClientReviewPortal({
  reviewId,
  projectId,
  deliverableId,
  deliverableName,
  projectName,
  versionName,
  shareToken,
  shareLinkId,
  clientName = 'Client Reviewer',
  clientEmail,
  reviewDeadline = 'Pending review deadline',
  reviewScope = 'Review the shared version and either approve it or request changes with timecoded comments.',
  reviewRound = 'Client Review',
  allowedActions = ['Play preview', 'Add timecoded comments', 'Request changes', 'Approve version'],
  reviewChecklist = [],
  deliveryNotes = [],
}: ClientReviewPortalProps) {
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [showCommentsSidebar, setShowCommentsSidebar] = useState(true);
  const [newCommentTime, setNewCommentTime] = useState<number | null>(null);
  const [approvalStatus, setApprovalStatus] = useState<'pending' | 'approved' | 'changes-requested'>('pending');
  const [hoveredComment, setHoveredComment] = useState<TimelineComment | null>(null);
  const [selectedCommentId, setSelectedCommentId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const { user, logout } = useAuth();

  const reviewContext = {
    reviewId: reviewId || shareLinkId || `${projectName}-${versionName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    projectId: projectId || 'project-2',
    deliverableId: deliverableId || 'del-5',
    deliverableName: deliverableName || versionName,
    projectName,
    versionName,
    shareLinkId,
    clientName,
    clientEmail: clientEmail || user?.email,
  };

  // Use appStore as fallback for timeline data (provides waveform, duration, mock comments)
  const { timelineData } = useAppStore('timelineData');
  const duration = timelineData.duration;
  const currentProgress = (currentTime / duration) * 100;

  // Client comments filtered from timeline data
  const clientComments = timelineData.comments.filter(c => c.workflowType === 'Approval');

  // Restore the latest mock review decision so the client sees their submitted state after refresh.
  useEffect(() => {
    const persisted = getLatestClientReviewRecord(reviewContext.reviewId, shareLinkId);
    if (persisted?.status && persisted.status !== 'pending') {
      setApprovalStatus(persisted.status);
    }
  }, [reviewContext.reviewId, shareLinkId]);

  // Validate share link on mount
  useEffect(() => {
    if (shareToken) {
      validateAccess();
    }
  }, [shareToken]);

  async function validateAccess() {
    if (!shareToken) return;
    const result = await shareLinkApi.validateShareAccess(shareToken);
    if (isApiSuccess(result) && !result.data.isValid) {
      toast.error('Invalid or expired share link');
    }
    // Track the view
    if (shareLinkId) {
      await shareLinkApi.trackShareLinkAccess(shareLinkId, 'view');
    }
  }

  const togglePlayPause = () => setIsPlaying(!isPlaying);
  const skipBackward = () => setCurrentTime(Math.max(0, currentTime - 5));
  const skipForward = () => setCurrentTime(Math.min(duration, currentTime + 5));

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    setCurrentTime(percentage * duration);
  };

  const handleApprovalDecision = useCallback(async (decision: 'approved' | 'changes-requested') => {
    setIsSubmitting(true);
    try {
      setApprovalStatus(decision);

      // Submit via client portal API
      if (shareToken) {
        const feedbackResult = await clientPortalApi.submitFeedback(shareToken, {
          content: decision === 'approved' ? 'Version approved' : 'Changes requested',
          rating: decision === 'approved' ? 5 : 2,
        });
        if (!isApiSuccess(feedbackResult)) {
          console.error('Failed to submit feedback via portal API');
        }
      }

      // Also track via share link API
      if (shareLinkId) {
        await shareLinkApi.upsertClientReviewSession(
          shareLinkId,
          clientName,
          clientEmail || user?.email,
          { decision }
        );
        await shareLinkApi.trackShareLinkAccess(shareLinkId, 'comment');
      }

      // Mock MVP bridge: persist client decision so Producer/Admin can see it in Approvals and Activity.
      submitClientReviewDecision({
        ...reviewContext,
        decision,
        note: decision === 'approved' ? 'Client approved the shared review version.' : 'Client requested changes from the focused review portal.',
      });

      toast.success(decision === 'approved' ? 'Version approved' : 'Changes requested');
    } catch (err) {
      toast.error('Failed to submit decision');
      setApprovalStatus('pending');
    } finally {
      setIsSubmitting(false);
    }
  }, [shareToken, shareLinkId, clientName, clientEmail, user?.email, reviewContext]);

  const handleAddComment = useCallback(async (content: string, timecode: number) => {
    setIsSubmitting(true);
    try {
      // Submit comment via the comments API
      const result = await commentsApi.addComment({
        author: 'Client Reviewer',
        role: 'Client',
        message: content,
        timeInSeconds: timecode,
        timecode: formatTimecode(timecode, 24),
        workflowType: 'Approval',
      });

      if (isApiSuccess(result)) {
        recordClientReviewComment({
          ...reviewContext,
          content,
          timecode,
          timecodeLabel: formatTimecode(timecode, 24),
        });
        toast.success('Comment added');

        // Track comment action on share link
        if (shareLinkId) {
          await shareLinkApi.trackShareLinkAccess(shareLinkId, 'comment');
        }
      } else {
        toast.error('Failed to add comment', {
          description: result.error?.message,
        });
      }
    } catch (err) {
      toast.error('Failed to add comment');
    } finally {
      setIsSubmitting(false);
    }
  }, [shareLinkId, reviewContext]);

  const handleDownload = useCallback(async () => {
    if (shareLinkId) {
      await shareLinkApi.trackShareLinkAccess(shareLinkId, 'download');
    }
    recordClientReviewDownload(reviewContext);
    toast.success('Downloading version...');
  }, [shareLinkId, reviewContext]);

  return (
    <div className="pf-page-shell flex h-full min-h-0 w-full max-w-full min-w-0 bg-background flex-col overflow-hidden">
      <ClientReviewShellHeader
        clientName={clientName}
        userName={user?.name ?? clientName}
        userEmail={user?.email}
        reviewRound={reviewRound}
        onOpenProfile={() => setIsProfileSettingsOpen(true)}
        onLogout={logout}
      />
      
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        {/* Main Content */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Project Header */}
          <div className="bg-card border-b border-border px-4 sm:px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="font-semibold text-lg truncate">{projectName}</h2>
                <Badge variant="outline" className="bg-blue-500/10 text-blue-700 dark:text-blue-300">
                  External Review
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground truncate">{versionName}</p>
              <p className="text-xs text-muted-foreground mt-1">Due: {reviewDeadline}</p>
              {approvalStatus !== 'pending' && (
                <p className="text-xs text-muted-foreground mt-1">Your decision is saved in the mock review bridge for producer follow-up.</p>
              )}
            </div>
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {approvalStatus === 'approved' && (
                <Badge variant="outline" className="bg-green-500/10 text-green-600">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  Approved
                </Badge>
              )}
              {approvalStatus === 'changes-requested' && (
                <Badge variant="outline" className="bg-red-500/10 text-red-600">
                  <ThumbsDown className="w-3 h-3 mr-1" />
                  Changes Requested
                </Badge>
              )}
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="w-4 h-4 mr-2" />
                Download
              </Button>
            </div>
          </div>

          <div className="bg-background border-b border-border px-4 sm:px-6 py-4">
            <div className="grid grid-cols-1 xl:grid-cols-[1.25fr_1fr_1fr] gap-3">
              <Card className="p-4 bg-blue-500/5 border-blue-500/20">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Review scope</p>
                    <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{reviewScope}</p>
                  </div>
                </div>
              </Card>

              <Card className="p-4">
                <div className="flex items-start gap-3">
                  <ListChecks className="w-5 h-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Review checklist</p>
                    <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                      {(reviewChecklist.length ? reviewChecklist : ['Watch the version end-to-end.', 'Add timecoded comments for requested changes.', 'Approve only when the version is ready.']).slice(0, 4).map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </Card>

              <Card className="p-4 bg-muted/30">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">Client-safe access</p>
                    <p className="text-xs text-muted-foreground mt-1">This portal hides internal schedules, budgets, team management, settings, and production-only controls.</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {allowedActions.slice(0, 5).map((action) => (
                        <Badge key={action} variant="outline" className="text-[10px] bg-background">{action}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* Video Player */}
          <div className="flex-1 min-h-[360px] bg-black relative flex items-center justify-center">
            <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-950 to-black flex items-center justify-center p-8 overflow-hidden">
              <div className="w-full h-full bg-gradient-to-br from-gray-800 to-gray-900 flex items-center justify-center rounded-lg shadow-2xl">
                <div className="text-center text-white/50">
                  <div className="w-32 h-32 mx-auto mb-6 rounded-full bg-white/5 flex items-center justify-center">
                    <Play className="w-16 h-16" />
                  </div>
                  <p className="text-2xl font-semibold">Video Preview</p>
                  <p className="text-lg mt-4 font-mono">
                    {formatTimecode(currentTime, 24)} / {formatTimecode(duration, 24)}
                  </p>
                </div>
              </div>
            </div>

            {/* Tooltip container - rendered outside overflow */}
            {hoveredComment && (
              <div 
                className="absolute bottom-4 sm:bottom-8 left-4 sm:left-8 right-4 sm:right-8 pointer-events-none z-[100]"
                style={{ 
                  paddingLeft: `${(hoveredComment.timecode / duration) * 100}%`
                }}
              >
                <div className="relative h-0">
                  <div className="absolute bottom-16 left-0 -translate-x-1/2">
                    <div className="bg-slate-900/95 backdrop-blur-sm text-white p-3 rounded-lg shadow-2xl border border-white/10 w-[min(320px,calc(100vw-2rem))]">
                      <div className="flex items-start gap-2 mb-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                          {hoveredComment.userAvatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-semibold text-white">{hoveredComment.userName}</div>
                          <div className="text-xs text-blue-400 font-mono">{formatTimecode(hoveredComment.timecode, 24)}</div>
                        </div>
                      </div>
                      <p className="text-sm text-slate-100 leading-relaxed mb-2">{hoveredComment.content}</p>
                      <div className="text-xs text-slate-400 flex items-center gap-1">
                        <span className="inline-block w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse"></span>
                        Click to jump to this moment
                      </div>
                      {/* Tooltip arrow */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-slate-900/95" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Comment Markers */}
            <div className="absolute bottom-8 left-8 right-8 z-50">
              <div className="relative h-16">
                {clientComments.map((comment) => {
                  const position = (comment.timecode / duration) * 100;
                  const isSelected = selectedCommentId === comment.id;
                  return (
                    <div
                      key={comment.id}
                      className="absolute top-0 cursor-pointer group"
                      style={{ left: `${position}%` }}
                      onMouseEnter={() => setHoveredComment(comment)}
                      onMouseLeave={() => setHoveredComment(null)}
                      onClick={() => {
                        setCurrentTime(comment.timecode);
                        setSelectedCommentId(comment.id);
                        setShowCommentsSidebar(true);
                        // Clear selection after 3 seconds
                        setTimeout(() => setSelectedCommentId(null), 3000);
                      }}
                    >
                      <div 
                        className={`w-3 h-3 rounded-full border-2 shadow-lg transition-all ${
                          isSelected 
                            ? 'bg-yellow-400 border-yellow-300 w-4 h-4' 
                            : 'bg-blue-500 border-blue-400 group-hover:bg-blue-400 group-hover:w-4 group-hover:h-4'
                        }`} 
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="bg-card border-t border-border px-6 py-4">
            <div className="flex items-center gap-4">
              <Button variant="outline" size="sm" onClick={skipBackward}>
                <SkipBack className="w-4 h-4" />
              </Button>
              <Button variant="default" size="lg" onClick={togglePlayPause}>
                {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
              </Button>
              <Button variant="outline" size="sm" onClick={skipForward}>
                <SkipForward className="w-4 h-4" />
              </Button>

              <div className="flex items-center gap-2 ml-6">
                <Button variant="ghost" size="sm" onClick={() => setIsMuted(!isMuted)}>
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </Button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    setVolume(parseFloat(e.target.value));
                    setIsMuted(false);
                  }}
                  className="w-24"
                />
              </div>

              <div className="ml-auto font-mono text-sm">
                {formatTimecode(currentTime, 24)} / {formatTimecode(duration, 24)}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCommentsSidebar(!showCommentsSidebar)}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Comments ({clientComments.length})
              </Button>
            </div>
          </div>

          {/* Timeline Scrubber */}
          <div className="bg-card border-t border-border px-6 py-5">
            <div
              className="relative h-20 bg-muted/50 rounded-lg cursor-pointer overflow-hidden shadow-inner"
              onClick={handleTimelineClick}
            >
              {/* Waveform */}
              <div className="absolute inset-0 flex items-end gap-px px-1">
                {timelineData.waveformData?.map((amplitude, index) => (
                  <div
                    key={index}
                    className="flex-1 bg-primary/20 rounded-t-sm"
                    style={{ height: `${amplitude * 100}%` }}
                  />
                ))}
              </div>

              {/* Progress */}
              <div
                className="absolute top-0 bottom-0 bg-primary/20 pointer-events-none"
                style={{ width: `${currentProgress}%` }}
              />

              {/* Playhead */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-primary pointer-events-none shadow-lg z-20"
                style={{ left: `${currentProgress}%` }}
              >
                <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rounded-full shadow-lg border-2 border-white" />
                <div className="absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-3 h-3 bg-primary rounded-full shadow-lg border-2 border-white" />
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setNewCommentTime(currentTime)}
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Add Comment
              </Button>
              <div className="ml-auto flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleApprovalDecision('changes-requested')}
                  disabled={approvalStatus !== 'pending' || isSubmitting}
                >
                  {isSubmitting && approvalStatus !== 'pending' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ThumbsDown className="w-4 h-4 mr-2" />
                  )}
                  Request Changes
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleApprovalDecision('approved')}
                  disabled={approvalStatus !== 'pending' || isSubmitting}
                >
                  {isSubmitting && approvalStatus !== 'pending' ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ThumbsUp className="w-4 h-4 mr-2" />
                  )}
                  Approve
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Comments Sidebar */}
        {showCommentsSidebar ? (
          <aside className="w-[min(24rem,38vw)] min-w-[20rem] border-l border-border bg-card flex flex-col">
            <div className="border-b border-border p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-lg">Comments</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowCommentsSidebar(false)}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Add your feedback at any point in the timeline
              </p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {clientComments.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">No comments yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Click "Add Comment" to start
                  </p>
                </div>
              ) : (
                clientComments
                  .sort((a, b) => a.timecode - b.timecode)
                  .map((comment) => (
                    <ClientCommentCard
                      key={comment.id}
                      comment={comment}
                      onJumpTo={setCurrentTime}
                    />
                  ))
              )}
            </div>
          </aside>
        ) : (
          <button
            onClick={() => setShowCommentsSidebar(true)}
            className="w-12 border-l border-border bg-card hover:bg-muted transition-colors flex items-center justify-center"
          >
            <ChevronLeft className="w-5 h-5 text-muted-foreground" />
          </button>
        )}

        {/* New Comment Form */}
        {newCommentTime !== null && (
          <ClientCommentForm
            timecode={newCommentTime}
            isSubmitting={isSubmitting}
            onClose={() => setNewCommentTime(null)}
            onSubmit={async (comment) => {
              await handleAddComment(comment.content, comment.timecode);
              setNewCommentTime(null);
            }}
          />
        )}
      </div>

      <ProfileSettings
        isOpen={isProfileSettingsOpen}
        onClose={() => setIsProfileSettingsOpen(false)}
      />
    </div>
  );
}

function ClientReviewShellHeader({
  clientName,
  userName,
  userEmail,
  reviewRound,
  onOpenProfile,
  onLogout,
}: {
  clientName: string;
  userName: string;
  userEmail?: string;
  reviewRound: string;
  onOpenProfile: () => void;
  onLogout: () => void;
}) {
  return (
    <header className="h-auto min-h-16 border-b border-border bg-card/95 backdrop-blur-sm px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-sm flex-shrink-0">P</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-semibold leading-tight">PostFlow Client Review Portal</h1>
            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">{reviewRound}</Badge>
          </div>
          <p className="text-xs text-muted-foreground truncate">Focused external review for {clientName}. Internal project controls are intentionally hidden.</p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap justify-end">
        <Button variant="outline" size="sm" onClick={onOpenProfile}>
          <User className="w-4 h-4 mr-2" />
          {userName}
        </Button>
        {userEmail && <span className="hidden xl:inline text-xs text-muted-foreground max-w-[220px] truncate">{userEmail}</span>}
        <Button variant="ghost" size="sm" onClick={onLogout} className="text-red-600 hover:text-red-700">
          <LogOut className="w-4 h-4 mr-2" />
          Sign out
        </Button>
      </div>
    </header>
  );
}

function ClientCommentCard({
  comment,
  onJumpTo,
}: {
  comment: TimelineComment;
  onJumpTo: (timecode: number) => void;
}) {
  return (
    <Card className="p-3 border-l-4 border-l-blue-500 bg-blue-500/5">
      <div className="flex items-start gap-2 mb-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
          {comment.userAvatar}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <span className="font-semibold text-sm">{comment.userName}</span>
            {comment.resolved && (
              <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600">
                Resolved
              </Badge>
            )}
          </div>
          <Badge
            variant="outline"
            className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors text-xs"
            onClick={() => onJumpTo(comment.timecode)}
          >
            <Clock className="w-3 h-3 mr-1" />
            {formatTimecode(comment.timecode, 24)}
          </Badge>
        </div>
      </div>
      <p className="text-sm leading-relaxed">{comment.content}</p>
    </Card>
  );
}

function ClientCommentForm({
  timecode,
  isSubmitting,
  onClose,
  onSubmit,
}: {
  timecode: number;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (comment: { content: string; timecode: number }) => void;
}) {
  const [content, setContent] = useState('');

  const handleSubmit = () => {
    if (!content.trim()) return;
    onSubmit({ content, timecode });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">
            Add Comment at {formatTimecode(timecode, 24)}
          </h3>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Your Feedback</label>
            <textarea
              className="w-full px-3 py-2 rounded-md border border-border bg-background min-h-32 resize-none"
              placeholder="Enter your feedback or suggestions..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              autoFocus
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!content.trim() || isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 mr-2" />
                  Add Comment
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

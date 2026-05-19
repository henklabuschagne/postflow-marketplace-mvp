import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { MessageSquare, Send, ThumbsUp, ThumbsDown, Reply, MoreVertical, BarChart3, Plus, Check, Scissors, Palette, Sparkles, Volume as VolumeIcon, Subtitles, Mic, Footprints, Music, CheckSquare, Package, ChevronDown, ChevronRight, AtSign, Loader2, Eye, PenTool, ListTodo, FileText, Filter, ClipboardCheck } from 'lucide-react';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { isApiError } from '../../lib/api/types';
import { useAuth } from '../../contexts/AuthContext';
import type { StoreComment } from '../../lib/appStore';
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';
import { AnnotationThumbnail } from '../annotations/AnnotationOverlay';
import { createTaskFromComment } from '../../lib/workflowBridge';
import { toast } from 'sonner';
import { CommentVisibilityBadge } from '../comments/CommentVisibilityBadge';
import { CommentPriorityBadge } from '../comments/CommentPriorityBadge';
import { CommentVisibilityPicker } from '../comments/CommentVisibilityPicker';
import { OfflineNotesImporter } from '../comments/OfflineNotesImporter';
import { CommentHeatmap } from '../comments/CommentHeatmap';
import type { CommentHeatmapBucket } from '../../types/comment.types';
import { ClientFeedbackGatePanel } from '../comments/ClientFeedbackGatePanel';
import { FeedbackTriagePanel } from '../comments/FeedbackTriagePanel';
import { TaskDetailsDialog } from '../schedule/TaskDetailsDialog';
import type { ScheduleTask as TypesScheduleTask } from '../../types/schedule.types';
import type { ScheduleTask as StoreScheduleTask } from '../../lib/appStore';
import { storeTaskToTypesTask } from '../../lib/schedule/converters';

export type Comment = StoreComment;

// PollOption is now CommentPollOption from StoreComment

interface WorkflowCommentsProps {
  workflowName: string;
  selectedCommentId?: string | null;
  onCommentClick?: (comment: Comment) => void;
  workflowId?: string; // Add workflowId to filter comments
  deliverableId?: string; // Scope comments to a specific deliverable
}

// Build team members for @mentions from the store
function getTeamMembersForMentions(storeTeamMembers: any[]) {
  if (storeTeamMembers.length > 0) {
    // Deduplicate by name (same person can be in multiple projects)
    const seen = new Set<string>();
    return storeTeamMembers.filter(m => {
      if (seen.has(m.name)) return false;
      seen.add(m.name);
      return true;
    }).map(m => ({
      id: m.id,
      name: m.name,
      role: m.role,
      teams: m.workflows.map((w: string) => w.toLowerCase()),
    }));
  }
  // Fallback if store is empty
  return [
    { id: '1', name: 'Sarah Chen', role: 'Producer', teams: ['all'] },
    { id: '2', name: 'Michael Rodriguez', role: 'VFX Artist', teams: ['vfx'] },
    { id: '3', name: 'Priya Patel', role: 'Colorist', teams: ['color'] },
    { id: '4', name: 'Marcus Johnson', role: 'Sound Designer', teams: ['sound-design'] },
    { id: '5', name: 'Alex Kim', role: 'Lead Editor', teams: ['editing'] },
  ];
}
const TEAM_MEMBERS = getTeamMembersForMentions([]);

export function WorkflowComments({ workflowName, selectedCommentId, onCommentClick, workflowId, deliverableId }: WorkflowCommentsProps) {
  const { user } = useAuth();
  const { ctx, filterComments, filterCommentsByVisibility } = useRBAC();
  const { comments: storeComments, teamMembers: storeTeamMembers, deliverables, scheduleTasks: storeScheduleTasks, actions } = useAppStore('comments', 'team', 'deliverables', 'schedule');
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [creatingPoll, setCreatingPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  // Phase 4: Visibility state for new comments
  const [commentVisibility, setCommentVisibility] = useState<'public' | 'internal' | 'department'>('public');
  const [commentDepartment, setCommentDepartment] = useState<string | undefined>();
  const [showNotesImporter, setShowNotesImporter] = useState(false);
  
  // Phase 4: Producer tools panel toggle
  const [showProducerTools, setShowProducerTools] = useState(false);
  const [producerToolTab, setProducerToolTab] = useState<'gate' | 'triage'>('gate');
  
  const currentUser = user?.name || 'You';
  const canComment = ctx.actions.canComment;
  const isProducer = ctx.isOrgAdmin || user?.role === 'Producer';
  const isClient = user?.role === 'Client';
  
  // Lazy loading state
  const [displayedCount, setDisplayedCount] = useState(10);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  
  // Collapsed threads state - collapsed by default
  const [collapsedThreads, setCollapsedThreads] = useState<Set<string>>(new Set());
  
  // Initialize collapsed threads on mount
  useEffect(() => {
    const allCommentIds = storeComments
      .filter(comment => comment.replies && comment.replies.length > 0)
      .map(comment => comment.id);
    setCollapsedThreads(new Set(allCommentIds));
  }, []); // Only run on mount
  
  // @mention state
  const [showMentions, setShowMentions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionPosition, setMentionPosition] = useState({ top: 0, left: 0 });
  const [selectedMentionIndex, setSelectedMentionIndex] = useState(0);
  const [isReplyMention, setIsReplyMention] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const replyInputRef = useRef<HTMLInputElement>(null);
  const mentionDropdownRef = useRef<HTMLDivElement>(null);
  
  // Mention hover tooltip state
  const [hoveredMention, setHoveredMention] = useState<{ member: typeof TEAM_MEMBERS[0]; position: { x: number; y: number } } | null>(null);

  // Phase 4 deferred: Heatmap click → scroll to first comment in time range
  const commentListRef = useRef<HTMLDivElement>(null);
  const [heatmapHighlightId, setHeatmapHighlightId] = useState<string | null>(null);

  const scrollToComment = useCallback((commentId: string) => {
    setHeatmapHighlightId(commentId);
    const el = document.querySelector(`[data-comment-id="${commentId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    // Clear highlight after 2s
    setTimeout(() => setHeatmapHighlightId(null), 2000);
  }, []);

  // Seen tooltip state
  const [hoveredSeenComment, setHoveredSeenComment] = useState<{ commentId: string; seenBy: { name: string; role: string; seenAt: string }[]; position: { x: number; y: number } } | null>(null);
  const seenHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Task-from-comment dialog state
  const [showCommentTaskDialog, setShowCommentTaskDialog] = useState(false);
  const [selectedCommentTask, setSelectedCommentTask] = useState<TypesScheduleTask | null>(null);

  // Build a lookup map: commentId → existing store task (memoized)
  const commentTaskMap = useMemo(() => {
    const map = new Map<string, StoreScheduleTask>();
    for (const task of storeScheduleTasks) {
      if (task.notes) {
        const match = task.notes.match(/Source: comment (\S+)/);
        if (match) {
          map.set(match[1], task);
        }
      }
    }
    return map;
  }, [storeScheduleTasks]);

  // Convert store task → types task for TaskDetailsDialog (shared converter)

  // Handle viewing an existing task created from a comment
  const handleViewCommentTask = useCallback((commentId: string) => {
    const storeTask = commentTaskMap.get(commentId);
    if (storeTask) {
      setSelectedCommentTask(storeTaskToTypesTask(storeTask));
      setShowCommentTaskDialog(true);
    }
  }, [commentTaskMap, storeTaskToTypesTask]);

  // Filter mentions based on query
  const filteredMentions = mentionQuery
    ? TEAM_MEMBERS.filter(member =>
        member.name.toLowerCase().includes(mentionQuery.toLowerCase())
      )
    : TEAM_MEMBERS;

  // Handle input change with @mention detection
  const handleInputChange = (value: string, isReply = false) => {
    if (isReply) {
      setReplyText(value);
    } else {
      setNewComment(value);
    }

    const cursorPosition = isReply 
      ? replyInputRef.current?.selectionStart || 0
      : inputRef.current?.selectionStart || 0;
    
    const textBeforeCursor = value.slice(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const textAfterAt = textBeforeCursor.slice(lastAtIndex + 1);
      const hasSpaceAfter = textAfterAt.includes(' ');
      
      if (!hasSpaceAfter) {
        setMentionQuery(textAfterAt);
        setShowMentions(true);
        setIsReplyMention(isReply);
        setSelectedMentionIndex(0);
        
        const inputElement = isReply ? replyInputRef.current : inputRef.current;
        if (inputElement) {
          const rect = inputElement.getBoundingClientRect();
          setMentionPosition({
            top: rect.top - 200,
            left: rect.left,
          });
        }
      } else {
        setShowMentions(false);
      }
    } else {
      setShowMentions(false);
    }
  };

  const selectMention = (member: typeof TEAM_MEMBERS[0]) => {
    const currentText = isReplyMention ? replyText : newComment;
    const cursorPosition = isReplyMention
      ? replyInputRef.current?.selectionStart || 0
      : inputRef.current?.selectionStart || 0;
    
    const textBeforeCursor = currentText.slice(0, cursorPosition);
    const lastAtIndex = textBeforeCursor.lastIndexOf('@');
    
    if (lastAtIndex !== -1) {
      const newText =
        currentText.slice(0, lastAtIndex) +
        `@${member.name} ` +
        currentText.slice(cursorPosition);
      
      if (isReplyMention) {
        setReplyText(newText);
      } else {
        setNewComment(newText);
      }
      
      setShowMentions(false);
      setMentionQuery('');
      
      setTimeout(() => {
        const inputElement = isReplyMention ? replyInputRef.current : inputRef.current;
        inputElement?.focus();
      }, 0);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, isReply = false) => {
    if (!showMentions) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (isReply && replyingTo) {
          handleReply(replyingTo);
        } else if (!isReply) {
          handleSubmit(e);
        }
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedMentionIndex(prev =>
          prev < filteredMentions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedMentionIndex(prev => (prev > 0 ? prev - 1 : 0));
        break;
      case 'Enter':
        e.preventDefault();
        if (filteredMentions[selectedMentionIndex]) {
          selectMention(filteredMentions[selectedMentionIndex]);
        }
        break;
      case 'Escape':
        e.preventDefault();
        setShowMentions(false);
        break;
    }
  };

  const loadMoreComments = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      const newCount = displayedCount + 5;
      setDisplayedCount(newCount);
      if (newCount >= storeComments.length) {
        setHasMore(false);
      }
      setIsLoadingMore(false);
    }, 800);
  };

  const toggleThreadCollapse = (commentId: string) => {
    setCollapsedThreads(prev => {
      const newSet = new Set(prev);
      if (newSet.has(commentId)) {
        newSet.delete(commentId);
      } else {
        newSet.add(commentId);
      }
      return newSet;
    });
  };

  const getMentionColor = (userName: string) => {
    const cleanName = userName.replace('@', '').trim();
    const member = TEAM_MEMBERS.find(m => m.name === cleanName);
    if (!member) return { textColor: 'text-primary', bgColor: 'bg-primary/10' };
    if (member.teams.length > 1) {
      return { textColor: 'text-amber-700 dark:text-amber-500', bgColor: 'bg-amber-100 dark:bg-amber-950/30' };
    }
    const team = member.teams[0];
    const teamColorMap: Record<string, { textColor: string; bgColor: string }> = {
      'editing': { textColor: 'text-blue-700 dark:text-blue-500', bgColor: 'bg-blue-100 dark:bg-blue-950/30' },
      'color': { textColor: 'text-purple-700 dark:text-purple-500', bgColor: 'bg-purple-100 dark:bg-purple-950/30' },
      'vfx': { textColor: 'text-pink-700 dark:text-pink-500', bgColor: 'bg-pink-100 dark:bg-pink-950/30' },
      'sound-design': { textColor: 'text-orange-700 dark:text-orange-500', bgColor: 'bg-orange-100 dark:bg-orange-950/30' },
      'subtitles': { textColor: 'text-cyan-700 dark:text-cyan-500', bgColor: 'bg-cyan-100 dark:bg-cyan-950/30' },
      'adr': { textColor: 'text-red-700 dark:text-red-500', bgColor: 'bg-red-100 dark:bg-red-950/30' },
      'foley': { textColor: 'text-emerald-700 dark:text-emerald-500', bgColor: 'bg-emerald-100 dark:bg-emerald-950/30' },
      'music': { textColor: 'text-violet-700 dark:text-violet-500', bgColor: 'bg-violet-100 dark:bg-violet-950/30' },
      'qc': { textColor: 'text-green-700 dark:text-green-500', bgColor: 'bg-green-100 dark:bg-green-950/30' },
      'delivery': { textColor: 'text-indigo-700 dark:text-indigo-500', bgColor: 'bg-indigo-100 dark:bg-indigo-950/30' },
    };
    return teamColorMap[team] || { textColor: 'text-primary', bgColor: 'bg-primary/10' };
  };

  const renderMessageWithMentions = (message: string) => {
    const parts = message.split(/(@[\w\s]+)/g);
    return parts.map((part, index) => {
      if (part.startsWith('@')) {
        const colors = getMentionColor(part);
        const cleanName = part.replace('@', '').trim();
        const member = TEAM_MEMBERS.find(m => m.name === cleanName);
        return (
          <span
            key={index}
            className={`${colors.textColor} ${colors.bgColor} font-semibold px-1 rounded cursor-pointer hover:opacity-80 transition-opacity relative`}
            onMouseEnter={(e) => {
              if (member) {
                const rect = (e.target as HTMLElement).getBoundingClientRect();
                setHoveredMention({ member, position: { x: rect.left + rect.width / 2, y: rect.top } });
              }
            }}
            onMouseLeave={() => setHoveredMention(null)}
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  const handleLike = (commentId: string, isReply: boolean = false, parentId?: string) => {
    actions.toggleCommentLike(commentId, currentUser, isReply, parentId).then(result => {
      if (isApiError(result)) {
        setSubmitError('Failed to update like. Please try again.');
        setTimeout(() => setSubmitError(null), 3000);
      }
    });
  };

  const handleDislike = (commentId: string, isReply: boolean = false, parentId?: string) => {
    actions.toggleCommentDislike(commentId, currentUser, isReply, parentId).then(result => {
      if (isApiError(result)) {
        setSubmitError('Failed to update reaction. Please try again.');
        setTimeout(() => setSubmitError(null), 3000);
      }
    });
  };

  const handleVote = (commentId: string, optionId: string) => {
    actions.voteOnPoll(commentId, optionId, currentUser).then(result => {
      if (isApiError(result)) {
        setSubmitError('Failed to submit vote. Please try again.');
        setTimeout(() => setSubmitError(null), 3000);
      }
    });
  };

  const handleCreateTaskFromComment = (comment: Comment) => {
    const del = deliverableId ? deliverables.find(d => d.id === deliverableId) : undefined;
    const parentProjectId = del?.projectId || deliverables[0]?.projectId || '';
    const wfTypeMap: Record<string, string> = {
      'Editing': 'editing', 'Color Grading': 'color', 'VFX': 'vfx',
      'Sound Design': 'sound-design', 'ADR': 'adr', 'Music Scoring': 'music',
      'Subtitles': 'subtitles', 'QC': 'qc', 'Delivery': 'delivery', 'Foley': 'foley',
    };
    const wfType = comment.workflowType || wfTypeMap[workflowName] || workflowName.toLowerCase();
    try {
      const taskId = createTaskFromComment({
        commentId: comment.id,
        commentMessage: comment.message,
        commentAuthor: comment.author,
        commentTimecode: comment.timecode,
        workflowType: wfType,
        deliverableId,
        parentProjectId,
      });
      if (taskId) {
        toast.success('Schedule task created from comment');
      } else {
        toast.info('A task already exists for this comment');
      }
    } catch {
      toast.error('Failed to create task');
    }
  };

  const handleReply = async (commentId: string) => {
    if (!replyText.trim()) return;
    const mentionRegex = /@([\w\s]+)/g;
    const mentions: string[] = [];
    let match;
    while ((match = mentionRegex.exec(replyText)) !== null) {
      mentions.push(match[1].trim());
    }
    setIsSubmitting(true);
    setSubmitError(null);
    const savedReplyText = replyText;
    const result = await actions.addReply(commentId, {
      author: currentUser,
      role: user?.role || 'Producer',
      message: savedReplyText,
      timestamp: 'Just now',
    });
    setIsSubmitting(false);
    if (isApiError(result)) {
      setSubmitError(`Reply failed: ${result.error.message}`);
      setTimeout(() => setSubmitError(null), 5000);
      return;
    }
    setReplyText('');
    setReplyingTo(null);
    actions.addActivity({
      type: 'comment',
      title: `Reply in ${workflowName}`,
      description: `Replied to a comment in ${workflowName}`,
      userId: 'current-user',
      userName: currentUser,
    });
  };

  const handleSubmit = async (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmitting) return;
    const mentionRegex = /@([\w\s]+)/g;
    const mentions: string[] = [];
    let match;
    while ((match = mentionRegex.exec(newComment)) !== null) {
      mentions.push(match[1].trim());
    }
    setIsSubmitting(true);
    setSubmitError(null);
    const savedComment = newComment;
    const result = await actions.addComment({
      deliverableId,
      author: currentUser,
      role: user?.role || 'Producer',
      message: savedComment,
      timestamp: 'Just now',
      workflowType: workflowId && workflowId !== 'all' ? workflowId : undefined,
      mentions: mentions.length > 0 ? mentions : undefined,
      visibility: commentVisibility,
      department: commentDepartment,
    });
    setIsSubmitting(false);
    if (isApiError(result)) {
      setSubmitError(`Comment failed: ${result.error.message}`);
      setTimeout(() => setSubmitError(null), 5000);
      return;
    }
    setNewComment('');
    setShowMentions(false);
    actions.addActivity({
      type: 'comment',
      title: `Comment on ${workflowName}`,
      description: `Commented: "${savedComment.substring(0, 60)}${savedComment.length > 60 ? '...' : ''}"`,
      userId: 'current-user',
      userName: currentUser,
    });
    if (mentions.length > 0) {
      actions.addNotification({
        type: 'mention',
        title: `Mentioned in ${workflowName}`,
        message: `${currentUser} mentioned ${mentions.join(', ')} in a ${workflowName} comment`,
        isImportant: true,
        projectId: 'current',
        projectName: workflowName,
      });
    }
  };

  const handleCreatePoll = async () => {
    if (!pollQuestion.trim() || pollOptions.filter(o => o.trim()).length < 2 || isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);
    const savedQuestion = pollQuestion;
    const savedOptions = [...pollOptions];
    const result = await actions.addComment({
      deliverableId,
      author: currentUser,
      role: user?.role || 'Producer',
      message: savedQuestion,
      timestamp: 'Just now',
      workflowType: workflowId && workflowId !== 'all' ? workflowId : undefined,
      isPoll: true,
      pollOptions: savedOptions
        .filter(opt => opt.trim())
        .map((opt, idx) => ({ id: `p${idx + 1}`, text: opt, votes: 0, votedBy: [] })),
    });
    setIsSubmitting(false);
    if (isApiError(result)) {
      setSubmitError(`Poll creation failed: ${result.error.message}`);
      setTimeout(() => setSubmitError(null), 5000);
      return;
    }
    setPollQuestion('');
    setPollOptions(['', '']);
    setCreatingPoll(false);
    actions.addActivity({
      type: 'comment',
      title: `Poll created in ${workflowName}`,
      description: `Created poll: "${savedQuestion}"`,
      userId: 'current-user',
      userName: currentUser,
    });
  };

  const addPollOption = () => setPollOptions([...pollOptions, '']);
  const updatePollOption = (index: number, value: string) => {
    const newOptions = [...pollOptions];
    newOptions[index] = value;
    setPollOptions(newOptions);
  };
  const removePollOption = (index: number) => {
    if (pollOptions.length > 2) setPollOptions(pollOptions.filter((_, i) => i !== index));
  };

  const getWorkflowStyle = (workflowType?: string) => {
    const workflowMap: Record<string, { color: string; bgColor: string; borderColor: string; label: string }> = {
      'editing': { color: 'text-blue-600', bgColor: 'bg-blue-50 dark:bg-blue-950/30', borderColor: 'border-l-blue-600', label: 'Editing' },
      'color': { color: 'text-purple-600', bgColor: 'bg-purple-50 dark:bg-purple-950/30', borderColor: 'border-l-purple-600', label: 'Color' },
      'vfx': { color: 'text-pink-600', bgColor: 'bg-pink-50 dark:bg-pink-950/30', borderColor: 'border-l-pink-600', label: 'VFX' },
      'sound-design': { color: 'text-orange-600', bgColor: 'bg-orange-50 dark:bg-orange-950/30', borderColor: 'border-l-orange-600', label: 'Sound' },
      'subtitles': { color: 'text-cyan-600', bgColor: 'bg-cyan-50 dark:bg-cyan-950/30', borderColor: 'border-l-cyan-600', label: 'Subtitles' },
      'adr': { color: 'text-red-600', bgColor: 'bg-red-50 dark:bg-red-950/30', borderColor: 'border-l-red-600', label: 'ADR' },
      'foley': { color: 'text-emerald-600', bgColor: 'bg-emerald-50 dark:bg-emerald-950/30', borderColor: 'border-l-emerald-600', label: 'Foley' },
      'music': { color: 'text-violet-600', bgColor: 'bg-violet-50 dark:bg-violet-950/30', borderColor: 'border-l-violet-600', label: 'Music' },
      'qc': { color: 'text-green-600', bgColor: 'bg-green-50 dark:bg-green-950/30', borderColor: 'border-l-green-600', label: 'QC' },
      'delivery': { color: 'text-indigo-600', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30', borderColor: 'border-l-indigo-600', label: 'Delivery' },
    };
    return workflowMap[workflowType || ''] || { color: '', bgColor: '', borderColor: '', label: '' };
  };

  const isAllWorkflow = workflowName.toUpperCase() === 'ALL';

  const deliverableComments = deliverableId
    ? storeComments.filter(comment => comment.deliverableId === deliverableId)
    : storeComments;

  // Phase 4: Apply visibility filtering based on user role/department
  const visibilityFilteredComments = filterCommentsByVisibility(deliverableComments);

  const rbacScopedComments = isAllWorkflow
    ? filterComments(visibilityFilteredComments)
    : visibilityFilteredComments;

  const filteredComments = isAllWorkflow 
    ? rbacScopedComments 
    : rbacScopedComments.filter(comment => comment.workflowType === workflowId);

  const displayedComments = filteredComments.slice(0, displayedCount);

  // Phase 4 deferred: Heatmap click → scroll to first comment in time range
  const handleHeatmapClick = useCallback((bucket: CommentHeatmapBucket) => {
    if (bucket.count === 0) return;
    const target = displayedComments.find(c => {
      const t = c.timeInSeconds;
      if (t == null) return false;
      return t >= bucket.startSeconds && t < bucket.endSeconds;
    });
    if (!target) {
      const allTarget = filteredComments.find(c => {
        const t = c.timeInSeconds;
        if (t == null) return false;
        return t >= bucket.startSeconds && t < bucket.endSeconds;
      });
      if (allTarget) {
        const idx = filteredComments.indexOf(allTarget);
        if (idx >= displayedCount) {
          setDisplayedCount(idx + 5);
        }
        setTimeout(() => scrollToComment(allTarget.id), 150);
      }
      return;
    }
    scrollToComment(target.id);
  }, [displayedComments, filteredComments, displayedCount, scrollToComment]);

  // Resolve parent project for triage panel
  const parentProjectId = useMemo(() => {
    if (!deliverableId) return deliverables[0]?.projectId || '';
    const del = deliverables.find(d => d.id === deliverableId);
    return del?.projectId || deliverables[0]?.projectId || '';
  }, [deliverableId, deliverables]);

  // ── Deep-link: consume focus-comment signal from dashboard navigation ──
  useEffect(() => {
    try {
      const raw = localStorage.getItem('postflow-workspace-focus-comment');
      if (!raw) return;
      const { commentId, deliverableId: targetDeliverableId, timestamp } = JSON.parse(raw);
      // Only consume if recent (within 30s) and for this deliverable
      if (Date.now() - timestamp > 30000) return;
      if (targetDeliverableId && deliverableId && targetDeliverableId !== deliverableId) return;
      localStorage.removeItem('postflow-workspace-focus-comment');

      // Find the comment — it might be beyond the currently displayed count
      const targetIdx = filteredComments.findIndex(c => c.id === commentId);
      if (targetIdx === -1) return;

      // Expand displayed count if needed
      if (targetIdx >= displayedCount) {
        setDisplayedCount(targetIdx + 5);
      }

      // Scroll & highlight after render
      setTimeout(() => {
        scrollToComment(commentId);
      }, 300);
    } catch { /* ignore */ }
  }, [filteredComments, deliverableId]);

  return (
    <div className="h-full flex flex-col bg-card">
      {/* Header with Comments and Poll Button */}
      <div className="p-4 border-b border-border flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            <h3 className="font-semibold">Comments</h3>
            <Badge variant="secondary">{filteredComments.length}</Badge>
          </div>
          <div className="flex items-center gap-2">
            {isProducer && (
              <Button
                variant={showProducerTools ? "default" : "outline"}
                size="sm"
                onClick={() => setShowProducerTools(!showProducerTools)}
              >
                <Filter className="w-4 h-4 mr-1" />
                Tools
              </Button>
            )}
            {canComment && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setCreatingPoll(!creatingPoll)}
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Poll
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Phase 4: Comment Heatmap */}
      {deliverableId && (
        <div className="px-4 py-2 border-b border-border flex-shrink-0">
          <CommentHeatmap
            deliverableId={deliverableId}
            totalDurationSeconds={600}
            bucketSizeSeconds={20}
            height={16}
            onClick={handleHeatmapClick}
          />
        </div>
      )}

      {/* Phase 4: Producer Tools Panel */}
      {showProducerTools && deliverableId && (
        <div className="border-b border-border flex-shrink-0">
          <div className="flex border-b border-border">
            <button
              onClick={() => setProducerToolTab('gate')}
              className={`flex-1 px-3 py-2 text-xs transition-colors ${
                producerToolTab === 'gate' ? 'bg-muted text-foreground border-b-2 border-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Feedback Gate
            </button>
            <button
              onClick={() => setProducerToolTab('triage')}
              className={`flex-1 px-3 py-2 text-xs transition-colors ${
                producerToolTab === 'triage' ? 'bg-muted text-foreground border-b-2 border-foreground' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Triage
            </button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {producerToolTab === 'gate' ? (
              <ClientFeedbackGatePanel deliverableId={deliverableId} />
            ) : (
              <FeedbackTriagePanel deliverableId={deliverableId} projectId={parentProjectId} />
            )}
          </div>
        </div>
      )}

      {/* Poll Creation */}
      {creatingPoll && (
        <div className="p-4 border-b border-border bg-muted/30 flex-shrink-0">
          <div className="space-y-3">
            <h4 className="font-semibold text-sm mb-3">Create Poll</h4>
            <Input placeholder="Poll question..." value={pollQuestion} onChange={(e) => setPollQuestion(e.target.value)} className="mb-3" />
            <div className="space-y-2 mb-3">
              {pollOptions.map((option, idx) => (
                <div key={idx} className="flex gap-2">
                  <Input placeholder={`Option ${idx + 1}`} value={option} onChange={(e) => updatePollOption(idx, e.target.value)} />
                  {pollOptions.length > 2 && (
                    <Button variant="ghost" size="sm" onClick={() => removePollOption(idx)}>×</Button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={addPollOption}><Plus className="w-4 h-4 mr-1" />Add Option</Button>
              <Button size="sm" onClick={handleCreatePoll}>Create Poll</Button>
              <Button variant="ghost" size="sm" onClick={() => setCreatingPoll(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {/* Comments List */}
      <div className="flex-1 min-h-0">
        <ScrollArea className="h-full">
          <div className="p-4 space-y-4" ref={commentListRef}>
            {displayedComments.map((comment) => {
              const workflowStyle = isAllWorkflow ? getWorkflowStyle(comment.workflowType) : { color: '', bgColor: '', borderColor: '', label: '' };
              const isCollapsed = collapsedThreads.has(comment.id);
              const hasReplies = comment.replies && comment.replies.length > 0;
              
              return (
                <div key={comment.id}>
                  <Card 
                    className={`p-4 cursor-pointer transition-all hover:shadow-md border-l-4 ${
                      isAllWorkflow && workflowStyle.borderColor ? `${workflowStyle.borderColor} ${workflowStyle.bgColor}` : ''
                    } ${
                      selectedCommentId === comment.id ? 'ring-2 ring-primary shadow-lg' : ''
                    }`}
                    onClick={() => onCommentClick?.(comment)}
                    data-comment-id={comment.id}
                    data-item-id={comment.id}
                    style={heatmapHighlightId === comment.id ? { backgroundColor: 'rgba(255, 255, 0, 0.1)' } : {}}
                  >
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                        {comment.author.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">{comment.author}</span>
                            {isAllWorkflow && workflowStyle.label && (
                              <Badge variant="outline" className={`text-xs ${workflowStyle.color}`}>{workflowStyle.label}</Badge>
                            )}
                            <CommentVisibilityBadge visibility={comment.visibility} department={comment.department} />
                            <CommentPriorityBadge priority={comment.priority} />
                            {comment.feedbackGateStatus === 'draft' && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border bg-yellow-50 border-yellow-200 text-yellow-700 text-[10px]">
                                Pending Review
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {comment.timecode && (
                              <Badge variant="outline" className="text-xs font-mono">{comment.timecode}</Badge>
                            )}
                            {hasReplies && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 hover:bg-muted" onClick={(e) => { e.stopPropagation(); toggleThreadCollapse(comment.id); }}>
                                <div className="flex items-center gap-1">
                                  {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                                  <span className="text-xs font-medium">{comment.replies!.length} {comment.replies!.length === 1 ? 'reply' : 'replies'}</span>
                                </div>
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm mb-2">{renderMessageWithMentions(comment.message)}</p>
                        
                        {/* Annotation Thumbnail */}
                        {comment.annotation && comment.annotation.strokes.length > 0 && (
                          <div className="mb-2">
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <PenTool className="w-3 h-3 text-amber-500" />
                              <span className="text-xs text-amber-600 dark:text-amber-400">Frame Annotation</span>
                            </div>
                            <AnnotationThumbnail
                              annotation={comment.annotation}
                              onClick={(e) => { e?.stopPropagation?.(); onCommentClick?.(comment); }}
                              className="max-w-[200px]"
                            />
                          </div>
                        )}

                        {/* Poll Options */}
                        {comment.isPoll && comment.pollOptions && (
                          <div className="space-y-2 mt-3 mb-3">
                            {comment.pollOptions.map((option) => {
                              const totalVotes = comment.pollOptions?.reduce((sum, opt) => sum + opt.votes, 0) || 0;
                              const percentage = totalVotes > 0 ? (option.votes / totalVotes) * 100 : 0;
                              const hasVoted = option.votedBy.includes(currentUser);
                              return (
                                <button
                                  key={option.id}
                                  onClick={(e) => { e.stopPropagation(); handleVote(comment.id, option.id); }}
                                  className={`w-full text-left p-3 rounded-lg border-2 transition-all ${hasVoted ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50 bg-secondary/30'}`}
                                >
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="text-sm font-medium">{option.text}</span>
                                    <div className="flex items-center gap-2">
                                      {hasVoted && <Check className="w-4 h-4 text-primary" />}
                                      <span className="text-xs font-semibold">{option.votes}</span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-2 bg-secondary rounded-full overflow-hidden">
                                      <div className="h-full bg-primary transition-all" style={{ width: `${percentage}%` }} />
                                    </div>
                                    <span className="text-xs text-muted-foreground">{percentage.toFixed(0)}%</span>
                                  </div>
                                </button>
                              );
                            })}
                            <p className="text-xs text-muted-foreground mt-2">
                              {comment.pollOptions.reduce((sum, opt) => sum + opt.votes, 0)} total votes
                            </p>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{comment.timestamp}</span>
                          <div className="flex items-center gap-3">
                            <button className={`flex items-center gap-1 hover:text-primary transition-colors ${comment.likedBy?.includes(currentUser) ? 'text-primary' : ''}`} onClick={(e) => { e.stopPropagation(); handleLike(comment.id); }}>
                              <ThumbsUp className="w-3.5 h-3.5" />{comment.likes > 0 && <span>{comment.likes}</span>}
                            </button>
                            <button className={`flex items-center gap-1 hover:text-destructive transition-colors ${comment.dislikedBy?.includes(currentUser) ? 'text-destructive' : ''}`} onClick={(e) => { e.stopPropagation(); handleDislike(comment.id); }}>
                              <ThumbsDown className="w-3.5 h-3.5" />{comment.dislikes > 0 && <span>{comment.dislikes}</span>}
                            </button>
                            <button className="flex items-center gap-1 hover:text-primary transition-colors" onClick={(e) => { e.stopPropagation(); setReplyingTo(replyingTo === comment.id ? null : comment.id); }}>
                              <Reply className="w-3.5 h-3.5" />Reply
                            </button>
                            {commentTaskMap.has(comment.id) ? (
                              <button
                                className="flex items-center gap-1 text-green-600 hover:text-green-700 transition-colors"
                                onClick={(e) => { e.stopPropagation(); handleViewCommentTask(comment.id); }}
                                title="View task created from this comment"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />View Task
                              </button>
                            ) : (
                              <button
                                className="flex items-center gap-1 hover:text-amber-600 transition-colors"
                                onClick={(e) => { e.stopPropagation(); handleCreateTaskFromComment(comment); }}
                                title="Create schedule task from this comment"
                              >
                                <ListTodo className="w-3.5 h-3.5" />Task
                              </button>
                            )}
                            {comment.seenBy && comment.seenBy.length > 0 && (
                              <span
                                className="flex items-center gap-1 cursor-default text-muted-foreground hover:text-foreground transition-colors relative"
                                onMouseEnter={(e) => {
                                  if (seenHoverTimeoutRef.current) { clearTimeout(seenHoverTimeoutRef.current); seenHoverTimeoutRef.current = null; }
                                  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                                  setHoveredSeenComment({ commentId: comment.id, seenBy: comment.seenBy!, position: { x: rect.left + rect.width / 2, y: rect.bottom } });
                                }}
                                onMouseLeave={() => { seenHoverTimeoutRef.current = setTimeout(() => setHoveredSeenComment(null), 200); }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Eye className="w-3.5 h-3.5" /><span>{comment.seenBy.length}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Replies */}
                    {hasReplies && !isCollapsed && (
                      <div className="ml-12 space-y-3 mt-3 pt-3 border-t border-border">
                        {comment.replies!.map((reply) => (
                          <div key={reply.id} className="flex items-start gap-2">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                              {reply.author.split(' ').map(n => n[0]).join('')}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-medium text-xs">{reply.author}</span>
                              </div>
                              <p className="text-sm mb-2">{renderMessageWithMentions(reply.message)}</p>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                <span>{reply.timestamp}</span>
                                <button className={`flex items-center gap-1 hover:text-primary transition-colors ${reply.likedBy?.includes(currentUser) ? 'text-primary' : ''}`} onClick={(e) => { e.stopPropagation(); handleLike(reply.id, true, comment.id); }}>
                                  <ThumbsUp className="w-3 h-3" />{reply.likes > 0 && <span>{reply.likes}</span>}
                                </button>
                                <button className={`flex items-center gap-1 hover:text-destructive transition-colors ${reply.dislikedBy?.includes(currentUser) ? 'text-destructive' : ''}`} onClick={(e) => { e.stopPropagation(); handleDislike(reply.id, true, comment.id); }}>
                                  <ThumbsDown className="w-3 h-3" />{reply.dislikes > 0 && <span>{reply.dislikes}</span>}
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply Input */}
                    {replyingTo === comment.id && (
                      <div className="ml-12 mt-3 pt-3 border-t border-border">
                        <div className="flex gap-2 relative">
                          <Input ref={replyInputRef} placeholder="Write a reply... (type @ to mention someone)" value={replyText} onChange={(e) => handleInputChange(e.target.value, true)} onKeyDown={(e) => handleKeyDown(e, true)} className="flex-1" />
                          <Button size="sm" onClick={() => handleReply(comment.id)} disabled={!replyText.trim() || isSubmitting}>
                            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                    )}
                  </Card>
                </div>
              );
            })}

            {/* Load More Button */}
            {hasMore && displayedCount < filteredComments.length && (
              <div className="flex justify-center py-4">
                <Button variant="outline" onClick={loadMoreComments} disabled={isLoadingMore} className="w-full">
                  {isLoadingMore ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading...</>) : (`Load ${Math.min(5, filteredComments.length - displayedCount)} more comments`)}
                </Button>
              </div>
            )}

            {!hasMore || displayedCount >= filteredComments.length && (
              <div className="text-center py-4 text-sm text-muted-foreground">
                You've reached the end of comments
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Mention Dropdown */}
      {showMentions && filteredMentions.length > 0 && (
        <div ref={mentionDropdownRef} className="fixed z-50 bg-popover border border-border rounded-lg shadow-lg overflow-hidden" style={{ top: mentionPosition.top, left: mentionPosition.left, width: '250px', maxHeight: '200px' }}>
          <div className="p-2 bg-muted/50 border-b border-border flex items-center gap-2">
            <AtSign className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs font-semibold text-muted-foreground">Mention team member</span>
          </div>
          <div className="overflow-y-auto max-h-[160px]">
            {filteredMentions.map((member, index) => (
              <button key={member.id} className={`w-full text-left px-3 py-2 hover:bg-muted transition-colors flex items-center gap-2 ${index === selectedMentionIndex ? 'bg-muted' : ''}`} onClick={() => selectMention(member)} onMouseEnter={() => setSelectedMentionIndex(index)}>
                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                  {member.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{member.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{member.role}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add Comment */}
      <div className="p-4 border-t border-border flex-shrink-0">
        {submitError && (
          <div className="mb-2 px-3 py-2 bg-destructive/10 border border-destructive/30 rounded-md text-xs text-destructive flex items-center justify-between">
            <span>{submitError}</span>
            <button onClick={() => setSubmitError(null)} className="ml-2 hover:opacity-70">×</button>
          </div>
        )}
        {canComment ? (
          <div className="space-y-2">
            <form onSubmit={handleSubmit} className="flex gap-2 relative">
              <Input ref={inputRef} placeholder="Add a comment... (type @ to mention someone)" value={newComment} onChange={(e) => handleInputChange(e.target.value)} onKeyDown={(e) => handleKeyDown(e)} className="flex-1" disabled={isSubmitting} />
              <Button type="submit" size="sm" disabled={!newComment.trim() || isSubmitting}>
                {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </Button>
            </form>
            {/* Phase 4: Visibility picker + Import Notes */}
            <div className="flex items-center gap-2">
              {/* Client users can only post public comments — hide the picker */}
              {!isClient && (
                <CommentVisibilityPicker
                  value={commentVisibility}
                  department={commentDepartment}
                  onChange={(vis, dept) => { setCommentVisibility(vis); setCommentDepartment(dept); }}
                />
              )}
              <button type="button" onClick={() => setShowNotesImporter(true)} className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-zinc-300 text-zinc-600 hover:bg-zinc-50 transition-colors" title="Import offline notes with timecodes">
                <FileText size={14} />Import Notes
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-1">View only — commenting is not available for your role</p>
        )}
      </div>

      {/* Phase 4: Offline Notes Importer Dialog */}
      {showNotesImporter && (
        <OfflineNotesImporter
          deliverableId={deliverableId || ''}
          workflowType={workflowId && workflowId !== 'all' ? workflowId : undefined}
          onClose={() => setShowNotesImporter(false)}
          onImported={(count) => toast.success(`Imported ${count} notes`)}
        />
      )}

      {/* Seen By Tooltip Portal */}
      {hoveredSeenComment && createPortal(
        <div className="fixed z-[9999]" style={{ left: `${hoveredSeenComment.position.x}px`, top: `${hoveredSeenComment.position.y + 8}px`, transform: 'translateX(-50%)' }}
          onMouseEnter={() => { if (seenHoverTimeoutRef.current) { clearTimeout(seenHoverTimeoutRef.current); seenHoverTimeoutRef.current = null; } }}
          onMouseLeave={() => { seenHoverTimeoutRef.current = setTimeout(() => setHoveredSeenComment(null), 150); }}
        >
          <Card className="p-3 shadow-xl min-w-[200px] max-w-[260px] bg-white dark:bg-slate-900 border border-border">
            <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-border">
              <Eye className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground">Seen by {hoveredSeenComment.seenBy.length}</span>
            </div>
            <div className="space-y-1.5 max-h-[200px] overflow-y-auto">
              {hoveredSeenComment.seenBy.map((viewer, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-[10px] font-semibold flex-shrink-0">
                    {viewer.name.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium truncate">{viewer.name}</div>
                    <div className="text-[10px] text-muted-foreground truncate">{viewer.role}</div>
                  </div>
                  <span className="text-[10px] text-muted-foreground flex-shrink-0">{viewer.seenAt}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>,
        document.body
      )}

      {/* Mention Hover Tooltip Portal */}
      {hoveredMention && createPortal(
        <div className="fixed z-[9999] pointer-events-none" style={{ left: `${hoveredMention.position.x}px`, top: `${hoveredMention.position.y - 10}px`, transform: 'translate(-50%, -100%)' }}>
          <Card className="p-3 shadow-xl min-w-[220px] bg-white dark:bg-slate-900 border-2 border-border pointer-events-auto">
            <div className="flex items-start gap-3 mb-2">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                {hoveredMention.member.name.split(' ').map(n => n[0]).join('')}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm">{hoveredMention.member.name}</div>
                <div className="text-xs text-muted-foreground">{hoveredMention.member.role}</div>
              </div>
            </div>
            <div className="pt-2 border-t border-border">
              <div className="text-xs font-semibold text-muted-foreground mb-1.5">
                {hoveredMention.member.teams.length === 1 ? 'Team' : 'Teams'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {hoveredMention.member.teams.map((team: string) => {
                  const teamStyles = {
                    'editing': { color: 'text-blue-700', bgColor: 'bg-blue-100 dark:bg-blue-950/30', label: 'Editing' },
                    'color': { color: 'text-purple-700', bgColor: 'bg-purple-100 dark:bg-purple-950/30', label: 'Color' },
                    'vfx': { color: 'text-pink-700', bgColor: 'bg-pink-100 dark:bg-pink-950/30', label: 'VFX' },
                    'sound-design': { color: 'text-orange-700', bgColor: 'bg-orange-100 dark:bg-orange-950/30', label: 'Sound Design' },
                    'subtitles': { color: 'text-cyan-700', bgColor: 'bg-cyan-100 dark:bg-cyan-950/30', label: 'Subtitles' },
                    'adr': { color: 'text-red-700', bgColor: 'bg-red-100 dark:bg-red-950/30', label: 'ADR' },
                    'foley': { color: 'text-emerald-700', bgColor: 'bg-emerald-100 dark:bg-emerald-950/30', label: 'Foley' },
                    'music': { color: 'text-violet-700', bgColor: 'bg-violet-100 dark:bg-violet-950/30', label: 'Music' },
                    'qc': { color: 'text-green-700', bgColor: 'bg-green-100 dark:bg-green-950/30', label: 'QC' },
                    'delivery': { color: 'text-indigo-700', bgColor: 'bg-indigo-100 dark:bg-indigo-950/30', label: 'Delivery' },
                  }[team] || { color: 'text-gray-700', bgColor: 'bg-gray-100', label: team };
                  return (
                    <Badge key={team} variant="outline" className={`text-xs ${teamStyles.color} ${teamStyles.bgColor} border-0`}>
                      {teamStyles.label}
                    </Badge>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>,
        document.body
      )}

      {/* Task Details Dialog — for viewing tasks created from comments */}
      {selectedCommentTask && (
        <TaskDetailsDialog
          task={selectedCommentTask}
          open={showCommentTaskDialog}
          onOpenChange={(open) => {
            setShowCommentTaskDialog(open);
            if (!open) setSelectedCommentTask(null);
          }}
        />
      )}
    </div>
  );
}
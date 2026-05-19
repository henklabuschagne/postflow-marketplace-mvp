/**
 * ApprovalChainView — Phase 5: Multi-level approval chain visualization.
 *
 * Renders a vertical stepper showing each approval level, its reviewers,
 * and their decisions. The active level is highlighted.
 */

import React, { useState } from 'react';
import { Check, X, Clock, ChevronDown, ChevronUp, MessageSquare, Shield, AlertTriangle } from 'lucide-react';
import type { ApprovalLevel, ApprovalChainReviewer, StoreApproval, ApprovalStatus } from '../../lib/appStore';

interface ApprovalChainViewProps {
  approval: StoreApproval;
  onSubmitDecision?: (reviewerName: string, decision: 'approved' | 'rejected' | 'changes-requested', comment?: string) => void;
  currentUserName?: string;
  isReadOnly?: boolean;
}

function getStatusIcon(status: ApprovalStatus) {
  switch (status) {
    case 'approved': return <Check size={14} className="text-emerald-500" />;
    case 'rejected': return <X size={14} className="text-red-500" />;
    case 'changes-requested': return <AlertTriangle size={14} className="text-amber-500" />;
    default: return <Clock size={14} className="text-zinc-400" />;
  }
}

function getStatusBadge(status: ApprovalStatus) {
  const base = 'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs';
  switch (status) {
    case 'approved': return `${base} bg-emerald-50 text-emerald-700`;
    case 'rejected': return `${base} bg-red-50 text-red-700`;
    case 'changes-requested': return `${base} bg-amber-50 text-amber-700`;
    default: return `${base} bg-zinc-100 text-zinc-600`;
  }
}

function getLevelStatusLabel(level: ApprovalLevel, approvalStatus: ApprovalStatus): string {
  if (level.completedAt) return 'Complete';
  if (level.isActive) return 'In Progress';
  if (approvalStatus === 'rejected' || approvalStatus === 'changes-requested') {
    const hasRejection = level.reviewers.some(r => r.status === 'rejected' || r.status === 'changes-requested');
    if (hasRejection) return approvalStatus === 'rejected' ? 'Rejected' : 'Changes Requested';
  }
  return 'Pending';
}

export function ApprovalChainView({ approval, onSubmitDecision, currentUserName, isReadOnly }: ApprovalChainViewProps) {
  const [expandedLevel, setExpandedLevel] = useState<number | null>(approval.currentLevel || null);
  const [decisionComment, setDecisionComment] = useState('');

  if (!approval.approvalChain || approval.approvalChain.length === 0) {
    return null;
  }

  const chain = approval.approvalChain;
  const totalLevels = chain.length;
  const completedLevels = chain.filter(l => l.completedAt).length;

  // Check if current user can act on the active level
  const activeLevel = chain.find(l => l.isActive);
  const canCurrentUserAct = activeLevel && currentUserName
    ? activeLevel.reviewers.some(r => r.name === currentUserName && r.status === 'pending')
    : false;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-blue-500" />
          <span className="text-sm text-zinc-700">
            Approval Chain ({completedLevels}/{totalLevels} levels)
          </span>
        </div>
        {/* Progress bar */}
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-zinc-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${(completedLevels / totalLevels) * 100}%` }}
            />
          </div>
          <span className="text-xs text-zinc-500">{Math.round((completedLevels / totalLevels) * 100)}%</span>
        </div>
      </div>

      {/* Version binding indicator */}
      {approval.versionId && (
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded text-xs ${
          approval.checksumValid === false
            ? 'bg-red-50 text-red-700 border border-red-200'
            : 'bg-zinc-50 text-zinc-600 border border-zinc-200'
        }`}>
          {approval.checksumValid === false ? (
            <>
              <AlertTriangle size={12} />
              Version modified after submission — approval may be invalid
            </>
          ) : (
            <>
              <Check size={12} />
              Bound to version checksum: {approval.versionChecksum?.slice(0, 16)}...
            </>
          )}
        </div>
      )}

      {/* Chain levels */}
      <div className="space-y-1">
        {chain.map((level, idx) => {
          const isExpanded = expandedLevel === level.level;
          const levelStatus = getLevelStatusLabel(level, approval.status);
          const isComplete = !!level.completedAt;
          const isActive = level.isActive;
          const isFuture = !isComplete && !isActive;

          return (
            <div key={level.level} className={`border rounded-lg overflow-hidden transition-colors ${
              isActive ? 'border-blue-300 bg-blue-50/50' :
              isComplete ? 'border-emerald-200 bg-emerald-50/30' :
              'border-zinc-200 bg-white'
            }`}>
              {/* Level header */}
              <button
                onClick={() => setExpandedLevel(isExpanded ? null : level.level)}
                className="w-full flex items-center justify-between px-3 py-2 text-left hover:bg-zinc-50/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {/* Step indicator */}
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                    isComplete ? 'bg-emerald-500 text-white' :
                    isActive ? 'bg-blue-500 text-white' :
                    'bg-zinc-200 text-zinc-500'
                  }`}>
                    {isComplete ? <Check size={12} /> : level.level}
                  </div>

                  <div>
                    <span className="text-sm text-zinc-800">{level.label}</span>
                    <span className="ml-2 text-xs text-zinc-500 capitalize">({level.role})</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={getStatusBadge(
                    isComplete ? 'approved' :
                    isActive ? 'pending' :
                    isFuture ? 'pending' : 'pending'
                  )}>
                    {levelStatus}
                  </span>
                  {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
              </button>

              {/* Expanded content */}
              {isExpanded && (
                <div className="px-3 pb-3 border-t border-zinc-100">
                  {/* Reviewers */}
                  <div className="mt-2 space-y-1.5">
                    <div className="text-xs text-zinc-500">
                      Reviewers ({level.reviewers.filter(r => r.status === 'approved').length}/{level.requiredApprovals} required)
                    </div>
                    {level.reviewers.map((reviewer, rIdx) => (
                      <div key={rIdx} className="flex items-center justify-between py-1 px-2 rounded bg-white border border-zinc-100">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(reviewer.status)}
                          <span className="text-sm text-zinc-700">{reviewer.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          {reviewer.respondedAt && (
                            <span className="text-xs text-zinc-400">
                              {new Date(reviewer.respondedAt).toLocaleDateString()}
                            </span>
                          )}
                          <span className={getStatusBadge(reviewer.status)}>
                            {reviewer.status === 'changes-requested' ? 'Changes' : reviewer.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Comment from reviewer */}
                  {level.reviewers.some(r => r.comment) && (
                    <div className="mt-2 space-y-1">
                      {level.reviewers.filter(r => r.comment).map((r, i) => (
                        <div key={i} className="flex items-start gap-2 px-2 py-1.5 rounded bg-zinc-50 border border-zinc-100">
                          <MessageSquare size={12} className="text-zinc-400 mt-0.5" />
                          <div className="text-xs">
                            <span className="text-zinc-600">{r.name}:</span>{' '}
                            <span className="text-zinc-700">{r.comment}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Action buttons (only for active level, current user) */}
                  {isActive && canCurrentUserAct && !isReadOnly && onSubmitDecision && (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={decisionComment}
                        onChange={e => setDecisionComment(e.target.value)}
                        placeholder="Add a comment (optional)..."
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-300"
                        rows={2}
                      />
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            onSubmitDecision(currentUserName!, 'approved', decisionComment || undefined);
                            setDecisionComment('');
                          }}
                          className="px-3 py-1.5 text-xs rounded-lg bg-emerald-500 text-white hover:bg-emerald-600 transition-colors"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            onSubmitDecision(currentUserName!, 'changes-requested', decisionComment || undefined);
                            setDecisionComment('');
                          }}
                          className="px-3 py-1.5 text-xs rounded-lg bg-amber-500 text-white hover:bg-amber-600 transition-colors"
                        >
                          Request Changes
                        </button>
                        <button
                          onClick={() => {
                            onSubmitDecision(currentUserName!, 'rejected', decisionComment || undefined);
                            setDecisionComment('');
                          }}
                          className="px-3 py-1.5 text-xs rounded-lg bg-red-500 text-white hover:bg-red-600 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Completed timestamp */}
                  {level.completedAt && (
                    <div className="mt-2 text-xs text-zinc-400">
                      Completed {new Date(level.completedAt).toLocaleString()}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

    </div>
  );
}
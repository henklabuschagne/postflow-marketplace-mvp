/**
 * Phase 4: Comment Priority Badge
 * Shows a colored badge for comment priority: low, medium, high, critical
 */
import React from 'react';
import { ArrowDown, Minus, ArrowUp, AlertTriangle } from 'lucide-react';

interface CommentPriorityBadgeProps {
  priority?: 'low' | 'medium' | 'high' | 'critical';
  size?: 'sm' | 'md';
  showLabel?: boolean;
}

const PRIORITY_CONFIG = {
  low: { icon: ArrowDown, label: 'Low', color: 'text-slate-500', bg: 'bg-slate-50 border-slate-200' },
  medium: { icon: Minus, label: 'Medium', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  high: { icon: ArrowUp, label: 'High', color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
  critical: { icon: AlertTriangle, label: 'Critical', color: 'text-red-600', bg: 'bg-red-50 border-red-200' },
};

export function CommentPriorityBadge({ priority, size = 'sm', showLabel = true }: CommentPriorityBadgeProps) {
  if (!priority) return null;

  const config = PRIORITY_CONFIG[priority];
  const Icon = config.icon;
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${config.bg} ${config.color}`}>
      <Icon size={iconSize} />
      {showLabel && (
        <span className={size === 'sm' ? 'text-[10px]' : 'text-xs'}>{config.label}</span>
      )}
    </span>
  );
}

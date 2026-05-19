/**
 * Phase 4: Comment Visibility Badge
 * Displays an icon/label showing a comment's visibility scope:
 *   public (globe), internal (lock), department (building)
 */
import React from 'react';
import { Globe, Lock, Building2 } from 'lucide-react';

interface CommentVisibilityBadgeProps {
  visibility?: 'public' | 'internal' | 'department';
  department?: string;
  size?: 'sm' | 'md';
}

const VISIBILITY_CONFIG = {
  public: { icon: Globe, label: 'Public', color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  internal: { icon: Lock, label: 'Internal', color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  department: { icon: Building2, label: 'Department', color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
};

export function CommentVisibilityBadge({ visibility = 'public', department, size = 'sm' }: CommentVisibilityBadgeProps) {
  // Don't show badge for public (default) comments to reduce clutter
  if (visibility === 'public') return null;

  const config = VISIBILITY_CONFIG[visibility];
  const Icon = config.icon;
  const iconSize = size === 'sm' ? 12 : 14;

  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${config.bg} ${config.color}`}>
      <Icon size={iconSize} />
      <span className={size === 'sm' ? 'text-[10px]' : 'text-xs'}>
        {visibility === 'department' && department ? department : config.label}
      </span>
    </span>
  );
}

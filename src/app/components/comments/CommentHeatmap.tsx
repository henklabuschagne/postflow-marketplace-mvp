/**
 * Phase 4: Comment Heatmap
 * Visual strip showing comment density per timecode range.
 * Rendered below a timeline scrubber.
 */
import React, { useMemo } from 'react';
import { useAppStore } from '../../hooks/useAppStore';
import type { CommentHeatmapBucket } from '../../types/comment.types';

interface CommentHeatmapProps {
  deliverableId: string;
  versionId?: string;
  totalDurationSeconds?: number;
  bucketSizeSeconds?: number;
  height?: number;
  onClick?: (bucket: CommentHeatmapBucket) => void;
}

function densityToColor(density: number): string {
  if (density === 0) return 'bg-zinc-100';
  if (density < 0.25) return 'bg-blue-200';
  if (density < 0.5) return 'bg-blue-400';
  if (density < 0.75) return 'bg-orange-400';
  return 'bg-red-500';
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function CommentHeatmap({
  deliverableId,
  versionId,
  totalDurationSeconds = 300,
  bucketSizeSeconds = 10,
  height = 20,
  onClick,
}: CommentHeatmapProps) {
  const { reads } = useAppStore('comments');

  const buckets = useMemo(() =>
    reads.getCommentHeatmap(deliverableId, versionId, bucketSizeSeconds, totalDurationSeconds),
    [deliverableId, versionId, bucketSizeSeconds, totalDurationSeconds]
  );

  const totalComments = useMemo(() =>
    buckets.reduce((sum, b) => sum + b.count, 0),
    [buckets]
  );

  if (totalComments === 0) {
    return (
      <div className="w-full flex items-center justify-center py-2">
        <span className="text-xs text-zinc-400">No comments with timecodes</span>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Legend */}
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-zinc-500">
          Comment Heatmap ({totalComments} notes)
        </span>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-zinc-400">Low</span>
          <div className="flex gap-px">
            <div className="w-3 h-2 rounded-sm bg-blue-200" />
            <div className="w-3 h-2 rounded-sm bg-blue-400" />
            <div className="w-3 h-2 rounded-sm bg-orange-400" />
            <div className="w-3 h-2 rounded-sm bg-red-500" />
          </div>
          <span className="text-[10px] text-zinc-400">High</span>
        </div>
      </div>

      {/* Heatmap strip */}
      <div className="flex w-full gap-px rounded overflow-hidden" style={{ height }}>
        {buckets.map((bucket, i) => (
          <div
            key={i}
            className={`flex-1 ${densityToColor(bucket.density)} transition-colors cursor-pointer hover:opacity-80 relative group`}
            onClick={() => onClick?.(bucket)}
            title={`${formatTime(bucket.startSeconds)} – ${formatTime(bucket.endSeconds)}: ${bucket.count} comment${bucket.count !== 1 ? 's' : ''}`}
          >
            {/* Tooltip on hover */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover:block z-10">
              <div className="bg-zinc-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap shadow-lg">
                {formatTime(bucket.startSeconds)} – {bucket.count} comment{bucket.count !== 1 ? 's' : ''}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Time labels */}
      <div className="flex justify-between mt-0.5">
        <span className="text-[10px] text-zinc-400">0:00</span>
        <span className="text-[10px] text-zinc-400">{formatTime(totalDurationSeconds / 2)}</span>
        <span className="text-[10px] text-zinc-400">{formatTime(totalDurationSeconds)}</span>
      </div>
    </div>
  );
}

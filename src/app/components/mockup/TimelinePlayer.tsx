import { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Maximize } from 'lucide-react';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { toast } from 'sonner';

interface TimelinePlayerProps {
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  showVideo?: boolean;
  onTimeChange: (time: number) => void;
  onPlayPause: () => void;
  onSeek: (time: number) => void;
}

// Mock comments for timeline
const mockComments = [
  { time: 45, user: 'SC', color: 'bg-blue-500' },
  { time: 78, user: 'MJ', color: 'bg-green-500' },
  { time: 82, user: 'ED', color: 'bg-purple-500' },
  { time: 120, user: 'SC', color: 'bg-blue-500' },
  { time: 165, user: 'MJ', color: 'bg-green-500' },
  { time: 198, user: 'ED', color: 'bg-purple-500' },
  { time: 220, user: 'SC', color: 'bg-blue-500' },
  { time: 255, user: 'MJ', color: 'bg-green-500' },
  { time: 288, user: 'ED', color: 'bg-purple-500' },
];

export function TimelinePlayer({ currentTime, duration, isPlaying, showVideo = false, onTimeChange, onPlayPause, onSeek }: TimelinePlayerProps) {
  const [volume, setVolume] = useState(75);
  const timelineRef = useRef<HTMLDivElement>(null);

  const formatTime = (seconds: number): string => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    const f = Math.floor((seconds % 1) * 24);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}:${String(f).padStart(2, '0')}`;
  };

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    onTimeChange(newTime);
  };

  // Simulate playback
  useEffect(() => {
    if (!isPlaying) return;
    const interval = setInterval(() => {
      onTimeChange(prev => (prev >= duration ? 0 : prev + 0.5));
    }, 500);
    return () => clearInterval(interval);
  }, [isPlaying, duration, onTimeChange]);

  return (
    <div className="p-4 space-y-3" data-timeline-player>
      {/* Video Preview (when applicable) */}
      {showVideo && (
        <div className="relative bg-black rounded-lg overflow-hidden aspect-video max-h-[400px]">
          {/* Video placeholder */}
          <div className="absolute inset-0 bg-gradient-to-br from-gray-900 to-gray-800 flex items-center justify-center">
            <div className="text-center space-y-2">
              <div className="text-6xl">🎬</div>
              <p className="text-sm text-gray-400">Video Preview</p>
              <p className="text-xs text-gray-500 font-mono">{formatTime(currentTime)}</p>
            </div>
          </div>
          
          {/* Playback overlay */}
          <div className="absolute inset-0 bg-black/0 hover:bg-black/20 transition-colors cursor-pointer flex items-center justify-center group">
            <Button 
              size="icon" 
              variant="ghost" 
              className="w-16 h-16 opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 hover:bg-black/70"
              onClick={onPlayPause}
            >
              {isPlaying ? 
                <Pause className="w-8 h-8 text-white" /> : 
                <Play className="w-8 h-8 text-white ml-1" />
              }
            </Button>
          </div>

          {/* Timecode overlay */}
          <div className="absolute top-4 left-4 bg-black/70 backdrop-blur-sm px-3 py-1 rounded font-mono text-sm text-white">
            {formatTime(currentTime)}
          </div>
        </div>
      )}

      {/* Timeline Waveform with Comments */}
      <div className="space-y-2">
        {/* Comment Bubbles */}
        <div className="relative h-6">
          {mockComments.map((comment, i) => (
            <div
              key={i}
              className="absolute -translate-x-1/2 cursor-pointer hover:scale-110 transition-transform"
              style={{ left: `${(comment.time / duration) * 100}%` }}
              title={`Comment at ${formatTime(comment.time)}`}
            >
              <div className={`w-6 h-6 rounded-full ${comment.color} flex items-center justify-center text-white text-xs font-semibold shadow-lg`}>
                {comment.user[0]}
              </div>
            </div>
          ))}
        </div>

        {/* Waveform & Timeline */}
        <div
          ref={timelineRef}
          className="relative h-20 bg-secondary rounded cursor-pointer overflow-hidden"
          onClick={handleTimelineClick}
        >
          {/* Waveform visualization */}
          <div className="absolute inset-0 flex items-center justify-center gap-0.5 px-2">
            {Array.from({ length: 200 }).map((_, i) => {
              const height = Math.random() * 60 + 20;
              const isPast = (i / 200) * duration <= currentTime;
              return (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    isPast ? 'bg-primary' : 'bg-primary/30'
                  }`}
                  style={{ height: `${height}%` }}
                />
              );
            })}
          </div>

          {/* Playhead */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-destructive z-10"
            style={{ left: `${(currentTime / duration) * 100}%` }}
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3 h-3 bg-destructive rounded-full"></div>
          </div>
        </div>

        {/* Time markers */}
        <div className="flex justify-between text-xs text-muted-foreground font-mono">
          <span>00:00:00:00</span>
          <span>01:00:00:00</span>
          <span>02:00:00:00</span>
          <span>03:00:00:00</span>
          <span>04:00:00:00</span>
          <span>05:20:00:00</span>
        </div>
      </div>

      {/* Playback Controls */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => onSeek(Math.max(0, currentTime - 5))}>
            <SkipBack className="w-4 h-4" />
          </Button>
          <Button variant="default" size="icon" onClick={onPlayPause}>
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onSeek(Math.min(duration, currentTime + 5))}>
            <SkipForward className="w-4 h-4" />
          </Button>
        </div>

        {/* Timecode Display */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono font-semibold min-w-[110px]">
            {formatTime(currentTime)}
          </span>
          <span className="text-sm text-muted-foreground">/</span>
          <span className="text-sm font-mono text-muted-foreground">
            {formatTime(duration)}
          </span>
        </div>

        {/* Playback Speed */}
        <select className="text-sm bg-secondary rounded px-2 py-1 border-0 outline-none" defaultValue="1.0x">
          <option>0.5x</option>
          <option>1.0x</option>
          <option>1.5x</option>
          <option>2.0x</option>
        </select>

        <div className="flex-1"></div>

        {/* Volume Control */}
        <div className="flex items-center gap-2">
          <Volume2 className="w-4 h-4 text-muted-foreground" />
          <Slider
            value={[volume]}
            onValueChange={(v) => setVolume(v[0])}
            max={100}
            step={1}
            className="w-24"
          />
          <span className="text-xs text-muted-foreground w-8">{volume}%</span>
        </div>

        {/* Fullscreen */}
        <Button variant="ghost" size="icon" onClick={() => {
          const el = document.querySelector('[data-timeline-player]');
          if (el) {
            if (document.fullscreenElement) {
              document.exitFullscreen();
            } else {
              (el as HTMLElement).requestFullscreen().catch(() => toast.info('Fullscreen not supported'));
            }
          }
        }}>
          <Maximize className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
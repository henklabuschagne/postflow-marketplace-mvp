import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Slider } from '../ui/slider';
import { toast } from 'sonner';
import { 
  Play, 
  Pause, 
  SkipBack, 
  SkipForward,
  Maximize2,
  GitCompare,
  SplitSquareHorizontal,
  Layers,
  Info,
  Clock,
  User,
  Download,
  X,
  Film
} from 'lucide-react';

interface Version {
  id: string;
  versionNumber: number;
  fileName: string;
  uploadedBy: string;
  uploadedAt: string;
  duration: string;
  resolution: string;
  codec: string;
  notes?: string;
}

interface VisualVersionComparisonProps {
  versionA: Version;
  versionB: Version;
  onClose: () => void;
}

type ComparisonMode = 'split' | 'wipe' | 'toggle';

export function VisualVersionComparison({ versionA, versionB, onClose }: VisualVersionComparisonProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('split');
  const [wipePosition, setWipePosition] = useState(50);
  const [showingVersion, setShowingVersion] = useState<'A' | 'B'>('A');
  
  const duration = 320; // Mock duration in seconds

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const frames = Math.floor((seconds % 1) * 24);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
  };

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const skipBackward = () => {
    setCurrentTime(Math.max(0, currentTime - 1));
  };

  const skipForward = () => {
    setCurrentTime(Math.min(duration, currentTime + 1));
  };

  const handleWipeChange = (value: number[]) => {
    setWipePosition(value[0]);
  };

  const toggleVersion = () => {
    setShowingVersion(showingVersion === 'A' ? 'B' : 'A');
  };

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <GitCompare className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Version Comparison</h2>
          </div>
          
          {/* Version Info */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 rounded-lg">
              <Badge variant="secondary" className="bg-blue-600 text-white">A</Badge>
              <span className="font-mono text-sm font-semibold">v{versionA.versionNumber}</span>
            </div>
            <span className="text-muted-foreground">vs</span>
            <div className="flex items-center gap-2 px-3 py-1.5 bg-purple-500/10 border border-purple-500/30 rounded-lg">
              <Badge variant="secondary" className="bg-purple-600 text-white">B</Badge>
              <span className="font-mono text-sm font-semibold">v{versionB.versionNumber}</span>
            </div>
          </div>
        </div>

        {/* Comparison Mode Selector */}
        <div className="flex items-center gap-2">
          <Button
            variant={comparisonMode === 'split' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setComparisonMode('split')}
          >
            <SplitSquareHorizontal className="w-4 h-4 mr-2" />
            Split View
          </Button>
          <Button
            variant={comparisonMode === 'wipe' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setComparisonMode('wipe')}
          >
            <Layers className="w-4 h-4 mr-2" />
            Wipe
          </Button>
          <Button
            variant={comparisonMode === 'toggle' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setComparisonMode('toggle')}
          >
            A/B Toggle
          </Button>
          
          <div className="w-px h-6 bg-border mx-2"></div>
          
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Video Comparison Area */}
      <div className="flex-1 bg-black relative overflow-hidden" data-visual-comparison>
        {/* Split View */}
        {comparisonMode === 'split' && (
          <div className="grid grid-cols-2 gap-px h-full">
            {/* Version A */}
            <div className="relative bg-gray-900 flex items-center justify-center">
              <div className="absolute top-4 left-4 z-10">
                <Badge className="bg-blue-600 text-white px-3 py-1">Version A (v{versionA.versionNumber})</Badge>
              </div>
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center text-gray-600">
                  <Film className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player A</p>
                  <p className="text-xs">{versionA.fileName}</p>
                </div>
              </div>
            </div>

            {/* Version B */}
            <div className="relative bg-gray-900 flex items-center justify-center">
              <div className="absolute top-4 left-4 z-10">
                <Badge className="bg-purple-600 text-white px-3 py-1">Version B (v{versionB.versionNumber})</Badge>
              </div>
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-center text-gray-600">
                  <Film className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player B</p>
                  <p className="text-xs">{versionB.fileName}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Wipe View */}
        {comparisonMode === 'wipe' && (
          <div className="relative h-full">
            {/* Version A (background) */}
            <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
              <div className="text-center text-gray-600">
                <Film className="w-16 h-16 mx-auto mb-2" />
                <p className="text-sm">Video Player A</p>
                <p className="text-xs">{versionA.fileName}</p>
              </div>
            </div>

            {/* Version B (foreground with clip-path) */}
            <div 
              className="absolute inset-0 bg-gray-800 flex items-center justify-center"
              style={{ 
                clipPath: `inset(0 ${100 - wipePosition}% 0 0)`,
                transition: 'clip-path 0.1s ease'
              }}
            >
              <div className="text-center text-gray-500">
                <Film className="w-16 h-16 mx-auto mb-2" />
                <p className="text-sm">Video Player B</p>
                <p className="text-xs">{versionB.fileName}</p>
              </div>
            </div>

            {/* Wipe Line */}
            <div 
              className="absolute top-0 bottom-0 w-0.5 bg-white shadow-lg z-10"
              style={{ left: `${wipePosition}%` }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-xl">
                <Layers className="w-4 h-4 text-gray-900" />
              </div>
            </div>

            {/* Wipe Slider */}
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-96">
              <Slider
                value={[wipePosition]}
                onValueChange={handleWipeChange}
                min={0}
                max={100}
                step={1}
                className="cursor-ew-resize"
              />
            </div>

            {/* Version Labels */}
            <div className="absolute top-4 left-4 z-10">
              <Badge className="bg-blue-600 text-white px-3 py-1">Version A</Badge>
            </div>
            <div className="absolute top-4 right-4 z-10">
              <Badge className="bg-purple-600 text-white px-3 py-1">Version B</Badge>
            </div>
          </div>
        )}

        {/* Toggle View */}
        {comparisonMode === 'toggle' && (
          <div className="relative h-full">
            {showingVersion === 'A' ? (
              <div className="absolute inset-0 bg-gray-900 flex items-center justify-center">
                <div className="text-center text-gray-600">
                  <Film className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player A</p>
                  <p className="text-xs">{versionA.fileName}</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
                <div className="text-center text-gray-500">
                  <Film className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player B</p>
                  <p className="text-xs">{versionB.fileName}</p>
                </div>
              </div>
            )}

            {/* Current Version Badge */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
              <Badge 
                className={`px-4 py-2 text-white ${
                  showingVersion === 'A' ? 'bg-blue-600' : 'bg-purple-600'
                }`}
              >
                Showing: Version {showingVersion} (v{showingVersion === 'A' ? versionA.versionNumber : versionB.versionNumber})
              </Badge>
            </div>

            {/* Toggle Button */}
            <div className="absolute bottom-24 left-1/2 -translate-x-1/2 z-10">
              <Button 
                size="lg"
                onClick={toggleVersion}
                className="px-8 py-6 text-lg"
              >
                Toggle to Version {showingVersion === 'A' ? 'B' : 'A'}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Playback Controls */}
      <div className="bg-card border-t border-border p-4">
        {/* Timeline */}
        <div className="mb-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span className="font-mono">{formatTime(currentTime)}</span>
            <span className="font-mono">{formatTime(duration)}</span>
          </div>
          <Slider
            value={[currentTime]}
            onValueChange={(value) => setCurrentTime(value[0])}
            min={0}
            max={duration}
            step={1/24}
            className="cursor-pointer"
          />
        </div>

        {/* Controls */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={skipBackward}>
              <SkipBack className="w-4 h-4" />
            </Button>
            <Button variant="default" size="sm" onClick={togglePlayPause}>
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </Button>
            <Button variant="outline" size="sm" onClick={skipForward}>
              <SkipForward className="w-4 h-4" />
            </Button>
          </div>

          <div className="text-sm text-muted-foreground">
            Playback synchronized across both versions
          </div>

          <Button variant="outline" size="sm" onClick={() => {
            const el = document.querySelector('[data-visual-comparison]');
            if (el) {
              if (document.fullscreenElement) {
                document.exitFullscreen();
              } else {
                (el as HTMLElement).requestFullscreen().catch(() => toast.info('Fullscreen not supported'));
              }
            }
          }}>
            <Maximize2 className="w-4 h-4 mr-2" />
            Fullscreen
          </Button>
        </div>
      </div>

      {/* Version Details Sidebar */}
      <div className="absolute right-0 top-16 bottom-0 w-80 bg-card border-l border-border overflow-y-auto">
        <div className="p-4 space-y-6">
          {/* Version A Details */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-blue-600 text-white">A</Badge>
              <h3 className="font-bold">Version {versionA.versionNumber}</h3>
            </div>
            <Card className="p-4 space-y-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">File Name</div>
                <div className="text-sm font-mono">{versionA.fileName}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Uploaded By</div>
                <div className="text-sm flex items-center gap-2">
                  <User className="w-3 h-3" />
                  {versionA.uploadedBy}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Upload Date</div>
                <div className="text-sm flex items-center gap-2">
                  <Clock className="w-3 h-3" />
                  {versionA.uploadedAt}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                <div>
                  <div className="text-xs text-muted-foreground">Duration</div>
                  <div className="text-sm font-semibold">{versionA.duration}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Resolution</div>
                  <div className="text-sm font-semibold">{versionA.resolution}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Codec</div>
                  <div className="text-sm font-semibold">{versionA.codec}</div>
                </div>
              </div>
              {versionA.notes && (
                <div className="pt-2 border-t border-border">
                  <div className="text-xs text-muted-foreground mb-1">Notes</div>
                  <div className="text-sm">{versionA.notes}</div>
                </div>
              )}
            </Card>
          </div>

          {/* Version B Details */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-purple-600 text-white">B</Badge>
              <h3 className="font-bold">Version {versionB.versionNumber}</h3>
            </div>
            <Card className="p-4 space-y-3">
              <div>
                <div className="text-xs text-muted-foreground mb-1">File Name</div>
                <div className="text-sm font-mono">{versionB.fileName}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Uploaded By</div>
                <div className="text-sm flex items-center gap-2">
                  <User className="w-3 h-3" />
                  {versionB.uploadedBy}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground mb-1">Upload Date</div>
                <div className="text-sm flex items-center gap-2">
                  <Clock className="w-3 h-3" />
                  {versionB.uploadedAt}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
                <div>
                  <div className="text-xs text-muted-foreground">Duration</div>
                  <div className="text-sm font-semibold">{versionB.duration}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Resolution</div>
                  <div className="text-sm font-semibold">{versionB.resolution}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Codec</div>
                  <div className="text-sm font-semibold">{versionB.codec}</div>
                </div>
              </div>
              {versionB.notes && (
                <div className="pt-2 border-t border-border">
                  <div className="text-xs text-muted-foreground mb-1">Notes</div>
                  <div className="text-sm">{versionB.notes}</div>
                </div>
              )}
            </Card>
          </div>

          {/* Change Detection */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-yellow-500" />
              <h3 className="font-bold">Detected Differences</h3>
            </div>
            <Card className="p-4 space-y-2">
              <div className="flex items-start gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-500 mt-1.5 flex-shrink-0"></div>
                <div>
                  <div className="font-medium">Resolution changed</div>
                  <div className="text-xs text-muted-foreground">
                    {versionA.resolution} → {versionB.resolution}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2 text-sm">
                <div className="w-2 h-2 rounded-full bg-yellow-500 mt-1.5 flex-shrink-0"></div>
                <div>
                  <div className="font-medium">Codec changed</div>
                  <div className="text-xs text-muted-foreground">
                    {versionA.codec} → {versionB.codec}
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
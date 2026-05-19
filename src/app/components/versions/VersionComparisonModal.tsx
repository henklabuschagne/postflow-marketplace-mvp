import { useState, useRef, useCallback } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import {
  X,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Maximize2,
  Volume2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Download,
  Share2,
  MessageSquare,
  GitCompare,
  ChevronDown,
  ChevronUp,
  Info,
} from 'lucide-react';
import { getFileVersions, type FileVersion } from '../../lib/fileVersionsMockData';
import { toast } from 'sonner';
import { useAppStore } from '../../hooks/useAppStore';

interface VersionComparisonModalProps {
  onClose: () => void;
  initialVersionA?: FileVersion;
  initialVersionB?: FileVersion;
}

export function VersionComparisonModal({
  onClose,
  initialVersionA,
  initialVersionB,
}: VersionComparisonModalProps) {
  const versions = getFileVersions();
  const [versionA, setVersionA] = useState<FileVersion>(initialVersionA || versions[0]);
  const [versionB, setVersionB] = useState<FileVersion>(initialVersionB || versions[1]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showVersionADropdown, setShowVersionADropdown] = useState(false);
  const [showVersionBDropdown, setShowVersionBDropdown] = useState(false);
  const [showChanges, setShowChanges] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { actions } = useAppStore('notifications');

  const toggleFullscreen = useCallback(() => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      containerRef.current.requestFullscreen().catch(() => {
        toast.info('Fullscreen not supported in this context');
      });
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted(m => !m);
    toast.info(isMuted ? 'Unmuted' : 'Muted');
  }, [isMuted]);

  const skipBackward = useCallback(() => {
    toast.info('Skipped backward 10s');
  }, []);

  const skipForward = useCallback(() => {
    toast.info('Skipped forward 10s');
  }, []);

  const getStatusColor = (status: FileVersion['status']) => {
    switch (status) {
      case 'approved':
        return 'bg-green-500';
      case 'review':
        return 'bg-yellow-500';
      case 'rejected':
        return 'bg-red-500';
      case 'draft':
        return 'bg-gray-500';
    }
  };

  const getStatusIcon = (status: FileVersion['status']) => {
    switch (status) {
      case 'approved':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'review':
        return <Clock className="w-4 h-4" />;
      case 'rejected':
        return <XCircle className="w-4 h-4" />;
      case 'draft':
        return <FileText className="w-4 h-4" />;
    }
  };

  return (
    <div ref={containerRef} className="fixed inset-0 bg-black/90 z-50 flex flex-col">
      {/* Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GitCompare className="w-6 h-6 text-primary" />
            <div>
              <h2 className="text-xl font-bold">Version Comparison</h2>
              <p className="text-sm text-muted-foreground">
                Compare changes between versions side-by-side
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden flex">
        {/* Side by Side Video Viewers */}
        <div className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-auto">
          {/* Version A */}
          <div className="flex flex-col">
            <Card className="mb-4">
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowVersionADropdown(!showVersionADropdown)}
                    className="gap-2"
                  >
                    Version {versionA.versionNumber}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                  <Badge className={`${getStatusColor(versionA.status)} text-white`}>
                    {getStatusIcon(versionA.status)}
                    <span className="ml-1 capitalize">{versionA.status}</span>
                  </Badge>
                </div>

                {showVersionADropdown && (
                  <Card className="absolute z-10 mt-1 w-64 max-h-96 overflow-auto">
                    {versions.map((version) => (
                      <Button
                        key={version.id}
                        variant={version.id === versionA.id ? 'secondary' : 'ghost'}
                        className="w-full justify-start"
                        onClick={() => {
                          setVersionA(version);
                          setShowVersionADropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          {getStatusIcon(version.status)}
                          <span>Version {version.versionNumber}</span>
                        </div>
                      </Button>
                    ))}
                  </Card>
                )}

                <p className="text-sm text-muted-foreground truncate">{versionA.fileName}</p>
              </div>

              {/* Video Player Placeholder */}
              <div className="aspect-video bg-black flex items-center justify-center relative">
                <div className="text-white/50 text-center">
                  <Play className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player</p>
                  <p className="text-xs">{versionA.resolution}</p>
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black/50 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? (
                          <Pause className="w-5 h-5 text-white" />
                        ) : (
                          <Play className="w-5 h-5 text-white" />
                        )}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={skipBackward}>
                        <SkipBack className="w-5 h-5 text-white" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={skipForward}>
                        <SkipForward className="w-5 h-5 text-white" />
                      </Button>
                      <div className="flex-1 h-1 bg-white/20 rounded-full">
                        <div className="w-1/3 h-full bg-primary rounded-full"></div>
                      </div>
                      <span className="text-white text-xs">01:23 / {versionA.duration}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleMute}
                      >
                        <Volume2 className="w-5 h-5 text-white" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleFullscreen}
                      >
                        <Maximize2 className="w-5 h-5 text-white" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Version A Details */}
            <Card className="p-4">
              <h4 className="font-semibold mb-3">Version Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Uploaded by</span>
                  <span className="font-medium">{versionA.uploadedBy}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">
                    {new Date(versionA.uploadedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">File Size</span>
                  <span className="font-medium">{versionA.fileSize}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{versionA.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Codec</span>
                  <span className="font-medium">{versionA.codec}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Comments</span>
                  <span className="font-medium flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {versionA.comments}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-sm">Changes</h5>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowChanges(!showChanges)}
                  >
                    {showChanges ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                {showChanges && (
                  <ul className="space-y-1 text-sm">
                    {versionA.changes?.map((change, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span className="text-muted-foreground">{change}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast.success(`Downloading Version ${versionA.versionNumber}`)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast.success(`Share link copied for Version ${versionA.versionNumber}`)}
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </Card>
          </div>

          {/* Version B */}
          <div className="flex flex-col">
            <Card className="mb-4">
              <div className="p-4 border-b border-border">
                <div className="flex items-center justify-between mb-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowVersionBDropdown(!showVersionBDropdown)}
                    className="gap-2"
                  >
                    Version {versionB.versionNumber}
                    <ChevronDown className="w-4 h-4" />
                  </Button>
                  <Badge className={`${getStatusColor(versionB.status)} text-white`}>
                    {getStatusIcon(versionB.status)}
                    <span className="ml-1 capitalize">{versionB.status}</span>
                  </Badge>
                </div>

                {showVersionBDropdown && (
                  <Card className="absolute z-10 mt-1 w-64 max-h-96 overflow-auto">
                    {versions.map((version) => (
                      <Button
                        key={version.id}
                        variant={version.id === versionB.id ? 'secondary' : 'ghost'}
                        className="w-full justify-start"
                        onClick={() => {
                          setVersionB(version);
                          setShowVersionBDropdown(false);
                        }}
                      >
                        <div className="flex items-center gap-2">
                          {getStatusIcon(version.status)}
                          <span>Version {version.versionNumber}</span>
                        </div>
                      </Button>
                    ))}
                  </Card>
                )}

                <p className="text-sm text-muted-foreground truncate">{versionB.fileName}</p>
              </div>

              {/* Video Player Placeholder */}
              <div className="aspect-video bg-black flex items-center justify-center relative">
                <div className="text-white/50 text-center">
                  <Play className="w-16 h-16 mx-auto mb-2" />
                  <p className="text-sm">Video Player</p>
                  <p className="text-xs">{versionB.resolution}</p>
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="bg-black/50 backdrop-blur-sm rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsPlaying(!isPlaying)}
                      >
                        {isPlaying ? (
                          <Pause className="w-5 h-5 text-white" />
                        ) : (
                          <Play className="w-5 h-5 text-white" />
                        )}
                      </Button>
                      <Button variant="ghost" size="sm" onClick={skipBackward}>
                        <SkipBack className="w-5 h-5 text-white" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={skipForward}>
                        <SkipForward className="w-5 h-5 text-white" />
                      </Button>
                      <div className="flex-1 h-1 bg-white/20 rounded-full">
                        <div className="w-1/3 h-full bg-primary rounded-full"></div>
                      </div>
                      <span className="text-white text-xs">01:23 / {versionB.duration}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleMute}
                      >
                        <Volume2 className="w-5 h-5 text-white" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={toggleFullscreen}
                      >
                        <Maximize2 className="w-5 h-5 text-white" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Version B Details */}
            <Card className="p-4">
              <h4 className="font-semibold mb-3">Version Details</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Uploaded by</span>
                  <span className="font-medium">{versionB.uploadedBy}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Date</span>
                  <span className="font-medium">
                    {new Date(versionB.uploadedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">File Size</span>
                  <span className="font-medium">{versionB.fileSize}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Duration</span>
                  <span className="font-medium">{versionB.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Codec</span>
                  <span className="font-medium">{versionB.codec}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Comments</span>
                  <span className="font-medium flex items-center gap-1">
                    <MessageSquare className="w-3 h-3" />
                    {versionB.comments}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border">
                <div className="flex items-center justify-between mb-2">
                  <h5 className="font-semibold text-sm">Changes</h5>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowChanges(!showChanges)}
                  >
                    {showChanges ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                {showChanges && (
                  <ul className="space-y-1 text-sm">
                    {versionB.changes?.map((change, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        <span className="text-muted-foreground">{change}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast.success(`Downloading Version ${versionB.versionNumber}`)}
                >
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast.success(`Share link copied for Version ${versionB.versionNumber}`)}
                >
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </Card>
          </div>
        </div>

        {/* Comparison Info Sidebar */}
        <div className="w-80 border-l border-border bg-card p-4 overflow-auto">
          <h3 className="font-semibold mb-4">Comparison Summary</h3>

          <Card className="p-4 mb-4 bg-blue-500/10 border-blue-500/20">
            <div className="flex items-start gap-2">
              <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium mb-1">Synced Playback</p>
                <p className="text-muted-foreground">
                  Both versions play in sync for easy comparison
                </p>
              </div>
            </div>
          </Card>

          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold mb-2">Duration Difference</h4>
              <p className="text-2xl font-bold">
                {Math.abs(
                  parseInt(versionA.duration?.split(':')[1] || '0') -
                    parseInt(versionB.duration?.split(':')[1] || '0')
                )}{' '}
                sec
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Size Difference</h4>
              <p className="text-2xl font-bold">
                {(
                  parseFloat(versionA.fileSize) - parseFloat(versionB.fileSize)
                ).toFixed(1)}{' '}
                GB
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">Status Changes</h4>
              <div className="flex items-center gap-2">
                <Badge className={`${getStatusColor(versionB.status)} text-white`}>
                  {versionB.status}
                </Badge>
                <span className="text-muted-foreground">→</span>
                <Badge className={`${getStatusColor(versionA.status)} text-white`}>
                  {versionA.status}
                </Badge>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold mb-2">All Changes</h4>
              <div className="space-y-3">
                {versionA.changes?.map((change, index) => (
                  <div key={index} className="text-sm">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                      <span className="text-muted-foreground">{change}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2">
            <Button className="w-full" onClick={async () => {
              await actions.addNotification({
                type: 'approval',
                title: `Version ${versionA.versionNumber} approved`,
                message: `Version ${versionA.versionNumber} has been approved from comparison view`,
                isImportant: true,
              });
              toast.success(`Version ${versionA.versionNumber} approved`);
            }}>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Approve Version {versionA.versionNumber}
            </Button>
            <Button variant="outline" className="w-full" onClick={async () => {
              await actions.addNotification({
                type: 'approval',
                title: `Changes requested on Version ${versionA.versionNumber}`,
                message: `Changes were requested on Version ${versionA.versionNumber} from comparison view`,
                isImportant: true,
              });
              toast('Changes requested', { description: 'The author will be notified.' });
            }}>
              <XCircle className="w-4 h-4 mr-2" />
              Request Changes
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
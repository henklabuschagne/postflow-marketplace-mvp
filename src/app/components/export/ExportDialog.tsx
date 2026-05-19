import { useState } from 'react';
import { 
  FileText, 
  Download, 
  Calendar,
  Users,
  Filter,
  FileSpreadsheet,
  FileCheck,
  CheckSquare,
  MessageSquare,
  Bookmark,
  ClipboardList,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { toast } from 'sonner';
import type { ExportFormat, ExportScope, ExportOptions, ExportItem } from '../../types/export.types';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { formatTimecode } from '../../lib/timelineMockData';

interface ExportDialogProps {
  isOpen?: boolean;
  onClose: () => void;
  items?: ExportItem[];
  currentWorkflow?: string;
  currentVersion?: string;
  projectName?: string;
  projectId?: string;
  deliverableId?: string;
  timelineData?: any; // Legacy prop — ignored; reads from store now
}

export function ExportDialog({ 
  isOpen = true, 
  onClose, 
  items: itemsProp,
  currentWorkflow,
  currentVersion,
  projectName = 'PostFlow Project',
  projectId,
  deliverableId,
}: ExportDialogProps) {
  const { user } = useAuth();
  const { timelineData, actions } = useAppStore('timelineData', 'exportJobs');

  // Build items from store timelineData if no items prop provided
  const items: ExportItem[] = itemsProp ?? [
    ...timelineData.comments.map(c => ({
      id: c.id,
      type: 'comment' as const,
      timecode: formatTimecode(c.timecode, timelineData.fps),
      timeInSeconds: c.timecode,
      content: c.content,
      author: c.userName,
      workflow: c.workflowType,
      resolved: c.resolved,
      createdAt: new Date(c.timestamp),
      metadata: { priority: c.priority },
    })),
    ...timelineData.markers.map(m => ({
      id: m.id,
      type: 'marker' as const,
      timecode: formatTimecode(m.timecode, timelineData.fps),
      timeInSeconds: m.timecode,
      content: m.label + (m.description ? ` — ${m.description}` : ''),
      author: m.createdBy,
      workflow: m.workflowType,
      resolved: false,
      createdAt: new Date(m.createdAt),
      metadata: { markerType: m.type, color: m.color },
    })),
  ];

  const [format, setFormat] = useState<ExportFormat>('csv');
  const [scope, setScope] = useState<ExportScope>('all-workflows');
  const [includeComments, setIncludeComments] = useState(true);
  const [includeMarkers, setIncludeMarkers] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(true);
  const [includeTasks, setIncludeTasks] = useState(true);
  const [includeApprovals, setIncludeApprovals] = useState(true);
  const [includeResolved, setIncludeResolved] = useState(true);
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Calculate statistics
  const stats = {
    total: items.length,
    comments: items.filter(i => i.type === 'comment').length,
    markers: items.filter(i => i.type === 'marker').length,
    notes: items.filter(i => i.type === 'note').length,
    tasks: items.filter(i => i.type === 'task').length,
    approvals: items.filter(i => i.type === 'approval').length,
    resolved: items.filter(i => i.resolved).length,
    unresolved: items.filter(i => !i.resolved).length,
  };

  const handleExport = async () => {
    setIsExporting(true);
    
    const exportOptions: ExportOptions = {
      format,
      scope,
      includeComments,
      includeMarkers,
      includeNotes,
      includeTasks,
      includeApprovals,
      includeResolved,
      includeMetadata,
    };

    try {
      // Phase 8: Route through API layer instead of calling exportService directly
      const result = await actions.createExportJob(
        projectId || deliverableId || '',
        items,
        exportOptions,
        user?.name || 'Current User',
      );
      
      if (result.success) {
        const job = result.data;
        if (job.status === 'completed') {
          toast.success(`Successfully exported ${job.itemCount} items`, {
            description: `File: ${job.filename}`,
          });
        } else if (job.status === 'failed') {
          toast.error('Export failed', {
            description: job.error || 'Unknown error occurred',
          });
        }
        onClose();
      } else {
        toast.error('Export failed', {
          description: !result.success && result.error ? result.error.message : 'Unknown error occurred',
        });
      }
    } catch (error) {
      toast.error('Export failed', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const formatOptions = [
    {
      value: 'edl' as ExportFormat,
      label: 'EDL (Edit Decision List)',
      description: 'For editing software like Premiere Pro, Final Cut Pro, DaVinci Resolve',
      icon: FileCheck,
      recommended: items.some(i => i.timeInSeconds !== undefined),
    },
    {
      value: 'csv' as ExportFormat,
      label: 'CSV / Excel',
      description: 'Spreadsheet format compatible with Excel, Google Sheets, Numbers',
      icon: FileSpreadsheet,
      recommended: true,
    },
    {
      value: 'pdf' as ExportFormat,
      label: 'PDF Report',
      description: 'Formatted document for viewing and printing',
      icon: FileText,
      recommended: false,
    },
  ];

  const selectedFormatOption = formatOptions.find(f => f.value === format);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Download className="w-5 h-5" />
            Export Comments, Markers & Notes
          </DialogTitle>
          <DialogDescription>
            Export {projectName} annotations to various formats for use in editing software or documentation
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Statistics Overview */}
          <Card className="p-4 bg-accent/50">
            <h3 className="font-semibold mb-3 text-sm">Available Items</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-primary">{stats.total}</div>
                <div className="text-xs text-muted-foreground">Total Items</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{stats.resolved}</div>
                <div className="text-xs text-muted-foreground">Resolved</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-amber-600">{stats.unresolved}</div>
                <div className="text-xs text-muted-foreground">Unresolved</div>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-2 mt-4">
              <div className="text-center">
                <div className="font-semibold text-blue-600">{stats.comments}</div>
                <div className="text-xs text-muted-foreground">Comments</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-yellow-600">{stats.markers}</div>
                <div className="text-xs text-muted-foreground">Markers</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-purple-600">{stats.notes}</div>
                <div className="text-xs text-muted-foreground">Notes</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-green-600">{stats.tasks}</div>
                <div className="text-xs text-muted-foreground">Tasks</div>
              </div>
              <div className="text-center">
                <div className="font-semibold text-pink-600">{stats.approvals}</div>
                <div className="text-xs text-muted-foreground">Approvals</div>
              </div>
            </div>
          </Card>

          {/* Export Format */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Export Format</Label>
            <div className="grid grid-cols-1 gap-3">
              {formatOptions.map(option => {
                const Icon = option.icon;
                const isSelected = format === option.value;
                
                return (
                  <Card
                    key={option.value}
                    className={`p-4 cursor-pointer transition-all ${
                      isSelected 
                        ? 'ring-2 ring-primary bg-primary/5' 
                        : 'hover:bg-accent/50'
                    }`}
                    onClick={() => setFormat(option.value)}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        isSelected ? 'bg-primary text-primary-foreground' : 'bg-accent'
                      }`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-semibold">{option.label}</h4>
                          {option.recommended && (
                            <Badge variant="outline" className="text-xs">Recommended</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{option.description}</p>
                      </div>
                      {isSelected && (
                        <CheckCircle2 className="w-5 h-5 text-primary" />
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>

          <Separator />

          {/* Export Scope */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Export Scope</Label>
            <Select value={scope} onValueChange={(value) => setScope(value as ExportScope)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-workflows">All Workflows</SelectItem>
                {currentWorkflow && (
                  <SelectItem value="current-workflow">Current Workflow Only ({currentWorkflow})</SelectItem>
                )}
                <SelectItem value="all-versions">All Versions</SelectItem>
                {currentVersion && (
                  <SelectItem value="current-version">Current Version Only ({currentVersion})</SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <Separator />

          {/* Include Options */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Include in Export</Label>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                <div className="flex items-center gap-3">
                  <MessageSquare className="w-4 h-4 text-blue-600" />
                  <div>
                    <div className="font-medium text-sm">Comments</div>
                    <div className="text-xs text-muted-foreground">{stats.comments} available</div>
                  </div>
                </div>
                <Checkbox 
                  checked={includeComments} 
                  onCheckedChange={(checked) => setIncludeComments(checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                <div className="flex items-center gap-3">
                  <Bookmark className="w-4 h-4 text-yellow-600" />
                  <div>
                    <div className="font-medium text-sm">Markers</div>
                    <div className="text-xs text-muted-foreground">{stats.markers} available</div>
                  </div>
                </div>
                <Checkbox 
                  checked={includeMarkers} 
                  onCheckedChange={(checked) => setIncludeMarkers(checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-purple-600" />
                  <div>
                    <div className="font-medium text-sm">Notes</div>
                    <div className="text-xs text-muted-foreground">{stats.notes} available</div>
                  </div>
                </div>
                <Checkbox 
                  checked={includeNotes} 
                  onCheckedChange={(checked) => setIncludeNotes(checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                <div className="flex items-center gap-3">
                  <ClipboardList className="w-4 h-4 text-green-600" />
                  <div>
                    <div className="font-medium text-sm">Tasks</div>
                    <div className="text-xs text-muted-foreground">{stats.tasks} available</div>
                  </div>
                </div>
                <Checkbox 
                  checked={includeTasks} 
                  onCheckedChange={(checked) => setIncludeTasks(checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                <div className="flex items-center gap-3">
                  <CheckSquare className="w-4 h-4 text-pink-600" />
                  <div>
                    <div className="font-medium text-sm">Approvals</div>
                    <div className="text-xs text-muted-foreground">{stats.approvals} available</div>
                  </div>
                </div>
                <Checkbox 
                  checked={includeApprovals} 
                  onCheckedChange={(checked) => setIncludeApprovals(checked as boolean)}
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Additional Options */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Additional Options</Label>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <Label htmlFor="resolved" className="cursor-pointer">Include resolved items</Label>
                </div>
                <Checkbox 
                  id="resolved"
                  checked={includeResolved} 
                  onCheckedChange={(checked) => setIncludeResolved(checked as boolean)}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <Label htmlFor="metadata" className="cursor-pointer">Include metadata (author, timestamps, replies)</Label>
                </div>
                <Checkbox 
                  id="metadata"
                  checked={includeMetadata} 
                  onCheckedChange={(checked) => setIncludeMetadata(checked as boolean)}
                />
              </div>
            </div>
          </div>

          {/* Format-specific info */}
          {selectedFormatOption && (
            <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
              <div className="flex gap-2">
                <div className="text-blue-600 dark:text-blue-400 mt-0.5">
                  <selectedFormatOption.icon className="w-4 h-4" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-sm text-blue-900 dark:text-blue-100 mb-1">
                    About {selectedFormatOption.label}
                  </h4>
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    {format === 'edl' && 'EDL files include timecode information and can be imported directly into professional editing software. Comments and markers will be preserved with exact frame accuracy.'}
                    {format === 'csv' && 'CSV files can be opened in spreadsheet applications for further analysis, filtering, and organization. Perfect for project management and reporting.'}
                    {format === 'pdf' && 'PDF reports provide a formatted, printable document with all annotations organized chronologically. Ideal for client deliverables and archiving.'}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between pt-4 border-t">
          <Button variant="ghost" onClick={onClose} disabled={isExporting}>
            Cancel
          </Button>
          <Button 
            onClick={handleExport} 
            disabled={isExporting}
            className="gap-2"
          >
            {isExporting ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export {format.toUpperCase()}
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
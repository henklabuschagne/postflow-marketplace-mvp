/**
 * Phase 8: Delivery Tracking View
 *
 * Shows delivery packages for a project/deliverable with status, QC results,
 * and manifest generation. Used in project detail views.
 */

import { useState } from 'react';
import {
  Package,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Truck,
  FileJson,
  Trash2,
  Shield,
  ChevronDown,
  ChevronRight,
  Film,
  Music,
  Subtitles,
  FileText,
  BarChart3,
} from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'sonner@2.0.3';
import type {
  DeliveryPackage,
  DeliveryPackageStatus,
  DeliveryAsset,
  DeliveryAssetType,
  QCCheck,
  QCCheckStatus,
  DeliverySpec,
  CreateDeliveryPackageRequest,
  AddDeliveryAssetRequest,
} from '../../types/export.types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';

// ─── Status Helpers ─────────────────────────────────────────────────

function getStatusColor(status: DeliveryPackageStatus): string {
  switch (status) {
    case 'draft': return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300';
    case 'assembling': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400';
    case 'validating': return 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400';
    case 'qc-failed': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
    case 'qc-passed': return 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400';
    case 'delivering': return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400';
    case 'delivered': return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400';
    case 'rejected': return 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
  }
}

function getStatusLabel(status: DeliveryPackageStatus): string {
  switch (status) {
    case 'draft': return 'Draft';
    case 'assembling': return 'Assembling';
    case 'validating': return 'Validating';
    case 'qc-failed': return 'QC Failed';
    case 'qc-passed': return 'QC Passed';
    case 'delivering': return 'Delivering';
    case 'delivered': return 'Delivered';
    case 'rejected': return 'Rejected';
  }
}

function getAssetIcon(type: DeliveryAssetType) {
  switch (type) {
    case 'video': return Film;
    case 'audio': return Music;
    case 'subtitle': case 'caption': return Subtitles;
    case 'metadata': return FileJson;
    case 'qc-report': return FileText;
  }
}

function getQCStatusIcon(status: QCCheckStatus) {
  switch (status) {
    case 'passed': return <CheckCircle2 className="w-4 h-4 text-green-600" />;
    case 'failed': return <XCircle className="w-4 h-4 text-red-600" />;
    case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-600" />;
    case 'pending': return <Clock className="w-4 h-4 text-gray-400" />;
    case 'skipped': return <span className="w-4 h-4 text-gray-300">—</span>;
  }
}

function getSpecLabel(spec: DeliverySpec): string {
  switch (spec) {
    case 'netflix': return 'Netflix';
    case 'apple': return 'Apple TV+';
    case 'amazon': return 'Amazon Prime';
    case 'disney': return 'Disney+';
    case 'generic': return 'Generic';
  }
}

// ─── Props ──────────────────────────────────────────────────────────

interface DeliveryTrackingViewProps {
  projectId: string;
  deliverableId?: string;
}

// ─── Component ──────────────────────────────────────────────────────

export function DeliveryTrackingView({ projectId, deliverableId }: DeliveryTrackingViewProps) {
  const { reads, actions } = useAppStore('deliveryPackages');
  const { user } = useAuth();
  const [expandedPackages, setExpandedPackages] = useState<Set<string>>(new Set());
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showAddAssetDialog, setShowAddAssetDialog] = useState<string | null>(null);

  const packages = deliverableId
    ? reads.getDeliveryPackagesForDeliverable(deliverableId)
    : reads.getDeliveryPackagesForProject(projectId);

  const toggleExpand = (id: string) => {
    setExpandedPackages(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleValidate = async (packageId: string) => {
    const result = await actions.validateDeliveryPackage(packageId, user?.name || 'System');
    if (result.success) {
      const report = result.data;
      toast.success(`QC ${report.overallStatus === 'passed' ? 'Passed' : report.overallStatus === 'partial' ? 'Passed with Warnings' : 'Failed'}`, {
        description: `${report.checks.filter(c => c.status === 'passed').length}/${report.checks.length} checks passed`,
      });
    }
  };

  const handleGenerateManifest = async (packageId: string) => {
    const result = await actions.generateDeliveryManifest(packageId);
    if (result.success) {
      toast.success('Manifest generated', { description: `Spec: ${getSpecLabel(result.data.spec)}` });
    }
  };

  const handleDelete = async (packageId: string) => {
    const result = await actions.deleteDeliveryPackage(packageId);
    if (result.success) {
      toast.success('Delivery package deleted');
    }
  };

  const handleStatusChange = async (packageId: string, status: DeliveryPackageStatus) => {
    await actions.updateDeliveryPackage(packageId, { status });
    toast.success(`Status updated to ${getStatusLabel(status)}`);
  };

  if (packages.length === 0 && !showCreateDialog) {
    return (
      <Card className="p-8 text-center">
        <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h3 className="mb-2">No Delivery Packages</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Create a delivery package to assemble approved versions for OTT distribution.
        </p>
        <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Create Package
        </Button>
        {showCreateDialog && (
          <CreatePackageDialog
            projectId={projectId}
            deliverableId={deliverableId || ''}
            onClose={() => setShowCreateDialog(false)}
          />
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-4 w-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="w-5 h-5 text-primary" />
          <h3>Delivery Packages</h3>
          <Badge variant="outline">{packages.length}</Badge>
        </div>
        <Button size="sm" onClick={() => setShowCreateDialog(true)} className="gap-1">
          <Plus className="w-4 h-4" /> New Package
        </Button>
      </div>

      {packages.map(pkg => {
        const isExpanded = expandedPackages.has(pkg.id);
        return (
          <Card key={pkg.id} className="overflow-hidden">
            {/* Header */}
            <div
              className="flex items-center gap-3 p-4 cursor-pointer hover:bg-accent/30 transition-colors"
              onClick={() => toggleExpand(pkg.id)}
            >
              {isExpanded ? <ChevronDown className="w-4 h-4 shrink-0" /> : <ChevronRight className="w-4 h-4 shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="truncate">{pkg.name}</span>
                  <Badge className={`text-xs shrink-0 ${getStatusColor(pkg.status)}`}>{getStatusLabel(pkg.status)}</Badge>
                  <Badge variant="outline" className="text-xs shrink-0">{getSpecLabel(pkg.spec)}</Badge>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{pkg.assets.length} asset{pkg.assets.length !== 1 ? 's' : ''}</span>
                  <span>Created {new Date(pkg.createdAt).toLocaleDateString()}</span>
                  {pkg.targetDate && <span>Due {new Date(pkg.targetDate).toLocaleDateString()}</span>}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                {pkg.status === 'draft' || pkg.status === 'qc-failed' ? (
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => handleValidate(pkg.id)}>
                    <Shield className="w-3 h-3" /> QC
                  </Button>
                ) : null}
                {pkg.status === 'qc-passed' && !pkg.manifest && (
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => handleGenerateManifest(pkg.id)}>
                    <FileJson className="w-3 h-3" /> Manifest
                  </Button>
                )}
                {(pkg.status === 'qc-passed' || (pkg.manifest && pkg.status !== 'delivered')) && (
                  <Button size="sm" variant="outline" className="gap-1" onClick={() => handleStatusChange(pkg.id, 'delivering')}>
                    <Truck className="w-3 h-3" /> Deliver
                  </Button>
                )}
                {pkg.status === 'delivering' && (
                  <Button size="sm" className="gap-1" onClick={() => handleStatusChange(pkg.id, 'delivered')}>
                    <CheckCircle2 className="w-3 h-3" /> Mark Delivered
                  </Button>
                )}
              </div>
            </div>

            {/* Expanded Content */}
            {isExpanded && (
              <div className="border-t">
                {/* Assets */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm">Assets</h4>
                    <Button size="sm" variant="ghost" className="gap-1 h-7 text-xs" onClick={() => setShowAddAssetDialog(pkg.id)}>
                      <Plus className="w-3 h-3" /> Add Asset
                    </Button>
                  </div>
                  {pkg.assets.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No assets added yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {pkg.assets.map(asset => {
                        const AssetIcon = getAssetIcon(asset.assetType);
                        return (
                          <div key={asset.id} className="flex items-center gap-3 p-2 rounded-lg bg-accent/30 text-sm">
                            <AssetIcon className="w-4 h-4 shrink-0 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <div className="truncate">{asset.name}</div>
                              <div className="text-xs text-muted-foreground truncate">
                                {asset.assetType} {asset.versionLabel ? `• ${asset.versionLabel}` : ''} {asset.filePath ? `• ${asset.filePath}` : ''}
                              </div>
                            </div>
                            {asset.specs && Object.entries(asset.specs).length > 0 && (
                              <div className="flex gap-1 shrink-0">
                                {Object.entries(asset.specs).slice(0, 2).map(([k, v]) => (
                                  <Badge key={k} variant="outline" className="text-xs">{v}</Badge>
                                ))}
                              </div>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 w-6 p-0 shrink-0"
                              onClick={async () => {
                                await actions.removeDeliveryAsset(pkg.id, asset.id);
                                toast.success('Asset removed');
                              }}
                            >
                              <Trash2 className="w-3 h-3 text-destructive" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* QC Report */}
                {pkg.qcReport && (
                  <>
                    <Separator />
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-3">
                        <Shield className="w-4 h-4" />
                        <h4 className="text-sm">QC Report</h4>
                        <Badge className={`text-xs ${
                          pkg.qcReport.overallStatus === 'passed' ? 'bg-green-100 text-green-700' :
                          pkg.qcReport.overallStatus === 'failed' ? 'bg-red-100 text-red-700' :
                          pkg.qcReport.overallStatus === 'partial' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {pkg.qcReport.overallStatus.charAt(0).toUpperCase() + pkg.qcReport.overallStatus.slice(1)}
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        {pkg.qcReport.checks.map(check => (
                          <div key={check.id} className="flex items-start gap-2 text-sm">
                            {getQCStatusIcon(check.status)}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span>{check.name}</span>
                                <Badge variant="outline" className="text-xs">{check.category}</Badge>
                              </div>
                              {check.details && (
                                <div className="text-xs text-muted-foreground mt-0.5">{check.details}</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Manifest */}
                {pkg.manifest && (
                  <>
                    <Separator />
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <FileJson className="w-4 h-4" />
                        <h4 className="text-sm">Delivery Manifest</h4>
                        <Badge variant="outline" className="text-xs">{getSpecLabel(pkg.manifest.spec)}</Badge>
                      </div>
                      <pre className="text-xs bg-accent/50 p-3 rounded-lg overflow-x-auto max-h-40">
                        {JSON.stringify(pkg.manifest.metadata, null, 2)}
                      </pre>
                    </div>
                  </>
                )}

                {/* Actions */}
                <Separator />
                <div className="p-3 flex items-center justify-end gap-2 bg-accent/20">
                  <Button size="sm" variant="ghost" className="gap-1 text-destructive" onClick={() => handleDelete(pkg.id)}>
                    <Trash2 className="w-3 h-3" /> Delete
                  </Button>
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {showCreateDialog && (
        <CreatePackageDialog
          projectId={projectId}
          deliverableId={deliverableId || ''}
          onClose={() => setShowCreateDialog(false)}
        />
      )}

      {showAddAssetDialog && (
        <AddAssetDialog
          packageId={showAddAssetDialog}
          onClose={() => setShowAddAssetDialog(null)}
        />
      )}
    </div>
  );
}

// ─── Create Package Dialog ──────────────────────────────────────────

function CreatePackageDialog({ projectId, deliverableId, onClose }: { projectId: string; deliverableId: string; onClose: () => void }) {
  const { actions } = useAppStore('deliveryPackages');
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [spec, setSpec] = useState<DeliverySpec>('generic');
  const [description, setDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setIsCreating(true);
    const result = await actions.createDeliveryPackage({
      projectId,
      deliverableId,
      name: name.trim(),
      description: description.trim() || undefined,
      spec,
    }, user?.name || 'System');
    setIsCreating(false);
    if (result.success) {
      toast.success('Delivery package created', { description: result.data.name });
      onClose();
    } else {
      toast.error('Failed to create package', {
        description: !result.success && result.error ? result.error.message : 'Unknown error',
      });
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" /> New Delivery Package
          </DialogTitle>
          <DialogDescription>
            Create a package to assemble approved versions for OTT delivery.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Package Name *</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Netflix Master v1" />
          </div>
          <div className="space-y-2">
            <Label>Target Spec</Label>
            <Select value={spec} onValueChange={v => setSpec(v as DeliverySpec)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="netflix">Netflix</SelectItem>
                <SelectItem value="apple">Apple TV+</SelectItem>
                <SelectItem value="amazon">Amazon Prime</SelectItem>
                <SelectItem value="disney">Disney+</SelectItem>
                <SelectItem value="generic">Generic</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional notes..." rows={2} />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleCreate} disabled={!name.trim() || isCreating} className="gap-1">
            {isCreating ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Plus className="w-4 h-4" />}
            Create
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Add Asset Dialog ───────────────────────────────────────────────

function AddAssetDialog({ packageId, onClose }: { packageId: string; onClose: () => void }) {
  const { actions } = useAppStore('deliveryPackages');
  const { user } = useAuth();
  const [assetType, setAssetType] = useState<DeliveryAssetType>('video');
  const [name, setName] = useState('');
  const [filePath, setFilePath] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) return;
    setIsAdding(true);
    const result = await actions.addDeliveryAsset({
      packageId,
      assetType,
      name: name.trim(),
      filePath: filePath.trim() || `/media/${assetType}/${name.trim().replace(/\s+/g, '_').toLowerCase()}`,
    }, user?.name || 'System');
    setIsAdding(false);
    if (result.success) {
      toast.success('Asset added');
      onClose();
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add Delivery Asset</DialogTitle>
          <DialogDescription>Add an asset to the delivery package.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Asset Type</Label>
            <Select value={assetType} onValueChange={v => setAssetType(v as DeliveryAssetType)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="video">Video</SelectItem>
                <SelectItem value="audio">Audio</SelectItem>
                <SelectItem value="subtitle">Subtitle</SelectItem>
                <SelectItem value="caption">Caption</SelectItem>
                <SelectItem value="metadata">Metadata</SelectItem>
                <SelectItem value="qc-report">QC Report</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Asset Name *</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g., Main Video 4K HDR" />
          </div>
          <div className="space-y-2">
            <Label>File Path</Label>
            <Input value={filePath} onChange={e => setFilePath(e.target.value)} placeholder="/media/video/master_4k.mxf" />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button onClick={handleAdd} disabled={!name.trim() || isAdding} className="gap-1">
            {isAdding ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Plus className="w-4 h-4" />}
            Add Asset
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
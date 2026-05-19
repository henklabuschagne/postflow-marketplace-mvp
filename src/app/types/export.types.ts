export type ExportFormat = 'edl' | 'csv' | 'pdf';

export type ExportScope = 
  | 'current-workflow' 
  | 'all-workflows' 
  | 'current-version'
  | 'all-versions'
  | 'selected-items';

export interface ExportOptions {
  format: ExportFormat;
  scope: ExportScope;
  includeComments: boolean;
  includeMarkers: boolean;
  includeNotes: boolean;
  includeTasks: boolean;
  includeApprovals: boolean;
  includeResolved: boolean;
  includeMetadata: boolean;
  filterByWorkflow?: string[];
  filterByUser?: string[];
  filterByDateRange?: {
    start: Date;
    end: Date;
  };
}

export interface ExportItem {
  id: string;
  type: 'comment' | 'marker' | 'note' | 'task' | 'approval';
  timecode?: string;
  timeInSeconds?: number;
  content: string;
  author: string;
  authorRole?: string;
  workflow?: string;
  status?: string;
  resolved?: boolean;
  createdAt: Date;
  updatedAt?: Date;
  replies?: ExportItem[];
  metadata?: Record<string, any>;
}

export interface EDLEntry {
  eventNumber: number;
  reelName: string;
  trackType: 'V' | 'A' | 'AA';
  transitionType: 'C' | 'D' | 'W';
  sourceIn: string;
  sourceOut: string;
  recordIn: string;
  recordOut: string;
  comment?: string;
  marker?: string;
  clipName?: string;
}

export interface ExportResult {
  success: boolean;
  filename: string;
  format: ExportFormat;
  itemCount: number;
  blob?: Blob;
  error?: string;
}

// ─── Phase 8: Export Jobs ───────────────────────────────────────────

export type ExportJobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface ExportJob {
  id: string;
  projectId: string;
  deliverableId?: string;
  format: ExportFormat;
  scope: ExportScope;
  options: ExportOptions;
  status: ExportJobStatus;
  filename?: string;
  itemCount: number;
  fileSize?: number;
  createdAt: Date;
  completedAt?: Date;
  createdBy: string;
  error?: string;
  /** Stored as base64-encoded string for persistence (Blob can't be serialized) */
  downloadUrl?: string;
}

// ─── Phase 8: Delivery Pipeline ─────────────────────────────────────

export type DeliveryAssetType = 'video' | 'audio' | 'subtitle' | 'caption' | 'metadata' | 'qc-report';

export type DeliveryPackageStatus =
  | 'draft'
  | 'assembling'
  | 'validating'
  | 'qc-failed'
  | 'qc-passed'
  | 'delivering'
  | 'delivered'
  | 'rejected';

export type DeliverySpec = 'netflix' | 'apple' | 'amazon' | 'disney' | 'generic';

export interface DeliveryAsset {
  id: string;
  assetType: DeliveryAssetType;
  name: string;
  versionId?: string;
  versionLabel?: string;
  filePath: string;
  fileSize?: number;
  /** e.g. 'video/mp4', 'audio/wav', 'text/srt' */
  mimeType?: string;
  /** Additional spec info (resolution, codec, channels, language) */
  specs?: Record<string, string>;
  addedAt: Date;
  addedBy: string;
}

export type QCCheckStatus = 'pending' | 'passed' | 'failed' | 'warning' | 'skipped';

export interface QCCheck {
  id: string;
  category: string;
  name: string;
  description: string;
  status: QCCheckStatus;
  details?: string;
  assetId?: string;
  checkedAt?: Date;
}

export interface QCReport {
  id: string;
  deliveryPackageId: string;
  checks: QCCheck[];
  overallStatus: 'pending' | 'passed' | 'failed' | 'partial';
  generatedAt: Date;
  generatedBy: string;
}

export interface DeliveryManifest {
  id: string;
  deliveryPackageId: string;
  spec: DeliverySpec;
  metadata: Record<string, unknown>;
  generatedAt: Date;
}

export interface DeliveryPackage {
  id: string;
  projectId: string;
  deliverableId: string;
  name: string;
  description?: string;
  status: DeliveryPackageStatus;
  spec: DeliverySpec;
  assets: DeliveryAsset[];
  qcReport?: QCReport;
  manifest?: DeliveryManifest;
  createdAt: Date;
  updatedAt: Date;
  createdBy: string;
  targetDate?: Date;
  deliveredAt?: Date;
  notes?: string;
}

export interface CreateDeliveryPackageRequest {
  projectId: string;
  deliverableId: string;
  name: string;
  description?: string;
  spec: DeliverySpec;
  targetDate?: Date;
  notes?: string;
}

export interface AddDeliveryAssetRequest {
  packageId: string;
  assetType: DeliveryAssetType;
  name: string;
  versionId?: string;
  versionLabel?: string;
  filePath: string;
  fileSize?: number;
  mimeType?: string;
  specs?: Record<string, string>;
}
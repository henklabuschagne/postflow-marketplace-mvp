// Workflow types for all post-production stages

export type WorkflowType = 
  | 'editing' 
  | 'color' 
  | 'vfx' 
  | 'subtitles' 
  | 'adr' 
  | 'foley' 
  | 'sound-design' 
  | 'music' 
  | 'qc' 
  | 'delivery'
  | 'producers'; // Producers team for general markers/comments

export type WorkflowStatus = 'not_started' | 'in_progress' | 'review' | 'approved' | 'final';

export interface Workflow {
  id: string;
  projectId: string;
  type: WorkflowType;
  name: string;
  status: WorkflowStatus;
  assignedTo?: string;
  progress: number; // 0-100
  startDate?: string;
  dueDate?: string;
  completedDate?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkflowRequest {
  projectId: string;
  type: WorkflowType;
  name: string;
  assignedTo?: string;
  dueDate?: string;
}

export interface UpdateWorkflowRequest {
  status?: WorkflowStatus;
  assignedTo?: string;
  progress?: number;
  notes?: string;
  dueDate?: string;
}

// Specific workflow data structures
export interface EditingWorkflowData {
  sequences: EditSequence[];
  cuts: number;
  runtime: number;
}

export interface EditSequence {
  id: string;
  name: string;
  startTimecode: string;
  endTimecode: string;
  notes?: string;
}

export interface ColorGradingWorkflowData {
  luts: LUT[];
  scenes: ColorScene[];
}

export interface LUT {
  id: string;
  name: string;
  fileUrl: string;
  appliedToScenes: string[];
}

export interface ColorScene {
  id: string;
  name: string;
  startTimecode: string;
  endTimecode: string;
  lutId?: string;
  adjustments?: ColorAdjustments;
}

export interface ColorAdjustments {
  exposure?: number;
  contrast?: number;
  saturation?: number;
  temperature?: number;
  tint?: number;
}

export interface VFXWorkflowData {
  shots: VFXShot[];
  vendors?: VFXVendor[];
}

export interface VFXShot {
  id: string;
  name: string;
  startTimecode: string;
  endTimecode: string;
  complexity: 'simple' | 'medium' | 'complex';
  status: WorkflowStatus;
  assignedVendor?: string;
  notes?: string;
}

export interface VFXVendor {
  id: string;
  name: string;
  contactEmail: string;
  assignedShots: string[];
}
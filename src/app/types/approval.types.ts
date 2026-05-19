// Approval workflow types
// SM-004 fix: Canonical ApprovalStatus uses kebab-case to match appStore.ts and messaging.types.ts.
// The adapter normalizes BE snake_case ('changes_requested') → FE kebab-case ('changes-requested').

export type ApprovalStatus = 'pending' | 'approved' | 'rejected' | 'changes-requested';
export type ApprovalType = 'internal' | 'client' | 'final_delivery';

export interface Approval {
  id: string;
  projectId: string;
  workflowId?: string;
  title: string;
  description?: string;
  type: ApprovalType;
  status: ApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  dueDate?: string;
  approvers: Approver[];
  requiredApprovals: number; // How many approvals needed
  currentApprovals: number; // How many received
  fileUrl?: string;
  fileVersion?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Approver {
  userId: string;
  userName: string;
  userEmail: string;
  userAvatar?: string;
  status: ApprovalStatus;
  decision?: ApprovalDecision;
  respondedAt?: string;
  required: boolean; // Is this approver's approval required?
}

export interface ApprovalDecision {
  status: ApprovalStatus;
  comment?: string;
  attachments?: string[];
  timestamp: string;
}

export interface CreateApprovalRequest {
  projectId: string;
  workflowId?: string;
  title: string;
  description?: string;
  type: ApprovalType;
  approverIds: string[];
  requiredApprovals?: number;
  dueDate?: string;
  fileUrl?: string;
}

export interface UpdateApprovalRequest {
  status?: ApprovalStatus;
  dueDate?: string;
  approverIds?: string[];
}

export interface SubmitApprovalDecisionRequest {
  approvalId: string;
  status: 'approved' | 'rejected' | 'changes-requested';
  comment?: string;
  attachments?: File[];
}

export interface ApprovalHistory {
  approvalId: string;
  events: ApprovalEvent[];
}

export interface ApprovalEvent {
  id: string;
  type: 'created' | 'approved' | 'rejected' | 'changes-requested' | 'updated';
  userId: string;
  userName: string;
  comment?: string;
  timestamp: string;
}
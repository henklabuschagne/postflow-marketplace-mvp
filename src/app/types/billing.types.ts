export type ProjectBillingState = 'created' | 'active' | 'paused' | 'archived';
export type StorageMode = 'external' | 'internal' | 'hybrid';

export interface PricingConfig {
  id: string;
  activeProjectPrice: number;        // $149/month
  pausedProjectPrice: number;        // $49/month
  archivedProjectPrice: number;      // $29/month (with internal storage)
  storagePerGBPrice: number;         // $0.15/GB/month
  includedStorageGB: number;         // 50GB included with active projects
  currency: string;                  // 'USD'
  lastUpdated: string;
  updatedBy: string;
}

export interface ProjectBilling {
  projectId: string;
  organizationId: string;
  state: ProjectBillingState;
  storageMode: StorageMode;
  
  // Storage tracking
  internalStorageGB: number;         // Allocated internal storage
  usedStorageGB: number;             // Actually used storage
  externalConnections: string[];     // ['google-drive', 'frame.io']
  
  // Billing
  monthlyProjectFee: number;         // Based on state
  monthlyStorageFee: number;         // (usedGB - includedGB) × rate
  totalMonthlyFee: number;           // Sum of above
  
  // State history
  stateChangedAt: string;
  stateChangedBy: string;
  activatedAt?: string;              // When first became active
  
  // Billing period
  currentPeriodStart: string;
  currentPeriodEnd: string;
  nextBillingDate: string;
}

export interface OrganizationBilling {
  organizationId: string;
  organizationName: string;
  
  // Projects breakdown
  createdProjects: number;
  activeProjects: number;
  pausedProjects: number;
  archivedProjects: number;
  totalProjects: number;
  
  // Storage usage
  totalStorageGB: number;
  internalStorageGB: number;
  externalStorageGB: number;
  
  // Monthly costs
  projectsFee: number;
  storageFee: number;
  totalMonthlyFee: number;
  
  // Historical
  lastPaymentDate?: string;
  nextPaymentDate?: string;
  outstandingBalance: number;
  
  // Status
  subscriptionStatus: 'active' | 'past_due' | 'canceled' | 'trialing';
  trialEndsAt?: string;
}

export interface PlatformAnalytics {
  // Overview
  totalOrganizations: number;
  activeOrganizations: number;
  totalUsers: number;
  activeUsers: number;
  
  // Projects
  totalProjects: number;
  createdProjects: number;
  activeProjects: number;
  pausedProjects: number;
  archivedProjects: number;
  
  // Storage (GB)
  totalStorageGB: number;
  internalStorageGB: number;
  externalStorageGB: number;
  
  // Revenue (monthly)
  monthlyRecurringRevenue: number;   // MRR
  projectRevenue: number;
  storageRevenue: number;
  
  // Growth
  newOrganizationsThisMonth: number;
  newProjectsThisMonth: number;
  storageGrowthGB: number;
  revenueGrowthPercent: number;
  
  // Costs
  estimatedInfrastructureCost: number;
  estimatedBandwidthCost: number;
  totalCost: number;
  profitMargin: number;
}

import { ShotDepartment } from './production.types';

export type CompensationMode = 'fixed' | 'deferred' | 'rev-share' | 'hybrid';

export interface CommercialProject {
  id: string;
  title: string;
  synopsis: string;
  format: 'movie' | 'series' | 'short' | 'documentary' | 'animation';
  stage: 'development' | 'pre-production' | 'production' | 'post-production' | 'released';
  budgetBand: 'ultra-low' | 'low' | 'medium' | 'high' | 'blockbuster';
  posterUrl?: string;
  openRoles: CommercialRole[];
  revenueWaterfall?: RevenueWaterfall;
  genre: string[];
  rating?: number;
  reviewCount?: number;
  studioName?: string;
  location?: string;
  productionWindow?: string;
  targetDelivery?: string;
  marketStatus?: 'hiring' | 'funding' | 'festival' | 'distribution' | 'catalogue';
  watchUrl?: string;
  communityTags?: string[];
}

export interface CommercialRole {
  id: string;
  projectId: string;
  title: string;
  department: ShotDepartment;
  compensationMode: CompensationMode;
  compensationDetail: string;
  requirements: string[];
  status: 'open' | 'interviewing' | 'filled' | 'closed';
}

export interface TalentProfile {
  id: string;
  userId: string;
  name: string;
  role: string;
  department: ShotDepartment;
  bio: string;
  avatarUrl?: string;
  reelUrl?: string;
  skills: string[];
  verifiedCredits: VerifiedCredit[];
  availability: 'available' | 'busy' | 'not-looking';
  location?: string;
  rating?: number;
  reviewCount?: number;
  completedDeals?: number;
  avgCloseDays?: number;
  dayRate?: string;
  portfolioUrl?: string;
  showreelTitle?: string;
  showreelImageUrl?: string;
  reviews?: TalentReview[];
}

export interface VerifiedCredit {
  id: string;
  projectId: string;
  projectTitle: string;
  role: string;
  year: number;
}

export interface TalentReview {
  id: string;
  reviewerName: string;
  reviewerTitle: string;
  rating: number;
  comment: string;
}

export interface RevenueWaterfall {
  id: string;
  projectId: string;
  platformFeeBasis: 'gross' | 'net' | 'distributable';
  platformFeePercent: number; // usually 1%
  deductions: DeductionRule[];
  recoupmentOrder: RecoupmentRule[];
  participantPoolPercent: number;
}

export interface DeductionRule {
  id: string;
  label: string;
  type: 'percentage' | 'fixed';
  value: number;
}

export interface RecoupmentRule {
  id: string;
  label: string;
  amount: number;
  priority: number;
}

export interface Offer {
  id: string;
  roleId: string;
  projectId: string;
  talentId: string;
  compensationMode: CompensationMode;
  terms: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  createdAt: string;
}

export type DealRoomOfferHistory = {
  id: string;
  projectTitle: string;
  talentName: string;
  role: string;
  cashFee: string;
  participationPoints: string;
  status: 'draft' | 'shared' | 'accepted' | 'declined';
  createdAt: string;
};

export type DealRoomStatementHistory = {
  id: string;
  title: string;
  projectTitle: string;
  type: 'statement' | 'export';
  createdAt: string;
};

export type InvestorCommitmentHistory = {
  id: string;
  projectTitle: string;
  amount: string;
  recoupmentPosition: string;
  status: 'draft' | 'review';
  createdAt: string;
};

export type PortfolioReportHistory = {
  id: string;
  title: string;
  coverage: string;
  scenario: string;
  createdAt: string;
};

export type DistributionRunHistory = {
  id: string;
  projectTitle: string;
  amount: string;
  status: 'queued' | 'review';
  createdAt: string;
};

const DEAL_OFFERS_KEY = 'postflow:mvp:deal-room-offers:v1';
const DEAL_STATEMENTS_KEY = 'postflow:mvp:deal-room-statements:v1';
const INVESTOR_COMMITMENTS_KEY = 'postflow:mvp:investor-commitments:v1';
const PORTFOLIO_REPORTS_KEY = 'postflow:mvp:portfolio-reports:v1';
const DISTRIBUTION_RUNS_KEY = 'postflow:mvp:distribution-runs:v1';

function safeRead<T>(key: string): T[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn(`Could not read mock commercial history for ${key}`, error);
    return [];
  }
}

function safeWrite<T>(key: string, rows: T[]): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(rows.slice(0, 50)));
}

function newestFirst<T extends { createdAt: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getDealRoomOffers(): DealRoomOfferHistory[] {
  return newestFirst(safeRead<DealRoomOfferHistory>(DEAL_OFFERS_KEY));
}

export function saveDealRoomOffer(input: Omit<DealRoomOfferHistory, 'id' | 'createdAt'>): DealRoomOfferHistory {
  const offer: DealRoomOfferHistory = {
    ...input,
    id: `offer-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(DEAL_OFFERS_KEY, [offer, ...getDealRoomOffers()]);
  return offer;
}

export function getDealRoomStatements(): DealRoomStatementHistory[] {
  return newestFirst(safeRead<DealRoomStatementHistory>(DEAL_STATEMENTS_KEY));
}

export function recordDealRoomStatement(input: Omit<DealRoomStatementHistory, 'id' | 'createdAt'>): DealRoomStatementHistory {
  const statement: DealRoomStatementHistory = {
    ...input,
    id: `statement-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(DEAL_STATEMENTS_KEY, [statement, ...getDealRoomStatements()]);
  return statement;
}

export function getInvestorCommitments(): InvestorCommitmentHistory[] {
  return newestFirst(safeRead<InvestorCommitmentHistory>(INVESTOR_COMMITMENTS_KEY));
}

export function saveInvestorCommitment(input: Omit<InvestorCommitmentHistory, 'id' | 'createdAt'>): InvestorCommitmentHistory {
  const commitment: InvestorCommitmentHistory = {
    ...input,
    id: `investment-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(INVESTOR_COMMITMENTS_KEY, [commitment, ...getInvestorCommitments()]);
  return commitment;
}

export function getPortfolioReports(): PortfolioReportHistory[] {
  return newestFirst(safeRead<PortfolioReportHistory>(PORTFOLIO_REPORTS_KEY));
}

export function recordPortfolioReport(input: Omit<PortfolioReportHistory, 'id' | 'createdAt'>): PortfolioReportHistory {
  const report: PortfolioReportHistory = {
    ...input,
    id: `report-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(PORTFOLIO_REPORTS_KEY, [report, ...getPortfolioReports()]);
  return report;
}

export function getDistributionRuns(): DistributionRunHistory[] {
  return newestFirst(safeRead<DistributionRunHistory>(DISTRIBUTION_RUNS_KEY));
}

export function recordDistributionRun(input: Omit<DistributionRunHistory, 'id' | 'createdAt'>): DistributionRunHistory {
  const run: DistributionRunHistory = {
    ...input,
    id: `distribution-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };
  safeWrite(DISTRIBUTION_RUNS_KEY, [run, ...getDistributionRuns()]);
  return run;
}

export function formatCommercialHistoryDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-ZA', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export type CommercialSectionTone = 'blue' | 'purple' | 'green' | 'amber' | 'slate';

export interface DealRoomSection {
  id: string;
  title: string;
  purpose: string;
  owner: string;
  status: string;
  tone: CommercialSectionTone;
  items: string[];
}

export interface WaterfallTier {
  id: string;
  tier: string;
  title: string;
  description: string;
  recipient: string;
  status: string;
  amountLabel: string;
}

export interface InvestorAssumption {
  id: string;
  label: string;
  value: string;
  explanation: string;
}

export interface CommercialRiskNote {
  id: string;
  label: string;
  severity: 'Low' | 'Medium' | 'High';
  note: string;
}

export const DEAL_ROOM_SECTIONS: DealRoomSection[] = [
  {
    id: 'project-terms',
    title: 'Project Terms',
    purpose: 'Defines the production, ownership context, delivery scope, and release/commercial assumptions.',
    owner: 'Admin / Producer',
    status: 'Draft terms aligned',
    tone: 'blue',
    items: ['Production title and stage', 'Delivery formats', 'Release window', 'Commercial summary'],
  },
  {
    id: 'talent-offers',
    title: 'Talent Offers',
    purpose: 'Tracks role offers, cash fees, milestone obligations, and accepted participation terms.',
    owner: 'Producer + Talent',
    status: '2 offers pending',
    tone: 'purple',
    items: ['Role scope', 'Cash/points/hybrid terms', 'Milestone acceptance', 'Counter-offers'],
  },
  {
    id: 'participation-points',
    title: 'Participation Points',
    purpose: 'Shows how approved contributor points participate in the talent earnings pool.',
    owner: 'Admin / Producer',
    status: 'Pool partially allocated',
    tone: 'green',
    items: ['Total pool', 'Allocated points', 'Pending points', 'Approved points'],
  },
  {
    id: 'funding-investment',
    title: 'Funding / Investment',
    purpose: 'Separates investor recoupment and return from contributor participation points.',
    owner: 'Admin / Investor',
    status: 'Base case forecasted',
    tone: 'amber',
    items: ['Principal recoupment', 'Preferred return', 'Profit share', 'Risk notes'],
  },
  {
    id: 'contracts-approvals',
    title: 'Contracts & Approvals',
    purpose: 'Makes sure offers, changes, deliverables, and milestone awards are traceable.',
    owner: 'Producer / Legal Ops',
    status: 'Audit trail active',
    tone: 'slate',
    items: ['Offer versions', 'Approval status', 'Change log', 'Exportable statements'],
  },
  {
    id: 'distribution-revenue',
    title: 'Distribution / Revenue',
    purpose: 'Explains when money is received, what is recouped first, and when earnings can be distributed.',
    owner: 'Admin / Finance',
    status: 'Projected only',
    tone: 'blue',
    items: ['Revenue sources', 'Platform fees', 'Recoupment order', 'Payout timing'],
  },
];

export const COMMERCIAL_WATERFALL_TIERS: WaterfallTier[] = [
  {
    id: 'gross-receipts',
    tier: '01',
    title: 'Gross receipts received',
    description: 'Revenue from streaming, licensing, theatrical, sync, or client/distributor payments enters the project ledger.',
    recipient: 'Project revenue account',
    status: 'Tracked monthly',
    amountLabel: '100% inflow',
  },
  {
    id: 'fees-taxes',
    tier: '02',
    title: 'Platform, tax, and direct costs',
    description: 'Platform fee, taxes, payment fees, delivery pass-throughs, and approved direct costs are deducted first.',
    recipient: 'Platform / statutory / cost recovery',
    status: 'Estimated',
    amountLabel: '3.5% + costs',
  },
  {
    id: 'investor-recoupment',
    tier: '03',
    title: 'Investor principal recoupment',
    description: 'Investors recover committed principal before upside pools are paid.',
    recipient: 'Investors / financiers',
    status: '65% recovered',
    amountLabel: '$565.5k recovered',
  },
  {
    id: 'preferred-return',
    tier: '04',
    title: 'Preferred return / premium',
    description: 'Where configured, investors receive the agreed preferred return before profit participation opens.',
    recipient: 'Investors / financiers',
    status: 'Forecast Q3 2026',
    amountLabel: '$96.4k forecast',
  },
  {
    id: 'talent-pool',
    tier: '05',
    title: 'Talent participation pool',
    description: 'Approved participation points share the configured contributor earnings pool pro rata.',
    recipient: 'Approved contributors',
    status: 'Pending release receipts',
    amountLabel: '5% pool scenario',
  },
  {
    id: 'profit-split',
    tier: '06',
    title: 'Owner / investor profit split',
    description: 'Remaining profit is split according to project terms after the configured pools and obligations are satisfied.',
    recipient: 'Project owner + investors',
    status: 'Forecast Q4 2026',
    amountLabel: '$212.9k forecast',
  },
];

export const INVESTOR_ASSUMPTIONS: InvestorAssumption[] = [
  {
    id: 'delivery-acceptance',
    label: 'Delivery acceptance',
    value: '92% confidence',
    explanation: 'Base case assumes final delivery passes platform/distributor QC without a material delay.',
  },
  {
    id: 'release-windows',
    label: 'Confirmed windows',
    value: '2 signed + 1 pending',
    explanation: 'Forecast uses signed streaming and territory windows, with upside from an airline package still pending.',
  },
  {
    id: 'participation-pool',
    label: 'Talent participation pool',
    value: '5% of net receipts',
    explanation: 'Contributor points participate only after configured recoupment and cost tiers have cleared.',
  },
  {
    id: 'recoupment-speed',
    label: 'Principal recovery pace',
    value: '65% recovered',
    explanation: 'Current velocity suggests principal recovery before the profit participation tier opens.',
  },
];

export const COMMERCIAL_RISK_NOTES: CommercialRiskNote[] = [
  {
    id: 'window-delay',
    label: 'Release window delay',
    severity: 'Medium',
    note: 'A delayed delivery package can push territory receipts into the next accounting cycle.',
  },
  {
    id: 'participation-dilution',
    label: 'Participation dilution',
    severity: 'Low',
    note: 'Adding more contributor points reduces the pro-rata value of each point unless the pool increases.',
  },
  {
    id: 'recoupment-risk',
    label: 'Recoupment dependency',
    severity: 'Medium',
    note: 'Talent participation begins only after the configured waterfall tiers are satisfied.',
  },
];

export const INVESTOR_VS_TALENT_NOTES = [
  {
    id: 'investor-return',
    label: 'Investor return',
    description: 'Investors usually recover principal and any preferred return before profit participation opens.',
  },
  {
    id: 'talent-participation',
    label: 'Talent participation',
    description: 'Talent does not own the project by default; approved points participate in the configured contributor earnings pool.',
  },
  {
    id: 'project-owner-share',
    label: 'Project owner share',
    description: 'The tenant/project owner controls the production terms and receives the owner share after agreed obligations.',
  },
];

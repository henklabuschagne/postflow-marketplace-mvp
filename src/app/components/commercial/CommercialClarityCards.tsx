import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  AlertTriangle,
  ArrowDown,
  Banknote,
  BriefcaseBusiness,
  CheckCircle2,
  Coins,
  FileCheck2,
  HandCoins,
  Handshake,
  Info,
  Landmark,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  COMMERCIAL_RISK_NOTES,
  COMMERCIAL_WATERFALL_TIERS,
  DEAL_ROOM_SECTIONS,
  INVESTOR_ASSUMPTIONS,
  INVESTOR_VS_TALENT_NOTES,
  type CommercialSectionTone,
} from '../../lib/commercialClarityMockData';

function toneClasses(tone: CommercialSectionTone) {
  switch (tone) {
    case 'blue':
      return 'border-blue-200 bg-blue-50/70 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-200';
    case 'purple':
      return 'border-purple-200 bg-purple-50/70 text-purple-800 dark:border-purple-900/50 dark:bg-purple-950/20 dark:text-purple-200';
    case 'green':
      return 'border-green-200 bg-green-50/70 text-green-800 dark:border-green-900/50 dark:bg-green-950/20 dark:text-green-200';
    case 'amber':
      return 'border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200';
    default:
      return 'border-slate-200 bg-slate-50/70 text-slate-800 dark:border-slate-800 dark:bg-slate-950/20 dark:text-slate-200';
  }
}

function sectionIcon(id: string) {
  if (id === 'project-terms') return BriefcaseBusiness;
  if (id === 'talent-offers') return Users;
  if (id === 'participation-points') return Coins;
  if (id === 'funding-investment') return Landmark;
  if (id === 'contracts-approvals') return FileCheck2;
  return TrendingUp;
}

export function DealRoomPurposeCard() {
  return (
    <Card className="p-6 border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-background to-purple-50/70 dark:from-indigo-950/20 dark:via-background dark:to-purple-950/20">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
        <div className="max-w-3xl">
          <Badge className="bg-indigo-600 text-white border-none mb-3">Commercial workspace</Badge>
          <h2 className="text-2xl font-black tracking-tight flex items-center gap-2">
            <Handshake className="w-6 h-6 text-indigo-600" />
            Deal Room connects offers, funding, points, contracts, and earnings.
          </h2>
          <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
            This area is not only a chat room or offer screen. It is the commercial control layer where project terms,
            talent offers, participation points, investor recoupment, approvals, and distribution rules are kept aligned.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3 min-w-[240px]">
          <div className="rounded-2xl border bg-background/80 p-3">
            <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Compensation</p>
            <p className="text-sm font-bold mt-1">Cash / Points / Hybrid</p>
          </div>
          <div className="rounded-2xl border bg-background/80 p-3">
            <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Point status</p>
            <p className="text-sm font-bold mt-1">Awarded only after approval</p>
          </div>
          <div className="rounded-2xl border bg-background/80 p-3">
            <p className="text-xs uppercase tracking-wider font-bold text-muted-foreground">Payout trigger</p>
            <p className="text-sm font-bold mt-1">After revenue waterfall</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

export function DealRoomSectionGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {DEAL_ROOM_SECTIONS.map((section) => {
        const Icon = sectionIcon(section.id);
        return (
          <Card key={section.id} className={`p-5 border ${toneClasses(section.tone)}`}>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-background/70 border flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <Badge variant="outline" className="bg-background/70 text-[10px]">{section.status}</Badge>
            </div>
            <h3 className="font-black text-base">{section.title}</h3>
            <p className="text-sm mt-2 leading-relaxed opacity-85">{section.purpose}</p>
            <div className="mt-4 rounded-xl border bg-background/60 p-3">
              <p className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Owner</p>
              <p className="text-xs font-bold mt-1">{section.owner}</p>
            </div>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {section.items.map((item) => (
                <Badge key={item} variant="secondary" className="text-[10px] bg-background/70">{item}</Badge>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

export function CommercialWaterfallExplainer({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h3 className="text-lg font-black flex items-center gap-2">
            <Scale className="w-5 h-5 text-indigo-600" />
            Distribution waterfall logic
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Mock explanation of the order in which project income is received, recouped, and distributed.
          </p>
        </div>
        <Badge variant="outline" className="w-fit">Read-only model</Badge>
      </div>

      <div className="space-y-3">
        {COMMERCIAL_WATERFALL_TIERS.slice(0, compact ? 4 : undefined).map((tier, index) => (
          <div key={tier.id} className="relative">
            <div className="flex flex-col md:flex-row md:items-center gap-4 rounded-2xl border bg-card p-4">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/30 dark:text-indigo-200 flex items-center justify-center font-black text-xs shrink-0">
                {tier.tier}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold text-sm">{tier.title}</p>
                  <Badge variant="secondary" className="text-[10px]">{tier.status}</Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{tier.description}</p>
              </div>
              <div className="md:text-right min-w-[160px]">
                <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">Recipient</p>
                <p className="text-xs font-semibold mt-1">{tier.recipient}</p>
                <p className="text-xs font-black text-indigo-700 dark:text-indigo-300 mt-1">{tier.amountLabel}</p>
              </div>
            </div>
            {index < COMMERCIAL_WATERFALL_TIERS.length - 1 && !compact && (
              <div className="flex justify-center py-1">
                <ArrowDown className="w-4 h-4 text-muted-foreground" />
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

export function InvestorTalentBridgeCard() {
  return (
    <Card className="p-6 border-amber-200 bg-amber-50/60 dark:border-amber-900/50 dark:bg-amber-950/20">
      <div className="flex items-start gap-3 mb-5">
        <div className="w-10 h-10 rounded-2xl bg-background/70 border flex items-center justify-center shrink-0">
          <HandCoins className="w-5 h-5 text-amber-700 dark:text-amber-300" />
        </div>
        <div>
          <h3 className="font-black text-lg">Investor return is not the same as talent participation</h3>
          <p className="text-sm text-muted-foreground mt-1">
            This distinction should stay visible so users understand who receives what, and when.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {INVESTOR_VS_TALENT_NOTES.map((note) => (
          <div key={note.id} className="rounded-2xl border bg-background/75 p-4">
            <p className="font-bold text-sm">{note.label}</p>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{note.description}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function InvestorAssumptionsCard() {
  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            Forecast assumptions
          </h3>
          <p className="text-sm text-muted-foreground mt-1">The ROI view should always show what the forecast is based on.</p>
        </div>
        <Badge className="bg-indigo-600 text-white border-none">Mock forecast</Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {INVESTOR_ASSUMPTIONS.map((assumption) => (
          <div key={assumption.id} className="rounded-2xl border bg-muted/20 p-4">
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold">{assumption.label}</p>
            <p className="text-lg font-black mt-1">{assumption.value}</p>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{assumption.explanation}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function CommercialRiskNotesCard() {
  const severityClass = (severity: string) => {
    if (severity === 'High') return 'bg-red-100 text-red-700 border-red-200';
    if (severity === 'Medium') return 'bg-amber-100 text-amber-700 border-amber-200';
    return 'bg-green-100 text-green-700 border-green-200';
  };

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-5 h-5 text-amber-600" />
        <h3 className="font-black text-lg">Commercial risk notes</h3>
      </div>
      <div className="space-y-3">
        {COMMERCIAL_RISK_NOTES.map((risk) => (
          <div key={risk.id} className="rounded-2xl border p-4 bg-card">
            <div className="flex items-center justify-between gap-3">
              <p className="font-bold text-sm">{risk.label}</p>
              <Badge variant="outline" className={`text-[10px] ${severityClass(risk.severity)}`}>{risk.severity}</Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-2 leading-relaxed">{risk.note}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function DealRoomReadinessCard() {
  return (
    <Card className="p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-lg flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-green-600" />
            Commercial readiness checklist
          </h3>
          <p className="text-sm text-muted-foreground mt-1">Mock checklist for whether a deal is ready to move from negotiation to approval.</p>
        </div>
        <Badge className="bg-green-100 text-green-700 border-none">4 / 6 ready</Badge>
      </div>
      <div className="space-y-3">
        {[
          ['Project scope confirmed', true],
          ['Talent role terms drafted', true],
          ['Participation point allocation approved', true],
          ['Revenue waterfall visible', true],
          ['Contract export signed', false],
          ['Payout schedule locked', false],
        ].map(([label, done]) => (
          <div key={String(label)} className="flex items-center gap-3 rounded-xl border bg-muted/20 px-4 py-3">
            {done ? <CheckCircle2 className="w-4 h-4 text-green-600" /> : <Info className="w-4 h-4 text-muted-foreground" />}
            <span className="text-sm font-medium">{label}</span>
          </div>
        ))}
      </div>
      <Progress value={67} className="h-2" />
    </Card>
  );
}

export function InvestorOverviewExplainer() {
  return (
    <Card className="p-6 border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-background to-sky-50/60 dark:from-indigo-950/20 dark:via-background dark:to-sky-950/20">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div>
          <Badge className="bg-indigo-600 text-white border-none mb-3">Investment clarity</Badge>
          <h2 className="text-2xl font-black tracking-tight">Investment dashboard tracks funding, recoupment, and distribution assumptions.</h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-3xl leading-relaxed">
            ROI projections should be read together with project delivery status, revenue assumptions, investor recoupment, and the talent participation pool. This keeps investment upside separate from contributor points while showing how they share the same revenue waterfall.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 min-w-[280px]">
          <div className="rounded-2xl border bg-background/80 p-3 text-center">
            <Banknote className="w-4 h-4 mx-auto text-indigo-600" />
            <p className="text-[10px] uppercase text-muted-foreground font-bold mt-2">Principal</p>
            <p className="font-black text-sm">65%</p>
          </div>
          <div className="rounded-2xl border bg-background/80 p-3 text-center">
            <Landmark className="w-4 h-4 mx-auto text-indigo-600" />
            <p className="text-[10px] uppercase text-muted-foreground font-bold mt-2">Preferred</p>
            <p className="font-black text-sm">Q3</p>
          </div>
          <div className="rounded-2xl border bg-background/80 p-3 text-center">
            <Coins className="w-4 h-4 mx-auto text-indigo-600" />
            <p className="text-[10px] uppercase text-muted-foreground font-bold mt-2">Talent pool</p>
            <p className="font-black text-sm">5%</p>
          </div>
        </div>
      </div>
    </Card>
  );
}

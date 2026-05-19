import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import {
  Banknote,
  CheckCircle2,
  Circle,
  Clock,
  Coins,
  Film,
  HandCoins,
  Info,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type { CommercialProject, CommercialRole, TalentProfile } from '../../types/commercial.types';
import type { ProjectWithDeliverables } from '../../types/project.types';
import {
  getLifecycleForProject,
  getParticipationModelForProject,
  getProjectTypeLabel,
  summariseCommercialProject,
  summariseRoleParticipation,
  summariseTalentParticipation,
  type LifecycleStatus,
} from '../../lib/participationMockData';

function statusClasses(status: LifecycleStatus): string {
  switch (status) {
    case 'complete': return 'border-green-200 bg-green-50 text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300';
    case 'active': return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300';
    default: return 'border-border bg-muted/40 text-muted-foreground';
  }
}

function statusIcon(status: LifecycleStatus) {
  switch (status) {
    case 'complete': return <CheckCircle2 className="w-3.5 h-3.5" />;
    case 'active': return <Clock className="w-3.5 h-3.5" />;
    default: return <Circle className="w-3.5 h-3.5" />;
  }
}

export function ProductionLifecycleStrip({ project }: { project: ProjectWithDeliverables }) {
  const steps = getLifecycleForProject(project.id);

  return (
    <Card className="p-5 border-border/60 bg-card/80">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
          <div>
            <h3 className="text-lg flex items-center gap-2" style={{ fontWeight: 700 }}>
              <Film className="w-5 h-5 text-indigo-600" />
              End-to-end production lifecycle
            </h3>
            <p className="text-sm text-muted-foreground">
              {getProjectTypeLabel(project)} journey from setup and recruitment through delivery and earnings participation.
            </p>
          </div>
          <Badge variant="outline" className="w-fit capitalize">{project.status}</Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-6 gap-3">
          {steps.map((step) => (
            <div key={step.id} className={`rounded-2xl border p-3 ${statusClasses(step.status)}`}>
              <div className="flex items-center gap-2 mb-1 font-semibold text-sm">
                {statusIcon(step.status)}
                {step.label}
              </div>
              <p className="text-xs leading-relaxed opacity-80">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

export function ProjectCommercialModelCard({ project }: { project: ProjectWithDeliverables }) {
  const model = getParticipationModelForProject(project.id);
  const allocationPercent = Math.round((model.allocatedPoints / model.participationPoolPoints) * 100);
  const approvedPercent = Math.round((model.approvedPoints / model.participationPoolPoints) * 100);

  return (
    <Card className="p-6 border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-background to-purple-50/70 dark:from-indigo-950/30 dark:via-background dark:to-purple-950/20">
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge className="bg-indigo-600 text-white border-none capitalize">
              {model.compensationModel} model
            </Badge>
            <Badge variant="outline">Participation points</Badge>
          </div>
          <h3 className="text-xl flex items-center gap-2" style={{ fontWeight: 800 }}>
            <HandCoins className="w-5 h-5 text-indigo-600" />
            Production commercial model
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-3xl">
            Read-only mock commercial summary. This clarifies the production model without changing project workflow or deliverable logic.
          </p>
        </div>
        <div className="rounded-2xl border bg-background/80 px-4 py-3 min-w-[220px]">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Estimated point value</p>
          <p className="font-bold text-sm mt-1">{model.estimatedPointValueLabel}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5">
            <Banknote className="w-3.5 h-3.5" /> Cash budget
          </p>
          <p className="text-lg font-bold mt-1">{model.cashBudgetLabel}</p>
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5" /> Total pool
          </p>
          <p className="text-lg font-bold mt-1">{model.participationPoolPoints.toLocaleString()} pts</p>
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Allocated</p>
          <p className="text-lg font-bold mt-1">{model.allocatedPoints.toLocaleString()} pts</p>
          <Progress value={allocationPercent} className="h-1.5 mt-2" />
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Remaining</p>
          <p className="text-lg font-bold mt-1">{model.remainingPoints.toLocaleString()} pts</p>
          <p className="text-xs text-muted-foreground mt-1">available for future roles/milestones</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-4">
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Approved points</p>
          <p className="text-lg font-bold mt-1">{model.approvedPoints.toLocaleString()} pts</p>
          <Progress value={approvedPercent} className="h-1.5 mt-2" />
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Pending approval</p>
          <p className="text-lg font-bold mt-1">{model.pendingPoints.toLocaleString()} pts</p>
          <p className="text-xs text-muted-foreground mt-1">awaiting milestone/deliverable approval</p>
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Payout frequency</p>
          <p className="text-sm font-semibold mt-1">{model.payoutFrequency}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-green-600" /> Revenue trigger</p>
          <p className="text-muted-foreground mt-1">{model.revenueTrigger}</p>
        </div>
        <div className="rounded-2xl border bg-background/70 p-4">
          <p className="font-bold flex items-center gap-2"><Info className="w-4 h-4 text-indigo-600" /> Distribution rule</p>
          <p className="text-muted-foreground mt-1">{model.distributionRule}</p>
        </div>
      </div>

      <p className="text-xs text-muted-foreground mt-4 flex items-start gap-2">
        <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" />
        {model.riskNote}
      </p>
    </Card>
  );
}

export function ProjectParticipationMiniCard({ project }: { project: ProjectWithDeliverables }) {
  const model = getParticipationModelForProject(project.id);
  return (
    <Card className="p-5 border-border/60">
      <h3 className="text-lg mb-4 flex items-center gap-2" style={{ fontWeight: 700 }}>
        <Coins className="w-5 h-5 text-indigo-600" />
        Participation points
      </h3>
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground font-bold uppercase">Approved</p>
          <p className="text-lg font-bold">{model.approvedPoints}</p>
        </div>
        <div className="rounded-xl bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground font-bold uppercase">Pending</p>
          <p className="text-lg font-bold">{model.pendingPoints}</p>
        </div>
        <div className="rounded-xl bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground font-bold uppercase">Remaining</p>
          <p className="text-lg font-bold">{model.remainingPoints}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground mt-3">{model.distributionRule}</p>
    </Card>
  );
}

export function MarketplaceCompensationSummary({ project, compact = false }: { project: CommercialProject; compact?: boolean }) {
  const summary = summariseCommercialProject(project);
  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        <Badge variant="secondary" className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-100">
          {summary.model}
        </Badge>
        <Badge variant="outline" className="text-[10px]">
          {summary.participantPool}
        </Badge>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border bg-indigo-50/60 dark:bg-indigo-950/20 p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h4 className="text-sm font-bold flex items-center gap-2 text-indigo-700 dark:text-indigo-300">
          <HandCoins className="w-4 h-4" />
          Compensation & participation model
        </h4>
        <Badge className="capitalize bg-indigo-600 text-white border-none">{summary.model}</Badge>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl bg-background/70 border p-3">
          <p className="font-bold uppercase tracking-wider text-muted-foreground">Pool</p>
          <p className="font-semibold mt-1">{summary.participantPool}</p>
        </div>
        <div className="rounded-xl bg-background/70 border p-3">
          <p className="font-bold uppercase tracking-wider text-muted-foreground">Point roles</p>
          <p className="font-semibold mt-1">{summary.openPointRoles} open roles</p>
        </div>
        <div className="rounded-xl bg-background/70 border p-3">
          <p className="font-bold uppercase tracking-wider text-muted-foreground">Trigger</p>
          <p className="font-semibold mt-1">{summary.revenueTrigger}</p>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Role terms are mocked now, but the UI is prepared for real deal-room terms later.
      </p>
    </div>
  );
}

export function RoleParticipationBadge({ role }: { role: CommercialRole }) {
  return (
    <span className="text-[10px] font-medium text-indigo-700 dark:text-indigo-300 flex items-center gap-1">
      <Sparkles className="w-3 h-3" />
      {summariseRoleParticipation(role)}
    </span>
  );
}

export function TalentParticipationSummary({ talent }: { talent: TalentProfile }) {
  const summary = summariseTalentParticipation(talent);
  return (
    <Card className="p-6 rounded-3xl border-indigo-100 bg-gradient-to-br from-indigo-50/80 via-background to-purple-50/60 dark:from-indigo-950/20 dark:to-purple-950/20">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div>
          <h3 className="text-xl font-black tracking-tight flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-indigo-600" />
            Participation profile
          </h3>
          <p className="text-sm text-muted-foreground mt-1">
            Shows how this talent fits cash, hybrid, or participation-based productions.
          </p>
        </div>
        <Badge className="bg-indigo-600 text-white border-none w-fit">{summary.preferredModel}</Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
        <div className="rounded-2xl border bg-background/75 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Mock points earned</p>
          <p className="text-2xl font-black mt-1">{summary.earnedPoints}</p>
        </div>
        <div className="rounded-2xl border bg-background/75 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Approved milestones</p>
          <p className="text-2xl font-black mt-1">{summary.approvedMilestones}</p>
        </div>
        <div className="rounded-2xl border bg-background/75 p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Readiness</p>
          <p className="text-sm font-bold mt-1">{summary.payoutReadiness}</p>
        </div>
      </div>

      <p className="text-sm text-muted-foreground mt-4">{summary.participationHistory}</p>
    </Card>
  );
}

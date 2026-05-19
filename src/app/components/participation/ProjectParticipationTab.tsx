import { useMemo, useState } from 'react';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Progress } from '../ui/progress';
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Clock,
  Coins,
  HandCoins,
  Info,
  Lock,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useRBAC } from '../../hooks/useRBAC';
import {
  getParticipationAllocationsForProject,
  getParticipationMilestonesForProject,
  getParticipationModelForProject,
  type ParticipationAwardStatus,
  type ParticipationPointAllocation,
} from '../../lib/participationMockData';
import {
  awardParticipationMilestone,
  canAwardParticipationMilestone,
  getEffectiveParticipationAllocations,
  getEffectiveParticipationMilestones,
  getParticipationAwardSummary,
  hasParticipationAwardForMilestone,
} from '../../lib/participationAwardStateService';

function statusBadgeVariant(status: ParticipationAwardStatus) {
  switch (status) {
    case 'approved':
      return 'bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900';
    case 'pending':
      return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900';
    case 'vesting':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-900';
    case 'reserved':
      return 'bg-muted text-muted-foreground border-border';
    default:
      return 'bg-muted text-muted-foreground border-border';
  }
}

function formatStatus(status: ParticipationAwardStatus): string {
  if (status === 'vesting') return 'Vesting';
  if (status === 'reserved') return 'Reserved';
  if (status === 'approved') return 'Approved';
  return 'Pending';
}

function getStatusIcon(status: ParticipationAwardStatus) {
  if (status === 'approved') return <CheckCircle2 className="w-3.5 h-3.5" />;
  if (status === 'pending') return <Clock className="w-3.5 h-3.5" />;
  if (status === 'vesting') return <Sparkles className="w-3.5 h-3.5" />;
  return <Lock className="w-3.5 h-3.5" />;
}

function visibleAllocationRows(
  allocations: ParticipationPointAllocation[],
  userId: string | undefined,
  canSeeFullRegister: boolean,
) {
  if (canSeeFullRegister) return allocations;
  return allocations.filter((allocation) => allocation.contributorUserId === userId);
}

export function ProjectParticipationTab({ project }: { project: ProjectWithDeliverables }) {
  const { user, ctx } = useRBAC();
  const [awardVersion, setAwardVersion] = useState(0);
  const model = getParticipationModelForProject(project.id);
  const baseAllocations = getParticipationAllocationsForProject(project.id);
  const baseMilestones = getParticipationMilestonesForProject(project.id);
  const awardSummary = useMemo(() => getParticipationAwardSummary(project.id), [project.id, awardVersion]);
  const allocations = useMemo(
    () => getEffectiveParticipationAllocations(project.id, baseAllocations),
    [project.id, baseAllocations, awardVersion],
  );
  const userAllocations = useMemo(
    () => allocations.filter((allocation) => allocation.contributorUserId === user?.id),
    [allocations, user?.id],
  );
  const milestones = useMemo(
    () => getEffectiveParticipationMilestones(project.id, baseMilestones),
    [project.id, baseMilestones, awardVersion],
  );
  const canSeeFullRegister = ctx.isOrgAdmin;
  const canAwardPoints = ctx.isOrgAdmin;
  const rows = visibleAllocationRows(allocations, user?.id, canSeeFullRegister);
  const effectiveAllocatedPoints = Math.min(model.participationPoolPoints, model.allocatedPoints + awardSummary.pointsAwarded);
  const effectiveApprovedPoints = Math.min(model.participationPoolPoints, model.approvedPoints + awardSummary.pointsAwarded);
  const effectiveRemainingPoints = Math.max(0, model.remainingPoints - awardSummary.pointsAwarded);
  const allocationPercent = model.participationPoolPoints > 0
    ? Math.round((effectiveAllocatedPoints / model.participationPoolPoints) * 100)
    : 0;
  const approvedPercent = model.participationPoolPoints > 0
    ? Math.round((effectiveApprovedPoints / model.participationPoolPoints) * 100)
    : 0;
  const userAssigned = userAllocations.reduce((sum, allocation) => sum + allocation.assignedPoints, 0);
  const userApproved = userAllocations.reduce((sum, allocation) => sum + allocation.approvedPoints, 0);
  const userPending = userAllocations.reduce((sum, allocation) => sum + allocation.pendingPoints, 0);

  const handleAwardMilestone = (milestoneId: string) => {
    const milestone = baseMilestones.find((item) => item.id === milestoneId);
    if (!milestone) return;
    const records = awardParticipationMilestone(milestone, { userId: user?.id, name: user?.name });
    if (records.length === 0) {
      toast.info('Milestone already awarded or not eligible', {
        description: 'Only pending or vesting participation milestones can be awarded in this mock flow.',
      });
      return;
    }
    setAwardVersion((value) => value + 1);
    toast.success('Participation points awarded', {
      description: `${records.reduce((sum, record) => sum + record.pointsAwarded, 0)} points were added to the mock participation bridge.`,
    });
  };

  return (
    <div className="pf-page-shell p-4 sm:p-6 space-y-6 w-full max-w-full overflow-x-hidden">
      <div className="rounded-3xl border bg-gradient-to-br from-indigo-50/90 via-background to-purple-50/70 p-5 sm:p-6 dark:from-indigo-950/30 dark:via-background dark:to-purple-950/20">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge className="bg-indigo-600 text-white border-none capitalize">
                {model.compensationModel} compensation
              </Badge>
              <Badge variant="outline">Read-only mock register</Badge>
              {!canSeeFullRegister && (
                <Badge variant="outline" className="gap-1 text-muted-foreground">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Your scoped view
                </Badge>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
              <HandCoins className="w-7 h-7 text-indigo-600" />
              Participation Points
            </h2>
            <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
              This tab explains how contribution-based points are allocated, approved, and reserved for this production. It is intentionally read-only for now and does not change the existing project, deliverable, approval, schedule, or workflow engines.
            </p>
          </div>
          <div className="rounded-2xl border bg-background/80 p-4 min-w-[240px]">
            <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Estimated point value</p>
            <p className="text-sm font-bold mt-1">{model.estimatedPointValueLabel}</p>
            <p className="text-xs text-muted-foreground mt-2">Scenario estimate, not a guaranteed payout.</p>
          </div>
        </div>
      </div>

      {canAwardPoints && (
        <Card className="p-5 border-indigo-200 bg-indigo-50/40 dark:border-indigo-900 dark:bg-indigo-950/20">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h3 className="font-bold flex items-center gap-2">
                <Trophy className="w-5 h-5 text-indigo-600" />
                MVP award bridge
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Project owners and producers can award points from pending or vesting milestones. Awards persist in localStorage and appear for the relevant talent users without changing the project or deliverable engines.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center min-w-full lg:min-w-[360px]">
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Awards</p>
                <p className="text-lg font-bold">{awardSummary.awardCount}</p>
              </div>
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Milestones</p>
                <p className="text-lg font-bold">{awardSummary.milestoneCount}</p>
              </div>
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Points</p>
                <p className="text-lg font-bold">{awardSummary.pointsAwarded}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold flex items-center gap-1.5">
            <Coins className="w-3.5 h-3.5" /> Total pool
          </p>
          <p className="text-2xl font-bold mt-2">{model.participationPoolPoints.toLocaleString()} pts</p>
          <p className="text-xs text-muted-foreground mt-1">configured for this production</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Allocated</p>
          <p className="text-2xl font-bold mt-2">{effectiveAllocatedPoints.toLocaleString()} pts</p>
          <Progress value={allocationPercent} className="h-1.5 mt-3" />
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Approved</p>
          <p className="text-2xl font-bold mt-2">{effectiveApprovedPoints.toLocaleString()} pts</p>
          <Progress value={approvedPercent} className="h-1.5 mt-3" />
        </Card>
        <Card className="p-5">
          <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Remaining</p>
          <p className="text-2xl font-bold mt-2">{effectiveRemainingPoints.toLocaleString()} pts</p>
          <p className="text-xs text-muted-foreground mt-1">available for future approved work</p>
        </Card>
      </div>

      {!canSeeFullRegister && (
        <Card className="p-5 border-indigo-100 bg-indigo-50/40 dark:border-indigo-900 dark:bg-indigo-950/20">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="font-bold flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600" />
                Your participation summary
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Normal users see their own participation records only. Project owners and producers see the full production register.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 min-w-full md:min-w-[360px] text-center">
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Assigned</p>
                <p className="text-lg font-bold">{userAssigned}</p>
              </div>
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Pending</p>
                <p className="text-lg font-bold">{userPending}</p>
              </div>
              <div className="rounded-xl border bg-background/80 p-3">
                <p className="text-xs text-muted-foreground font-bold uppercase">Approved</p>
                <p className="text-lg font-bold">{userApproved}</p>
              </div>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="p-5 xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                {canSeeFullRegister ? 'Production participation register' : 'My participation records'}
              </h3>
              <p className="text-sm text-muted-foreground mt-1">
                Points are awarded through approved production milestones and may vest only after delivery, release, or revenue triggers.
              </p>
            </div>
            <Badge variant="outline">{rows.length} record{rows.length === 1 ? '' : 's'}</Badge>
          </div>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-8 text-center">
              <Coins className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
              <h4 className="font-bold">No participation points visible yet</h4>
              <p className="text-sm text-muted-foreground mt-1 max-w-lg mx-auto">
                Points will appear here once the project owner assigns participation to your role or a milestone is approved for your contribution.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {rows.map((allocation) => (
                <div key={allocation.id} className="rounded-2xl border p-4 bg-card/70">
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <h4 className="font-bold truncate">{allocation.contributorName}</h4>
                        <Badge variant="outline">{allocation.role}</Badge>
                        <Badge className={`border ${statusBadgeVariant(allocation.status)} gap-1`}>
                          {getStatusIcon(allocation.status)}
                          {formatStatus(allocation.status)}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{allocation.source}</p>
                      <p className="text-xs text-muted-foreground mt-2">{allocation.approvalNote}</p>
                    </div>
                    <div className="grid grid-cols-4 gap-2 text-center min-w-full lg:min-w-[420px]">
                      <div className="rounded-xl bg-muted/40 p-2">
                        <p className="text-[10px] uppercase text-muted-foreground font-bold">Assigned</p>
                        <p className="font-bold">{allocation.assignedPoints}</p>
                      </div>
                      <div className="rounded-xl bg-muted/40 p-2">
                        <p className="text-[10px] uppercase text-muted-foreground font-bold">Earned</p>
                        <p className="font-bold">{allocation.earnedPoints}</p>
                      </div>
                      <div className="rounded-xl bg-muted/40 p-2">
                        <p className="text-[10px] uppercase text-muted-foreground font-bold">Pending</p>
                        <p className="font-bold">{allocation.pendingPoints}</p>
                      </div>
                      <div className="rounded-xl bg-muted/40 p-2">
                        <p className="text-[10px] uppercase text-muted-foreground font-bold">Approved</p>
                        <p className="font-bold">{allocation.approvedPoints}</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary">{allocation.department}</Badge>
                    {allocation.deliverableId && <Badge variant="outline">Linked deliverable: {allocation.deliverableId}</Badge>}
                    <Badge variant="outline">{allocation.estimatedValueLabel}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="p-5">
            <h3 className="text-lg font-bold flex items-center gap-2 mb-3">
              <Banknote className="w-5 h-5 text-green-600" />
              Payout rule
            </h3>
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-semibold">Revenue trigger</p>
                <p className="text-muted-foreground">{model.revenueTrigger}</p>
              </div>
              <div>
                <p className="font-semibold">Distribution rule</p>
                <p className="text-muted-foreground">{model.distributionRule}</p>
              </div>
              <div>
                <p className="font-semibold">Frequency</p>
                <p className="text-muted-foreground">{model.payoutFrequency}</p>
              </div>
            </div>
          </Card>

          <Card className="p-5 border-amber-100 bg-amber-50/40 dark:border-amber-900 dark:bg-amber-950/20">
            <h3 className="text-lg font-bold flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              Important note
            </h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Participation points are a mock commercial record in this demo. They explain the intended product model, but this package does not add legal, accounting, payment, approval, or revenue distribution engines.
            </p>
          </Card>
        </div>
      </div>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Participation milestones
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Milestones show where points originate, without changing the existing approval or deliverable engines.
            </p>
          </div>
          <Badge variant="outline">{milestones.length} milestones</Badge>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {milestones.map((milestone) => (
            <div key={milestone.id} className="rounded-2xl border p-4 bg-card/70">
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge className={`border ${statusBadgeVariant(milestone.status)} gap-1`}>
                  {getStatusIcon(milestone.status)}
                  {formatStatus(milestone.status)}
                </Badge>
                <Badge variant="outline">{milestone.points} pts</Badge>
              </div>
              <h4 className="font-bold">{milestone.title}</h4>
              <p className="text-sm text-muted-foreground mt-1">{milestone.description}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                <Badge variant="secondary">{milestone.stage}</Badge>
                <Badge variant="outline">{milestone.owner}</Badge>
                <Badge variant="outline">{milestone.dueLabel}</Badge>
              </div>
              {canAwardPoints && (
                <div className="mt-4 pt-3 border-t">
                  {hasParticipationAwardForMilestone(project.id, milestone.id) ? (
                    <Badge className="bg-green-50 text-green-700 border-green-200 dark:bg-green-950/40 dark:text-green-300 dark:border-green-900">
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                      Awarded in mock mode
                    </Badge>
                  ) : canAwardParticipationMilestone(milestone) ? (
                    <Button size="sm" variant="outline" onClick={() => handleAwardMilestone(milestone.id)}>
                      <Trophy className="w-3.5 h-3.5 mr-1" />
                      Award points
                    </Button>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      No award action needed
                    </Badge>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 border-border/60 bg-muted/20">
        <p className="text-sm text-muted-foreground flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          The Participation Points tab is a safe UI layer over existing mock project IDs. It does not create, update, approve, or distribute points. Future real implementation should connect this read model to formal contracts, milestone approvals, revenue receipts, and payout records.
        </p>
      </Card>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { CommercialProject, CommercialRole } from '../../types/commercial.types';
import { MockApplication } from '../../lib/publicMarketplaceService';
import { marketplaceStaffingMockService, type StaffingApplication } from '../../lib/marketplaceStaffingMockService';
import { toast } from 'sonner';
import { Briefcase, CheckCircle2, CircleDollarSign, Clock, FileText, Handshake, ListChecks, MessageSquare, Sparkles, UserCheck, UserPlus, XCircle } from 'lucide-react';

const STATUS_COPY: Record<MockApplication['status'], { label: string; description: string; className: string }> = {
  submitted: {
    label: 'Submitted',
    description: 'Producer review has not started yet.',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  shortlisted: {
    label: 'Shortlisted',
    description: 'Candidate is being compared against the role brief.',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  interview: {
    label: 'Interview',
    description: 'Producer should confirm availability, scope, and terms.',
    className: 'bg-purple-50 text-purple-700 border-purple-200',
  },
  offer: {
    label: 'Offer',
    description: 'Commercial terms are ready for deal-room handoff.',
    className: 'bg-green-50 text-green-700 border-green-200',
  },
  declined: {
    label: 'Declined',
    description: 'Application will not proceed for this role.',
    className: 'bg-red-50 text-red-700 border-red-200',
  },
};

const COMPENSATION_COPY: Record<MockApplication['compensationPreference'], string> = {
  listed: 'Accepts listed terms',
  fixed: 'Negotiates fixed fee',
  points: 'Prefers participation points',
  hybrid: 'Hybrid fee + points',
};

export function ApplicationFlowExplainer() {
  const steps = [
    {
      title: 'Role terms visible',
      description: 'Talent sees cash, points, hybrid terms, deliverables, and availability expectations before applying.',
      icon: ListChecks,
    },
    {
      title: 'Talent applies',
      description: 'The application captures reel links, cover letter, compensation preference, and proposed availability.',
      icon: FileText,
    },
    {
      title: 'Producer reviews',
      description: 'Applications move through submitted, shortlist, interview, offer, or declined review states.',
      icon: UserCheck,
    },
    {
      title: 'Deal room handoff',
      description: 'Accepted candidates can move into a deal room for final cash, point, contract, and milestone terms.',
      icon: Handshake,
    },
  ];

  return (
    <Card className="p-5 border-indigo-100 bg-indigo-50/50 dark:border-indigo-900 dark:bg-indigo-950/20">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="outline" className="w-fit bg-white/70 dark:bg-background/50">
            <Sparkles className="mr-1 h-3 w-3" />
            Marketplace application flow
          </Badge>
          <h3 className="text-lg font-semibold">From open role to production deal</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">
            PostFlow applications are designed for production realities: talent can apply for fixed-fee, points-based, or hybrid work, while producers keep a clear review pipeline before moving terms into the Deal Room.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 lg:flex-1">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <div key={step.title} className="rounded-xl border bg-background/70 p-3 shadow-sm">
                <div className="mb-2 flex items-center gap-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Step {index + 1}</span>
                </div>
                <p className="text-sm font-semibold">{step.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

export function RoleApplicationTerms({ role, project }: { role: CommercialRole; project: CommercialProject }) {
  const isPointsBased = role.compensationMode === 'rev-share' || role.compensationMode === 'hybrid' || role.compensationMode === 'deferred';
  const preferredResponse = role.compensationMode === 'fixed'
    ? 'Apply with fixed-fee availability and reel link.'
    : role.compensationMode === 'hybrid'
      ? 'Apply with your preferred fee + participation point mix.'
      : 'Apply with participation-point expectations and milestone availability.';

  return (
    <div className="rounded-xl border bg-muted/20 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Role commercial terms</p>
          <h4 className="font-semibold">{role.title} on {project.title}</h4>
        </div>
        <Badge className="capitalize" variant={role.compensationMode === 'fixed' ? 'secondary' : 'default'}>
          {role.compensationMode.replace('-', ' ')} compensation
        </Badge>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border bg-background p-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
            <CircleDollarSign className="h-3.5 w-3.5" />
            Listed terms
          </div>
          <p className="mt-1 text-sm font-medium">{role.compensationDetail}</p>
        </div>
        <div className="rounded-lg border bg-background p-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Commitment
          </div>
          <p className="mt-1 text-sm font-medium">Milestone-based review window</p>
        </div>
        <div className="rounded-lg border bg-background p-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-muted-foreground">
            <Briefcase className="h-3.5 w-3.5" />
            Application response
          </div>
          <p className="mt-1 text-sm font-medium">{preferredResponse}</p>
        </div>
      </div>
      {isPointsBased && (
        <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-xs leading-relaxed text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
          Participation points are not treated as guaranteed income in the mock flow. They represent a project earnings participation request that should be approved later through deal-room terms and milestones.
        </div>
      )}
    </div>
  );
}

function buildSummary(applications: StaffingApplication[]): Record<MockApplication['status'], number> {
  const summary: Record<MockApplication['status'], number> = {
    submitted: 0,
    shortlisted: 0,
    interview: 0,
    offer: 0,
    declined: 0,
  };

  applications.forEach((application) => {
    summary[application.status] += 1;
  });

  return summary;
}

function nextStatusFor(application: StaffingApplication): MockApplication['status'] | null {
  if (application.isStaffed || application.status === 'declined') return null;
  if (application.status === 'submitted') return 'shortlisted';
  if (application.status === 'shortlisted') return 'interview';
  if (application.status === 'interview') return 'offer';
  return null;
}

function nextStatusLabel(status: MockApplication['status'] | null): string {
  if (status === 'shortlisted') return 'Shortlist';
  if (status === 'interview') return 'Move to Interview';
  if (status === 'offer') return 'Make Offer';
  return 'Updated';
}

export function MarketplaceApplicationPipeline({ projectId, compact = false }: { projectId?: string; compact?: boolean }) {
  const [refreshKey, setRefreshKey] = useState(0);
  const applications = useMemo(() => marketplaceStaffingMockService.listApplications(projectId), [projectId, refreshKey]);
  const summary = useMemo(() => buildSummary(applications), [applications]);
  const recentApplications = applications.slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, compact ? 3 : 8);

  const runAction = (handler: () => { success: boolean; message: string }) => {
    const result = handler();
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setRefreshKey((key) => key + 1);
  };

  if (applications.length === 0) {
    return (
      <Card className="p-5 text-sm text-muted-foreground">
        No mock applications are waiting yet. Applications will appear here once talent applies for open roles.
      </Card>
    );
  }

  return (
    <Card className="p-5 space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Producer review preview</p>
          <h3 className="text-lg font-semibold">Application pipeline</h3>
          <p className="text-sm text-muted-foreground">
            Mock state showing how producers can review applicants before moving terms into the Deal Room.
          </p>
        </div>
        <Badge variant="secondary">{applications.length} applications</Badge>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
        {(Object.keys(summary) as Array<keyof typeof summary>).map((status) => (
          <div key={status} className="rounded-lg border bg-muted/20 p-3">
            <p className="text-lg font-bold">{summary[status]}</p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{STATUS_COPY[status].label}</p>
          </div>
        ))}
      </div>

      <div className="space-y-3">
        {recentApplications.map((application) => {
          const status = STATUS_COPY[application.status];
          return (
            <div key={application.id} className="rounded-xl border bg-background p-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold">{application.candidateName}</h4>
                    <Badge variant="outline" className={status.className}>{status.label}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{application.roleTitle} · {application.projectTitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {application.isStaffed ? (
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" variant="outline">
                      <UserCheck className="mr-1 h-3.5 w-3.5" />
                      Staffed
                    </Badge>
                  ) : (
                    <>
                      {nextStatusFor(application) && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-2"
                          onClick={() => runAction(() => marketplaceStaffingMockService.updateStatus(application.id, nextStatusFor(application)!))}
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                          {nextStatusLabel(nextStatusFor(application))}
                        </Button>
                      )}
                      {application.status === 'offer' && (
                        <Button
                          size="sm"
                          className="gap-2"
                          onClick={() => runAction(() => marketplaceStaffingMockService.staffApplication(application.id))}
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Staff to Production
                        </Button>
                      )}
                      {application.status !== 'declined' && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-2 text-muted-foreground hover:text-destructive"
                          onClick={() => runAction(() => marketplaceStaffingMockService.updateStatus(application.id, 'declined'))}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Decline
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3 text-sm">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Preference</p>
                  <p className="font-medium">{COMPENSATION_COPY[application.compensationPreference]}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Proposal</p>
                  <p className="font-medium">{[application.proposedFee, application.proposedPoints].filter(Boolean).join(' + ') || 'Listed terms'}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Availability</p>
                  <p className="font-medium">{application.availabilityWindow}</p>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-lg border bg-muted/20 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Production workspace</p>
                  <p className="font-medium">{application.workspaceProjectName ?? 'Not mapped yet'}</p>
                </div>
                <div className="rounded-lg border bg-muted/20 p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Staffing handoff</p>
                  <p className="font-medium">{application.staffingNote}</p>
                </div>
              </div>
              {!compact && (
                <p className="rounded-lg bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
                  <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-green-600" />
                  {application.producerNotes ?? status.description}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}


import React from 'react';
import { CommercialProject, CommercialRole, TalentProfile } from '../../types/commercial.types';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { 
  Star, 
  Users, 
  Briefcase, 
  DollarSign, 
  ExternalLink, 
  ShieldCheck, 
  TrendingUp, 
  Lock, 
  Info,
  ChevronRight,
  Target
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED } from '../../lib/publicMarketplaceService';
import { MarketplaceCompensationSummary, RoleParticipationBadge } from '../participation/ParticipationModelCards';

export function CommercialProjectCard({ 
  project, 
  onViewDetails 
}: { 
  project: CommercialProject; 
  onViewDetails: (id: string) => void;
}) {
  return (
    <Card className="overflow-hidden group hover:shadow-lg transition-all border-border/50 bg-card/50">
      <div className="aspect-video relative overflow-hidden">
        <ImageWithFallback
          src={project.posterUrl || ''}
          alt={project.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-2 right-2 flex gap-1">
          <Badge variant="secondary" className="bg-background/80 backdrop-blur-sm border-none shadow-sm">
            {project.format.toUpperCase()}
          </Badge>
          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 backdrop-blur-sm shadow-sm">
            {project.stage.replace('-', ' ')}
          </Badge>
        </div>
        {/* Waterfall Verified Badge */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-lg">
          <ShieldCheck className="w-3 h-3" />
          Waterfall Verified
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold line-clamp-1">{project.title}</h3>
            <p className="text-xs text-muted-foreground">{project.genre.join(', ')}</p>
          </div>
          {project.rating && (
            <div className="flex items-center gap-1 text-yellow-500">
              <Star className="w-3.5 h-3.5 fill-current" />
              <span className="text-sm font-medium">{project.rating}</span>
            </div>
          )}
        </div>
        
        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[40px]">
          {project.synopsis}
        </p>

        <MarketplaceCompensationSummary project={project} compact />

        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
          <div className="flex items-center gap-1">
            <Users className="w-3.5 h-3.5" />
            <span>{project.openRoles.length} Open Roles</span>
          </div>
          <div className="flex items-center gap-1 capitalize">
            <DollarSign className="w-3.5 h-3.5" />
            <span>{project.budgetBand} Budget</span>
          </div>
        </div>

        <div className="pt-2">
          <Button 
            variant="outline" 
            className="w-full justify-between"
            onClick={() => onViewDetails(project.id)}
          >
            Explore Project
            <ExternalLink className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}

export function CommercialViability({ project }: { project: CommercialProject }) {
  // Mock scores for simulation
  const scores = {
    recoupmentRisk: 'Low',
    participationHealth: '88/100',
    transparencyScore: 'High',
    verifiedPoints: '12.5%'
  };

  return (
    <div className="p-4 rounded-xl border bg-indigo-50/50 dark:bg-indigo-950/20 space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-indigo-700 dark:text-indigo-400">
          <Target className="w-3.5 h-3.5" />
          Commercial Health Analysis
        </h4>
        <Badge variant="outline" className="text-[10px] bg-indigo-100 dark:bg-indigo-900/50 border-indigo-200">
          PostFlow Audit 1.2
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <p className="text-[10px] text-muted-foreground font-bold uppercase">Transparency</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-indigo-100 dark:bg-indigo-900 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 w-[95%]" />
            </div>
            <span className="text-[10px] font-bold">{scores.transparencyScore}</span>
          </div>
        </div>
        <div className="space-y-1">
          <p className="text-[10px] text-muted-foreground font-bold uppercase">Recoupment Risk</p>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-1.5 bg-indigo-100 dark:bg-indigo-900 rounded-full overflow-hidden">
              <div className="h-full bg-green-500 w-[20%]" />
            </div>
            <span className="text-[10px] font-bold text-green-600">{scores.recoupmentRisk}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 p-2 rounded-lg bg-background/50 border border-indigo-100 dark:border-indigo-900/50">
        <Lock className="w-3.5 h-3.5 text-indigo-500" />
        <p className="text-[10px] leading-tight text-muted-foreground">
          Participation structure is locked via <span className="text-foreground font-bold font-mono">ZK-CONTRACT-77</span>.
          Current vested points: <span className="text-indigo-600 font-bold">{scores.verifiedPoints}</span>.
        </p>
      </div>
    </div>
  );
}

export function TalentCard({ 
  talent, 
  onViewProfile,
  onCompare
}: { 
  talent: TalentProfile; 
  onViewProfile: (id: string) => void;
  onCompare?: (talent: TalentProfile) => void;
}) {
  return (
    <Card className="p-4 space-y-4 hover:shadow-md transition-shadow group relative">
      {onCompare && (
        <Button 
          variant="secondary" 
          size="icon" 
          className="absolute top-2 right-2 h-7 w-7 rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-10"
          onClick={(e) => {
            e.stopPropagation();
            onCompare(talent);
          }}
        >
          <Target className="w-3.5 h-3.5" />
        </Button>
      )}
      <div className="flex gap-4">
        <div className="relative">
          <ImageWithFallback
            src={talent.avatarUrl || ''}
            alt={talent.name}
            className="w-16 h-16 rounded-full object-cover border-2 border-border"
          />
          <div className={cn(
            "absolute bottom-0 right-0 w-4 h-4 rounded-full border-2 border-background",
            talent.availability === 'available' ? "bg-green-500" : "bg-amber-500"
          )} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h3 className="font-semibold truncate">{talent.name}</h3>
            <ShieldCheck className="w-3.5 h-3.5 text-primary" />
          </div>
          <p className="text-sm text-primary font-medium">{talent.role}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            {talent.skills.slice(0, 3).map(skill => (
              <Badge key={skill} variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                {skill}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground line-clamp-2 italic">
        "{talent.bio}"
      </p>

      <div className="pt-2 border-t flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">{talent.verifiedCredits.length}</span> Verified Credits
        </div>
        <Button size="sm" variant="ghost" onClick={() => onViewProfile(talent.id)}>
          View Portfolio
        </Button>
      </div>
    </Card>
  );
}

export function RoleItem({ role, onApply }: { role: CommercialRole; onApply: (role: CommercialRole) => void }) {
  const canApply = role.status === 'open' && PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED;

  return (
    <div className="flex items-center justify-between gap-4 p-4 rounded-lg border bg-card/50 hover:bg-card transition-colors group">
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-medium">{role.title}</h4>
          <Badge variant="outline" className="text-[10px] uppercase">{role.department}</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <DollarSign className="w-3 h-3 text-green-600" />
            {role.compensationDetail}
          </span>
          <span className="capitalize px-1.5 py-0.5 rounded bg-muted/50 border text-[10px] flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-indigo-500" />
            {role.compensationMode.replace('-', ' ')}
          </span>
          <RoleParticipationBadge role={role} />
          {PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED && role.status === 'open' && (
            <span className="text-[10px] font-medium text-green-700 dark:text-green-300">
              Mock application enabled
            </span>
          )}
        </div>
      </div>
      <Button
        size="sm"
        onClick={() => onApply(role)}
        disabled={!canApply}
        className="gap-1 group-hover:gap-2 transition-all shrink-0"
        title={canApply ? 'Open mock application form' : 'This role is not accepting applications'}
      >
        {role.status === 'open' ? (
          <>
            Apply
            <ChevronRight className="w-3.5 h-3.5" />
          </>
        ) : 'In Progress'}
      </Button>
    </div>
  );
}

import React from 'react';
import { TalentProfile } from '../../types/commercial.types';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { X, Check, Star, ShieldCheck, Clock, Award, DollarSign } from 'lucide-react';
import { PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED } from '../../lib/publicMarketplaceService';

interface TalentComparisonViewProps {
  talentList: TalentProfile[];
  onRemove: (id: string) => void;
  onHire: (talent: TalentProfile) => void;
  onViewDetail: (id: string) => void;
  onAddCandidate: () => void;
  onClose: () => void;
}

export function TalentComparisonView({ talentList, onRemove, onHire, onViewDetail, onAddCandidate, onClose }: TalentComparisonViewProps) {
  if (talentList.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex flex-col p-6 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex justify-between items-center mb-8 w-full">
        <div>
          <h2 className="text-3xl font-black tracking-tight">Talent Comparison</h2>
          <p className="text-muted-foreground">Evaluating {talentList.length} candidate{talentList.length === 1 ? '' : 's'} from the public talent network</p>
        </div>
        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-12 w-12 hover:bg-muted/80">
          <X className="w-6 h-6" />
        </Button>
      </div>

      {PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED && (
        <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          <span className="font-semibold">Mock deal-room handoff enabled.</span>
          <span>Select a candidate to open the inquiry dialog and capture the request locally.</span>
        </div>
      )}

      <div className="flex-1 overflow-x-auto pb-8 scrollbar-hide">
        <div className="flex gap-6 h-full w-full min-w-max">
          {talentList.map((talent) => (
            <Card key={talent.id} className="w-[380px] h-full flex flex-col overflow-hidden border-2 border-border/50 bg-card hover:border-primary/30 transition-all shadow-xl">
              <div className="p-6 bg-muted/20 border-b flex items-center gap-4 relative">
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-2 right-2 h-6 w-6 rounded-full text-muted-foreground hover:text-destructive"
                  onClick={() => onRemove(talent.id)}
                >
                  <X className="w-3.5 h-3.5" />
                </Button>
                <div className="relative">
                  <ImageWithFallback
                    src={talent.avatarUrl || ''}
                    alt={talent.name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-background ring-2 ring-primary/20"
                  />
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-background" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-bold truncate">{talent.name}</h3>
                  <p className="text-sm font-semibold text-primary">{talent.role}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-8">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Commercial Performance</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-muted/50 border space-y-1">
                      <div className="flex items-center gap-1.5 text-amber-500">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        <span className="text-sm font-bold">4.9/5.0</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase font-medium">Rating</p>
                    </div>
                    <div className="p-3 rounded-xl bg-muted/50 border space-y-1">
                      <div className="flex items-center gap-1.5 text-blue-500">
                        <Award className="w-3.5 h-3.5" />
                        <span className="text-sm font-bold">{talent.verifiedCredits.length} Credits</span>
                      </div>
                      <p className="text-[10px] text-muted-foreground uppercase font-medium">Verified</p>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-muted/50 border flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-purple-500" />
                      <span className="text-xs font-bold uppercase text-muted-foreground">Average Negotiation</span>
                    </div>
                    <span className="text-sm font-black">4 Days</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">PostFlow Credentials</h4>
                  <div className="space-y-2">
                    {[
                      { label: 'Identity Verified', ok: true },
                      { label: 'Escrow Ready', ok: true },
                      { label: 'Waterfall Participation', ok: true },
                      { label: 'Zero-Knowledge Audit', ok: true },
                    ].map((item) => (
                      <div key={item.label} className="flex items-center justify-between text-xs font-medium">
                        <span className="text-muted-foreground">{item.label}</span>
                        {item.ok ? <Check className="w-4 h-4 text-green-500" /> : <X className="w-4 h-4 text-destructive" />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Key Expertise</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {talent.skills.map((skill) => (
                      <Badge key={skill} variant="secondary" className="text-[10px] bg-primary/5 text-primary border-primary/10">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Recent Credit</h4>
                  <div className="relative aspect-video rounded-lg overflow-hidden border group">
                    <img
                      src="https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=400&auto=format&fit=crop"
                      alt={`${talent.name} recent credit`}
                      className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="sm" variant="secondary" className="h-7 text-[10px]" onClick={() => onViewDetail(talent.id)}>View Detail</Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 bg-muted/20 border-t">
                <Button
                  className="w-full gap-2 font-bold"
                  onClick={() => onHire(talent)}
                  disabled={!PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED}
                  title="Open mock deal-room inquiry"
                >
                  Initialize Deal Room
                  <DollarSign className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}

          <button
            type="button"
            onClick={onAddCandidate}
            className="w-[380px] h-full rounded-2xl border-2 border-dashed border-muted-foreground/20 flex flex-col items-center justify-center gap-4 text-muted-foreground hover:bg-muted/10 hover:border-primary/30 hover:text-primary transition-all group"
          >
            <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center group-hover:bg-primary/10">
              <Check className="w-8 h-8 opacity-40 group-hover:opacity-100" />
            </div>
            <p className="font-bold text-lg">Add Candidate</p>
            <p className="text-xs text-muted-foreground">Return to the network list</p>
          </button>
        </div>
      </div>
    </div>
  );
}

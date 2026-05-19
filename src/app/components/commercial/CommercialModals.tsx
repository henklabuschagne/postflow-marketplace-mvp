
import React, { useState } from 'react';
import { CommercialProject, CommercialRole, TalentProfile } from '../../types/commercial.types';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '../ui/dialog';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { ImageWithFallback } from '../figma/ImageWithFallback';
import { CheckCircle2, FileText, Send, Paperclip, Briefcase, Star, ShieldCheck, Clock, Award, Info, CircleDollarSign, CalendarDays } from 'lucide-react';
import { MockApplication, PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED, publicMarketplaceService } from '../../lib/publicMarketplaceService';

export function ApplyModal({ 
  role, 
  project, 
  isOpen, 
  onClose 
}: { 
  role: CommercialRole | null; 
  project: CommercialProject | null;
  isOpen: boolean; 
  onClose: () => void;
}) {
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!role || !project) return;

    const formData = new FormData(e.currentTarget);
    setIsSubmitting(true);
    publicMarketplaceService.submitMarketplaceApplication({
      role,
      project,
      candidateName: String(formData.get('candidateName') ?? ''),
      candidateEmail: String(formData.get('candidateEmail') ?? ''),
      coverLetter: String(formData.get('coverLetter') ?? ''),
      portfolioUrl: String(formData.get('portfolioUrl') ?? ''),
      compensationPreference: String(formData.get('compensationPreference') ?? 'listed') as MockApplication['compensationPreference'],
      proposedFee: String(formData.get('proposedFee') ?? ''),
      proposedPoints: String(formData.get('proposedPoints') ?? ''),
      availabilityWindow: String(formData.get('availabilityWindow') ?? ''),
    });
    setIsSubmitting(false);
    setStep('success');
  };

  const handleClose = () => {
    setStep('form');
    onClose();
  };

  if (!role || !project) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        {step === 'form' ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                Apply for {role.title}
              </DialogTitle>
              <DialogDescription>
                Project: <span className="font-medium text-foreground">{project.title}</span>
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Listed role terms</p>
                  <p className="font-semibold">{role.compensationDetail}</p>
                </div>
                <Badge className="capitalize" variant={role.compensationMode === 'fixed' ? 'secondary' : 'default'}>
                  {role.compensationMode.replace('-', ' ')}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border bg-background p-2">
                  <div className="flex items-center gap-1 font-bold uppercase tracking-wider text-muted-foreground">
                    <CircleDollarSign className="h-3 w-3" />
                    Compensation
                  </div>
                  <p className="mt-1 text-foreground">Fixed, points, or hybrid response allowed.</p>
                </div>
                <div className="rounded-lg border bg-background p-2">
                  <div className="flex items-center gap-1 font-bold uppercase tracking-wider text-muted-foreground">
                    <CalendarDays className="h-3 w-3" />
                    Review flow
                  </div>
                  <p className="mt-1 text-foreground">Producer shortlist → interview → offer → deal room.</p>
                </div>
              </div>
            </div>
            <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>This demo captures the application, compensation preference, and availability locally in the mock marketplace store. The same boundary can be replaced with the real application API later.</p>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Your Name</label>
                  <Input name="candidateName" placeholder="e.g. Priya Patel" required />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email</label>
                  <Input name="candidateEmail" type="email" placeholder="you@example.com" required />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-1">
                  <label className="text-sm font-medium">Compensation Preference</label>
                  <select
                    name="compensationPreference"
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                    defaultValue={role.compensationMode === 'hybrid' ? 'hybrid' : role.compensationMode === 'rev-share' ? 'points' : role.compensationMode}
                  >
                    <option value="listed">Accept listed terms</option>
                    <option value="fixed">Negotiate fixed fee</option>
                    <option value="points">Prefer points</option>
                    <option value="hybrid">Hybrid fee + points</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Proposed Fee</label>
                  <Input name="proposedFee" placeholder="$4,500 or N/A" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Proposed Points</label>
                  <Input name="proposedPoints" placeholder="28 points or N/A" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Availability Window</label>
                <Input name="availabilityWindow" placeholder="e.g. Available from 27 May for a 3-week grade window" required />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Cover Letter</label>
                <Textarea 
                  name="coverLetter"
                  placeholder="Tell the producers why you're a great fit for this project..."
                  className="min-h-[120px] resize-none"
                  required
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Portfolio / Reel Link</label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input name="portfolioUrl" placeholder="https://vimeo.com/..." className="pl-10" required />
                </div>
              </div>
              <div className="p-4 rounded-lg bg-muted/30 border border-dashed border-muted flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm">Attach Resume/CV (PDF)</span>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => window.alert('Mock upload selected. Real file storage will be connected through the marketplace application API.')}>Mock Upload</Button>
              </div>
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={handleClose}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting || !PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED} className="gap-2">
                  {isSubmitting ? 'Sending...' : (
                    <>
                      Send Application
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <div className="py-12 flex flex-col items-center text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold">Application Sent!</h2>
              <p className="text-sm text-muted-foreground px-8">
                The producers of <span className="font-bold">{project.title}</span> have received your application. Your mock status starts as Submitted and can later move through shortlist, interview, offer, or declined review states.
              </p>
            </div>
            <Button onClick={handleClose} className="mt-4">Back to Marketplace</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ProjectJournal({ projectId }: { projectId: string }) {
  const updates = publicMarketplaceService.getProjectJournal(projectId);

  if (updates.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        No production journal updates have been published for this mock title yet.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h3 className="text-xl font-semibold flex items-center gap-2">
        <FileText className="w-5 h-5 text-primary" />
        Production Journal
      </h3>
      <div className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
        {updates.map((update) => (
          <div key={update.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
            <div className="flex items-center justify-center w-10 h-10 rounded-full border border-background bg-muted shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
              <div className="w-2 h-2 rounded-full bg-primary" />
            </div>
            <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border bg-card shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-[10px]">{update.type}</Badge>
                <time className="text-[10px] text-muted-foreground">{update.date}</time>
              </div>
              <p className="text-sm leading-relaxed">{update.content}</p>
              {update.image && (
                <div className="aspect-video rounded-lg overflow-hidden border">
                  <ImageWithFallback src={update.image} className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HireTalentModal({ 
  talent, 
  isOpen, 
  onClose 
}: { 
  talent: TalentProfile | null; 
  isOpen: boolean; 
  onClose: () => void;
}) {
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!talent) return;

    const formData = new FormData(e.currentTarget);
    setIsSubmitting(true);
    publicMarketplaceService.createTalentInquiry({
      talent,
      projectTitle: String(formData.get('projectTitle') ?? 'Neon Shadows'),
      message: String(formData.get('message') ?? ''),
    });
    setIsSubmitting(false);
    setStep('success');
  };

  if (!talent) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        {step === 'form' ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                Inquire: {talent.name}
                <ShieldCheck className="w-4 h-4 text-primary" />
              </DialogTitle>
              <DialogDescription>
                Initiate a deal room for this talent on your active projects.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-300">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <p>This creates a mock inquiry and mock deal-room handoff locally so the public talent workflow can be demonstrated end to end.</p>
              </div>
            </div>

            {/* Talent Stats Summary */}
            <div className="grid grid-cols-3 gap-2 py-2">
              <div className="p-2 rounded-lg bg-muted/50 border flex flex-col items-center text-center">
                <Star className="w-3 h-3 text-amber-500 mb-1" />
                <span className="text-[10px] font-bold">4.9/5.0</span>
                <span className="text-[8px] text-muted-foreground uppercase">Rating</span>
              </div>
              <div className="p-2 rounded-lg bg-muted/50 border flex flex-col items-center text-center">
                <Clock className="w-3 h-3 text-blue-500 mb-1" />
                <span className="text-[10px] font-bold">12 Days</span>
                <span className="text-[8px] text-muted-foreground uppercase">Avg Close</span>
              </div>
              <div className="p-2 rounded-lg bg-muted/50 border flex flex-col items-center text-center">
                <Award className="w-3 h-3 text-purple-500 mb-1" />
                <span className="text-[10px] font-bold">15 Deals</span>
                <span className="text-[8px] text-muted-foreground uppercase">Completed</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 py-2">
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-muted-foreground">Select Project</label>
                <Input name="projectTitle" defaultValue="Neon Shadows" className="text-sm font-medium" />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase text-muted-foreground">Message</label>
                <Textarea 
                  name="message"
                  placeholder="Tell them about the role and project scope..."
                  className="min-h-[100px] text-sm"
                  required
                />
              </div>
              <div className="p-3 rounded-lg border bg-indigo-50/50 dark:bg-indigo-950/20 flex gap-3">
                <Info className="w-4 h-4 text-indigo-500 shrink-0" />
                <p className="text-[10px] text-indigo-900 dark:text-indigo-400">
                  PostFlow will automatically generate a draft Deal Room with standard terms for your department upon sending.
                </p>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
                <Button type="submit" disabled={isSubmitting || !PUBLIC_COMMERCIAL_WRITE_ACTIONS_ENABLED} className="gap-2">
                  {isSubmitting ? 'Sending...' : (
                    <>
                      Send Inquiry
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <div className="py-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <div className="space-y-1">
              <h2 className="text-xl font-bold">Inquiry Sent!</h2>
              <p className="text-sm text-muted-foreground px-8">
                {talent.name} has been notified and a new secure Deal Room has been initialized.
              </p>
            </div>
            <Button onClick={onClose}>Back to Network</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

import { PageShell } from '../components/layouts/PageShell';
import React, { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../components/ui/dialog';
import {
  Play,
  Award,
  Calendar,
  Star,
  MapPin,
  Share2,
  Mail,
  ExternalLink,
  CheckCircle2,
  Video,
  History,
  ArrowLeft,
} from 'lucide-react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { publicMarketplaceService } from '../lib/publicMarketplaceService';
import { HireTalentModal } from '../components/commercial/CommercialModals';
import { TalentParticipationSummary } from '../components/participation/ParticipationModelCards';
import { toast } from 'sonner@2.0.3';

const FALLBACK_SHOWREEL = 'https://images.unsplash.com/photo-1485846234645-a62644f84728?q=80&w=1200&auto=format&fit=crop';
const FALLBACK_LOCATION = 'Remote / Global';

export function TalentProfilePage() {
  const { talentId } = useParams();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [isHiring, setIsHiring] = useState(false);
  const [isPlayingShowreel, setIsPlayingShowreel] = useState(false);
  const [isReviewing, setIsReviewing] = useState(false);
  const talent = useMemo(() => publicMarketplaceService.getTalentProfile(talentId), [talentId, refreshKey]);

  const handleShare = async () => {
    if (!talent) return;
    const url = publicMarketplaceService.shareTalentProfile(talent.id);
    try {
      await navigator.clipboard?.writeText(url);
      toast.success('Profile link copied to clipboard.');
    } catch {
      toast.success(`Mock share link ready: ${url}`);
    }
  };

  const handlePortfolioOpen = () => {
    if (!talent?.portfolioUrl) {
      toast.info('No portfolio URL is available for this mock profile yet.');
      return;
    }
    window.open(talent.portfolioUrl, '_blank', 'noopener,noreferrer');
  };

  const handleSubmitReview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!talent) return;
    const formData = new FormData(event.currentTarget);
    publicMarketplaceService.submitTalentReview(talent.id, {
      reviewerName: String(formData.get('reviewerName') ?? 'Demo Producer'),
      reviewerTitle: String(formData.get('reviewerTitle') ?? 'Producer'),
      rating: Number(formData.get('rating') ?? 5),
      comment: String(formData.get('comment') ?? ''),
    });
    setIsReviewing(false);
    setRefreshKey((key) => key + 1);
    toast.success('Mock review added to this profile.');
  };

  if (!talent) {
    return (
      <div className="w-full px-6 py-16 text-center space-y-4">
        <h1 className="text-3xl font-black tracking-tight">Talent profile not found</h1>
        <p className="text-muted-foreground">The requested talent profile is not available in the public talent service.</p>
        <Button onClick={() => navigate('/talent')} className="gap-2">
          <ArrowLeft className="w-4 h-4" />
          Back to Talent Network
        </Button>
      </div>
    );
  }

  const reviews = talent.reviews ?? [];

  return (
    <PageShell surface="public">
      <div className="flex items-center">
        <Button
          variant="ghost"
          onClick={() => navigate('/talent')}
          className="gap-2 text-muted-foreground hover:text-foreground -ml-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Talent Network
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="w-full md:w-64 shrink-0 space-y-4">
          <div className="relative aspect-square rounded-3xl overflow-hidden border-2 border-primary/20 shadow-xl">
            <ImageWithFallback
              src={talent.avatarUrl || ''}
              alt={talent.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-3 right-3">
              <Badge className="bg-green-500 text-white border-none shadow-md capitalize">{talent.availability.replace('-', ' ')}</Badge>
            </div>
          </div>
          <div className="space-y-4">
            <Button
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold gap-2"
              onClick={() => setIsHiring(true)}
            >
              <Mail className="w-4 h-4" />
              Book {talent.name.split(' ')[0]}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1 gap-2" onClick={handleShare}>
                <Share2 className="w-4 h-4" />
                Share
              </Button>
              <Button variant="outline" size="icon" onClick={handlePortfolioOpen} title="Open mock external portfolio">
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-4xl font-black tracking-tight">{talent.name}</h1>
              <CheckCircle2 className="w-6 h-6 text-indigo-500 fill-indigo-500/10" />
              <Badge variant="secondary" className="bg-indigo-50 text-indigo-600 border-indigo-100">Verified Pro</Badge>
            </div>
            <p className="text-xl font-medium text-muted-foreground">{talent.role}</p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-1.5 font-bold">
              <Star className="w-4 h-4 text-amber-500 fill-current" />
              {talent.rating ?? 4.8} <span className="text-muted-foreground font-normal">({talent.reviewCount ?? reviews.length} reviews)</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <MapPin className="w-4 h-4" />
              {talent.location ?? FALLBACK_LOCATION}
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <History className="w-4 h-4" />
              {talent.verifiedCredits.length} Verified Credits
            </div>
          </div>

          <p className="text-lg leading-relaxed text-slate-600 dark:text-slate-400 w-full">
            {talent.bio}
          </p>

          <div className="flex flex-wrap gap-2 pt-2">
            {talent.skills.map((skill) => (
              <Badge key={skill} variant="outline" className="px-3 py-1 bg-muted/30">{skill}</Badge>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4">
            {[
              ['Response', '< 2h'],
              ['Rate', talent.dayRate ?? 'On request'],
              ['Department', talent.department],
              ['Deals', String(talent.completedDeals ?? 0)],
            ].map(([label, value]) => (
              <div key={label} className="p-4 rounded-2xl bg-card border border-border/40 text-center">
                <p className="text-xs font-black uppercase text-muted-foreground tracking-widest mb-1">{label}</p>
                <p className="text-xl font-black capitalize">{value}</p>
              </div>
            ))}
          </div>

          <TalentParticipationSummary talent={talent} />
        </div>
      </div>

      <Tabs defaultValue="showreel" className="w-full pt-4">
        <TabsList className="bg-muted/50 p-1 rounded-xl h-12 w-full justify-start border border-border/40">
          <TabsTrigger value="showreel" className="rounded-lg gap-2 h-full">
            <Video className="w-4 h-4" />
            Showreel
          </TabsTrigger>
          <TabsTrigger value="experience" className="rounded-lg gap-2 h-full">
            <Calendar className="w-4 h-4" />
            Experience
          </TabsTrigger>
          <TabsTrigger value="history" className="rounded-lg gap-2 h-full">
            <Award className="w-4 h-4" />
            Verified Credits
          </TabsTrigger>
          <TabsTrigger value="participation" className="rounded-lg gap-2 h-full">
            <CheckCircle2 className="w-4 h-4" />
            Participation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="showreel" className="pt-6">
          <div className="space-y-6">
            <div className="relative aspect-video rounded-3xl overflow-hidden group shadow-2xl border border-border/40 bg-slate-900">
              <ImageWithFallback
                src={talent.showreelImageUrl || FALLBACK_SHOWREEL}
                alt="Showreel Preview"
                className="w-full h-full object-cover opacity-60 transition-transform group-hover:scale-105"
              />
              <div className="absolute inset-0 flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => setIsPlayingShowreel(true)}
                  className="w-20 h-20 rounded-full bg-white/20 backdrop-blur-xl flex items-center justify-center border border-white/40 shadow-2xl hover:bg-white/30 transition-colors"
                >
                  <Play className="w-8 h-8 text-white fill-current translate-x-1" />
                </button>
              </div>
              <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between text-white">
                <div className="space-y-1">
                  <h3 className="text-xl font-black tracking-tight">{talent.showreelTitle ?? 'Showreel preview'}</h3>
                  <p className="text-sm font-medium text-white/70">Mock playback ready</p>
                </div>
                <Badge className="bg-white/20 text-white border-white/30">Interactive demo</Badge>
              </div>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="experience" className="pt-6">
          <Card className="p-8 border-border/40 shadow-sm rounded-3xl">
            <div className="space-y-8">
              {talent.verifiedCredits.map((credit) => (
                <div key={credit.id} className="flex gap-6 items-start relative pb-8 last:pb-0">
                  <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950 flex items-center justify-center shrink-0 border border-indigo-100 dark:border-indigo-900 z-10">
                    <span className="text-xs font-black text-indigo-600">{credit.year}</span>
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-xl font-black tracking-tight">{credit.role}</h4>
                    <p className="text-indigo-600 font-bold">{credit.projectTitle}</p>
                    <p className="text-muted-foreground pt-1 leading-relaxed">Verified credit imported from the current talent service.</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {talent.verifiedCredits.map((credit) => (
              <div key={credit.id} className="p-6 rounded-3xl border border-border/40 bg-card hover:border-indigo-500/30 transition-all flex items-center justify-between group shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center group-hover:bg-indigo-50 transition-colors">
                    <Video className="w-6 h-6 text-muted-foreground group-hover:text-indigo-600" />
                  </div>
                  <div>
                    <h4 className="font-black text-lg tracking-tight">{credit.projectTitle}</h4>
                    <p className="text-sm text-muted-foreground">{credit.role} • {credit.year}</p>
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant="secondary" className="bg-green-50 text-green-600 border-green-100 font-bold mb-1">
                    Completed
                  </Badge>
                  <p className="text-xs font-black tracking-widest text-muted-foreground uppercase">Verified</p>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="participation" className="pt-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="p-6 rounded-3xl border-border/40 lg:col-span-2">
              <h3 className="text-xl font-black tracking-tight mb-3">Contribution-based production fit</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This profile supports the PostFlow model where talent can work for cash, participation points, or a hybrid offer. These are mock indicators only; real terms should later come from accepted offers, milestone approvals, and the deal room.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-5">
                <div className="rounded-2xl bg-muted/40 border p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Preferred terms</p>
                  <p className="font-black mt-1">{talent.dayRate ? 'Cash / Hybrid' : 'Hybrid / Points'}</p>
                </div>
                <div className="rounded-2xl bg-muted/40 border p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Credit strength</p>
                  <p className="font-black mt-1">{talent.verifiedCredits.length} verified</p>
                </div>
                <div className="rounded-2xl bg-muted/40 border p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground font-bold">Deal readiness</p>
                  <p className="font-black mt-1">{talent.completedDeals ?? 0} deals</p>
                </div>
              </div>
            </Card>
            <Card className="p-6 rounded-3xl border-indigo-100 bg-indigo-50/60 dark:bg-indigo-950/20">
              <h4 className="font-black tracking-tight mb-2">How points should work</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Points should vest only when assigned milestones or deliverables are completed and approved. This keeps talent upside connected to actual project contribution.
              </p>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <section className="pt-12 space-y-8">
        <div className="flex items-center justify-between">
          <h3 className="text-2xl font-black tracking-tight">What producers say</h3>
          <Button variant="link" className="font-bold text-indigo-600" onClick={() => setIsReviewing(true)}>Write a Review</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {reviews.length > 0 ? reviews.map((review) => (
            <Card key={review.id} className="p-6 rounded-3xl border-border/40 shadow-sm">
              <div className="flex gap-4 items-center mb-4">
                <div className="w-10 h-10 rounded-full bg-slate-200" />
                <div>
                  <p className="font-bold text-sm">{review.reviewerName}</p>
                  <p className="text-xs text-muted-foreground">{review.reviewerTitle}</p>
                </div>
                <div className="ml-auto flex gap-0.5">
                  {Array.from({ length: review.rating }).map((_, star) => <Star key={star} className="w-3 h-3 text-amber-500 fill-current" />)}
                </div>
              </div>
              <p className="text-slate-600 italic leading-relaxed">"{review.comment}"</p>
            </Card>
          )) : (
            <Card className="p-6 rounded-3xl border-border/40 shadow-sm md:col-span-2 text-center text-muted-foreground">
              No producer reviews have been added to this mock profile yet.
            </Card>
          )}
        </div>
      </section>

      <HireTalentModal isOpen={isHiring} onClose={() => setIsHiring(false)} talent={talent} />

      <Dialog open={isPlayingShowreel} onOpenChange={setIsPlayingShowreel}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>{talent.showreelTitle ?? 'Showreel preview'}</DialogTitle>
            <DialogDescription>Mock playback for {talent.name}. This keeps the user flow interactive until streaming/media storage is connected.</DialogDescription>
          </DialogHeader>
          <div className="aspect-video rounded-xl overflow-hidden border bg-slate-950 relative">
            <ImageWithFallback src={talent.showreelImageUrl || FALLBACK_SHOWREEL} alt="Showreel" className="w-full h-full object-cover opacity-70" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-3">
              <Play className="w-12 h-12 fill-current" />
              <p className="font-bold">Mock showreel playback active</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isReviewing} onOpenChange={setIsReviewing}>
        <DialogContent className="sm:max-w-[520px]">
          <form onSubmit={handleSubmitReview} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Write a mock producer review</DialogTitle>
              <DialogDescription>This review is stored locally in the public marketplace mock store.</DialogDescription>
            </DialogHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Input name="reviewerName" placeholder="Your name" defaultValue="Demo Producer" required />
              <Input name="reviewerTitle" placeholder="Title / company" defaultValue="Producer, PostFlow Demo" required />
            </div>
            <Input name="rating" type="number" min="1" max="5" defaultValue="5" required />
            <Textarea name="comment" placeholder="Share your review..." className="min-h-[120px]" required />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsReviewing(false)}>Cancel</Button>
              <Button type="submit">Add Review</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

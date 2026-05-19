import { PageShell } from '../components/layouts/PageShell';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { publicMarketplaceService } from '../lib/publicMarketplaceService';
import { ProjectJournal } from '../components/commercial/CommercialModals';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { Star, MessageSquare, List, Bookmark, Play, Award, ChevronRight, Activity, TrendingUp, Globe, Users, DollarSign, ArrowUpRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner@2.0.3';

export function DiscoveryPage() {
  const discoveryProjects = useMemo(() => publicMarketplaceService.listDiscoveryProjects(), []);
  const communityLists = useMemo(() => publicMarketplaceService.listCommunityLists(), []);
  const releasedProjects = discoveryProjects.filter((project) => project.stage === 'released');
  const trendingProjects = discoveryProjects;
  const [playingProjectId, setPlayingProjectId] = useState<string | null>(null);
  const [bookmarkedProjectIds, setBookmarkedProjectIds] = useState<string[]>(() => publicMarketplaceService.getBookmarkedProjectIds());

  const handlePlayTrailer = (projectId: string) => {
    publicMarketplaceService.recordTrailerPlayback(projectId);
    setPlayingProjectId(projectId);
  };

  const handleToggleBookmark = (projectId: string) => {
    const isBookmarked = publicMarketplaceService.toggleProjectBookmark(projectId);
    setBookmarkedProjectIds(publicMarketplaceService.getBookmarkedProjectIds());
    toast.success(isBookmarked ? 'Added to your mock watchlist.' : 'Removed from your mock watchlist.');
  };

  return (
    <PageShell surface="public" className="space-y-10">
      <header className="space-y-4 w-full">
        <Badge className="bg-primary/10 text-primary border-primary/20">Production Showcase</Badge>
        <h1 className="text-4xl font-black tracking-tight">Discover finished productions and the teams behind them</h1>
        <p className="text-xl text-muted-foreground leading-relaxed">
          Explore productions built or managed through PostFlow, including the talent credits, delivery outcomes, and commercial participation context that connect marketplace discovery to real production execution.
        </p>
      </header>

      <section className="relative aspect-[21/9] rounded-2xl overflow-hidden group border shadow-xl">
        <ImageWithFallback
          src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1200&auto=format&fit=crop"
          alt="Featured Release"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-8 text-white">
          <div className="space-y-4">
            <Badge className="bg-amber-500 text-white border-none mb-2">Editor's Choice</Badge>
            <h2 className="text-4xl font-bold tracking-tight">PostFlow Film Festival 2026</h2>
            <p className="text-lg text-slate-200">
              A curated showcase of productions moving from recruitment and delivery into release, audience discovery, and earnings participation.
            </p>
            <div className="flex flex-wrap gap-3 items-center">
              <Button className="bg-white text-black hover:bg-slate-100 px-6 font-semibold" onClick={() => handlePlayTrailer('c-proj-1')}>
                <Play className="w-4 h-4 mr-2 fill-current" />
                Watch Trailer
              </Button>
              <Link to="/marketplace">
                <Button variant="outline" className="border-white/40 hover:bg-white/10 font-semibold backdrop-blur-sm">
                  Explore Lineup
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: 'Active Projects', value: '1,284', change: '+12%', icon: Globe, color: 'text-blue-500' },
          { label: 'Tracked Revenue', value: '$42.5M', change: '+8%', icon: DollarSign, color: 'text-green-500' },
          { label: 'Verified Talent', value: '25,400', change: '+5%', icon: Users, color: 'text-purple-500' },
          { label: 'Participation Uplift', value: '14.2%', change: '+3%', icon: TrendingUp, color: 'text-amber-500' },
        ].map((stat) => (
          <Card key={stat.label} className="p-4 border-border/50 bg-card/50 flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">{stat.label}</p>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-black">{stat.value}</span>
                <span className="text-[10px] font-bold text-green-600 flex items-center">
                  <ArrowUpRight className="w-3 h-3" />
                  {stat.change}
                </span>
              </div>
            </div>
            <div className={`w-10 h-10 rounded-xl bg-muted/50 flex items-center justify-center ${stat.color}`}>
              <stat.icon className="w-5 h-5" />
            </div>
          </Card>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-12">
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">Released productions</h3>
              <Link to="/marketplace">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 font-medium">
                  See All <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {releasedProjects.map((project) => (
                <Card key={project.id} className="overflow-hidden border-border/50 group hover:border-primary/50 transition-colors">
                  <div className="aspect-[16/9] relative overflow-hidden">
                    <ImageWithFallback
                      src={project.posterUrl || ''}
                      alt={project.title}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-6">
                      <div className="flex items-center justify-between text-white">
                        <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-1 rounded-md">
                          <Star className="w-3.5 h-3.5 text-yellow-400 fill-current" />
                          <span className="font-bold text-sm">{project.rating}</span>
                        </div>
                        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md px-2 py-1 rounded-md">
                          <MessageSquare className="w-3.5 h-3.5 opacity-80" />
                          <span className="text-xs">{project.reviewCount} Reviews</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-6 bg-card/50">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-bold text-xl">{project.title}</h4>
                      <Badge variant="outline">{project.format}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2 mb-4">{project.synopsis}</p>
                    <div className="flex flex-wrap gap-1">
                      {project.genre.map((genre) => (
                        <span key={genre} className="text-[10px] font-black uppercase tracking-widest text-primary/70">{genre}</span>
                      ))}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section className="p-8 rounded-3xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-white shadow-lg">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop" alt="Talent" className="w-full h-full object-cover" />
              </div>
              <div>
                <h3 className="text-xl font-bold">Talent Success Story: Marcus Chen</h3>
                <p className="text-sm text-muted-foreground">How one colorist leveraged PostFlow to work on 3 global titles in 2025.</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                ['14', 'Verified Credits'],
                ['$120k', 'Cash + participation'],
                ['4.9', 'Avg. Producer Rating'],
              ].map(([value, label]) => (
                <div key={label} className="p-4 rounded-xl bg-white dark:bg-slate-900 shadow-sm border border-border/40 text-center">
                  <p className="text-2xl font-black text-indigo-600">{value}</p>
                  <p className="text-[10px] font-bold uppercase text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400 italic">
              "PostFlow completely changed how I manage my freelance career. The transparency in contracts and the ability to showcase my work directly linked to the actual production ledger has been a game changer."
            </p>
          </section>

          <section className="space-y-6 pt-6 border-t">
            <div className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              <h3 className="text-xl font-semibold">Production Spotlight: Neon Shadows</h3>
            </div>
            <ProjectJournal projectId="c-proj-1" />
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-semibold">Curated production lists</h3>
              <Link to="/marketplace">
                <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80 font-medium">
                  View All <List className="w-4 h-4 ml-1" />
                </Button>
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {communityLists.map((list) => (
                <div key={list.title} className="p-5 rounded-2xl border bg-card/40 shadow-sm opacity-80">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h4 className="font-semibold text-base">{list.title}</h4>
                      <p className="text-xs text-muted-foreground">Curated by <span className="text-foreground/80 font-medium">{list.author}</span></p>
                    </div>
                    <Badge variant="secondary" className="text-[10px] bg-primary/10 text-primary border-none">{list.count} Titles</Badge>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section className="space-y-6">
            <h3 className="text-xl font-semibold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Trending Titles
            </h3>
            <div className="space-y-4">
              {trendingProjects.slice(0, 5).map((project, idx) => (
                <div key={project.id} className="flex gap-4 group items-center p-2 rounded-xl hover:bg-muted/50 transition-colors">
                  <span className="text-3xl font-black text-muted-foreground/20 w-8 group-hover:text-primary/30 transition-colors">
                    {idx + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-sm truncate group-hover:text-primary transition-colors">
                      {project.title}
                    </h4>
                    <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                      <span className="flex items-center gap-0.5 font-bold">
                        <Star className="w-2.5 h-2.5 fill-current text-yellow-500" />
                        {project.rating || 'New'}
                      </span>
                      <span>•</span>
                      <span className="font-medium">{project.genre[0]}</span>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleToggleBookmark(project.id)}
                    title={bookmarkedProjectIds.includes(project.id) ? 'Remove from mock watchlist' : 'Add to mock watchlist'}
                  >
                    <Bookmark className={`w-4 h-4 ${bookmarkedProjectIds.includes(project.id) ? 'text-primary fill-current' : 'text-muted-foreground hover:text-primary'}`} />
                  </Button>
                </div>
              ))}
            </div>
          </section>

          <Card className="p-6 bg-gradient-to-br from-indigo-600 to-indigo-800 text-white border-none shadow-xl overflow-hidden relative">
            <div className="absolute -right-4 -bottom-4 opacity-10 rotate-12">
              <Award className="w-32 h-32" />
            </div>
            <Award className="w-10 h-10 text-white/90 mb-4" />
            <h3 className="text-xl font-bold mb-2 tracking-tight">Verified Credits</h3>
            <p className="text-sm text-indigo-100 mb-6 leading-relaxed">
              Every role you play on PostFlow is recorded as a verified credit on your public person page. Build your reputation and get discovered by top studios.
            </p>
            <Link to="/signup">
              <Button className="w-full bg-white text-indigo-700 hover:bg-slate-100 font-bold">
                Claim Your Credits
              </Button>
            </Link>
          </Card>
        </div>
      </div>

      <Dialog open={!!playingProjectId} onOpenChange={() => setPlayingProjectId(null)}>
        <DialogContent className="sm:max-w-[720px]">
          <DialogHeader>
            <DialogTitle>Mock trailer player</DialogTitle>
            <DialogDescription>
              This simulates trailer playback for the selected discovery title and records a local mock play event.
            </DialogDescription>
          </DialogHeader>
          <div className="aspect-video rounded-xl overflow-hidden border bg-slate-950 relative">
            <ImageWithFallback
              src={discoveryProjects.find((project) => project.id === playingProjectId)?.posterUrl || ''}
              alt="Trailer preview"
              className="w-full h-full object-cover opacity-70"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-3">
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                <Play className="w-8 h-8 fill-current" />
              </div>
              <p className="font-bold">{discoveryProjects.find((project) => project.id === playingProjectId)?.title}</p>
              <p className="text-xs text-white/70">Mock playback active</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

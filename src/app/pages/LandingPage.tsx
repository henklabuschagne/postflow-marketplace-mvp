
import React, { useMemo } from 'react';
import { Link } from 'react-router';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  PlayCircle, 
  Shield, 
  Zap, 
  Globe, 
  Users, 
  TrendingUp, 
  ArrowRight, 
  Cpu, 
  Video, 
  CreditCard, 
  Lock,
  ChevronRight,
  Sparkles,
  HandCoins,
  ClipboardCheck,
  PackageCheck,
  CheckCircle2
} from 'lucide-react';
import { motion } from 'motion/react';
import { ImageWithFallback } from '../components/figma/ImageWithFallback';
import { publicMarketplaceService } from '../lib/publicMarketplaceService';

export function LandingPage() {
  const stats = useMemo(() => publicMarketplaceService.getLandingStats(), []);
  const featuredProjects = useMemo(() => publicMarketplaceService.getFeaturedLandingProjects(), []);
  const featuredTalent = useMemo(() => publicMarketplaceService.listTalent({}).slice(0, 3), []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden py-24">
        {/* Background Gradients */}
        <div className="absolute inset-0 z-0">
          <div className="absolute top-0 -left-1/4 w-1/2 h-full bg-indigo-500/10 blur-[120px] rounded-full" />
          <div className="absolute bottom-0 -right-1/4 w-1/2 h-full bg-purple-500/10 blur-[120px] rounded-full" />
        </div>

        <div className="w-full px-6 md:px-12 relative z-10 text-center space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="outline" className="mb-4 bg-indigo-50/50 dark:bg-indigo-900/10 border-indigo-200/50 text-indigo-600 dark:text-indigo-400 px-4 py-1.5 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 mr-2 inline-block" />
              Production Marketplace + End-to-End Delivery
            </Badge>
          </motion.div>
          
          <motion.h1 
            className="text-5xl md:text-7xl lg:text-8xl font-black tracking-tight text-foreground leading-[1.1]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            Build productions. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600">
              Recruit talent. Share upside.
            </span>
          </motion.h1>
          
          <motion.p 
            className="text-xl md:text-2xl text-muted-foreground leading-relaxed w-full"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            Create movies, series, and video projects; recruit verified talent; manage deliverables end-to-end; and define clear cash, points, or hybrid participation terms for every production.
          </motion.p>
          
          <motion.div 
            className="flex flex-wrap justify-center gap-4 pt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <Link to="/signup">
              <Button size="lg" className="h-16 px-10 text-xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-xl shadow-indigo-200 dark:shadow-none">
                Start a Production
                <ArrowRight className="ml-2 w-6 h-6" />
              </Button>
            </Link>
            <Link to="/marketplace">
              <Button size="lg" variant="outline" className="h-16 px-10 text-xl font-bold border-border/60 backdrop-blur-sm">
                Explore Marketplace
              </Button>
            </Link>
          </motion.div>

          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-3 max-w-5xl mx-auto pt-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
          >
            {[
              ['Hiring Projects', stats.projectsHiring],
              ['Open Roles', stats.openRoles],
              ['Verified Talent', stats.verifiedTalent],
              ['Avg Rating', stats.averageRating],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-border/50 bg-card/60 p-4 backdrop-blur-sm">
                <p className="text-2xl font-black">{value}</p>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">{label}</p>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Abstract Preview Image */}
        <motion.div 
          className="w-full px-6 md:px-12 mt-20 relative z-10"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-3xl blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>
            <div className="relative rounded-3xl overflow-hidden border border-border/40 shadow-2xl">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1619097647550-0fe7f031c18b?q=80&w=1200&auto=format&fit=crop"
                alt="PostFlow Platform"
                className="w-full aspect-[21/9] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-transparent flex items-end p-12">
                <div className="flex items-center gap-6 text-white">
                  <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center">
                    <PlayCircle className="w-8 h-8" />
                  </div>
                  <div>
                    <p className="text-sm font-bold uppercase tracking-widest text-white/70">Platform Intro</p>
                    <p className="text-2xl font-bold">See the Production Journey</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Trust Badges */}
      <section className="py-16 border-y border-border/40 bg-muted/30">
        <div className="w-full px-6 md:px-12 text-center space-y-12">
          <p className="text-sm font-black uppercase tracking-[0.3em] text-muted-foreground">Built for creators, studios, and production teams</p>
          <div className="flex flex-wrap justify-center items-center gap-16 md:gap-32 opacity-50 grayscale transition-all hover:grayscale-0 hover:opacity-100">
             <div className="text-2xl font-black italic">UNIVERSAL</div>
             <div className="text-2xl font-black italic">NEON STUDIOS</div>
             <div className="text-2xl font-black italic">META FILM</div>
             <div className="text-2xl font-black italic">PRIME COLLECTIVE</div>
          </div>
        </div>
      </section>

      {/* End-to-end Production Journey */}
      <section className="py-24 w-full px-6 md:px-12 bg-background">
        <div className="max-w-5xl mb-10">
          <Badge variant="outline" className="mb-3 bg-indigo-50 text-indigo-700 border-indigo-100">How PostFlow works</Badge>
          <h2 className="text-4xl md:text-5xl font-black tracking-tight">From idea to delivery to participation payouts.</h2>
          <p className="text-lg text-muted-foreground mt-4 leading-relaxed">
            PostFlow is not only a job board. It connects project creation, talent recruitment, deliverable management, approvals, delivery, and contribution-based participation in one production journey.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            { title: 'Create production', text: 'Define the movie, series, short, or visual album and its delivery structure.', Icon: Video },
            { title: 'Recruit talent', text: 'Open roles with cash, points, or hybrid participation terms.', Icon: Users },
            { title: 'Manage delivery', text: 'Track deliverables, versions, reviews, approvals, and final packages.', Icon: PackageCheck },
            { title: 'Distribute value', text: 'Award approved participation points and explain payout triggers.', Icon: HandCoins },
          ].map(({ title, text, Icon }) => (
            <div key={title} className="rounded-[2rem] border border-border/50 bg-card/70 p-6 shadow-sm">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center mb-5">
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-black tracking-tight">{title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed mt-2">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 rounded-3xl border border-indigo-100 bg-indigo-50/60 dark:bg-indigo-950/20 p-6 flex flex-col md:flex-row md:items-center gap-4">
          <CheckCircle2 className="w-8 h-8 text-indigo-600 shrink-0" />
          <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
            Participation points are presented as a production participation model, not as a replacement for the existing project/deliverable workflow. The working project engine remains the operational core.
          </p>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-32 w-full px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-12">
          <div className="space-y-6 p-10 rounded-[2.5rem] border border-border/40 bg-card/50 hover:border-indigo-500/30 transition-all hover:shadow-2xl hover:shadow-indigo-500/5">
            <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 mb-8">
              <Video className="w-8 h-8" />
            </div>
            <h3 className="text-3xl font-black tracking-tight">Production Ready</h3>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Integrated workflows for episodes, sequences, and shots. Manage your creative team with tools built for actual post-production.
            </p>
          </div>
          <div className="space-y-6 p-10 rounded-[2.5rem] border border-border/40 bg-card/50 hover:border-purple-500/30 transition-all hover:shadow-2xl hover:shadow-purple-500/5">
            <div className="w-16 h-16 rounded-3xl bg-purple-500/10 flex items-center justify-center text-purple-600 mb-8">
              <TrendingUp className="w-8 h-8" />
            </div>
            <h3 className="text-3xl font-black tracking-tight">Marketplace First</h3>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Bridge the gap between project discovery and execution. Create productions, recruit talent, manage deliverables, and clarify cash/points/hybrid participation in one flow.
            </p>
          </div>
          <div className="space-y-6 p-10 rounded-[2.5rem] border border-border/40 bg-card/50 hover:border-pink-500/30 transition-all hover:shadow-2xl hover:shadow-pink-500/5">
            <div className="w-16 h-16 rounded-3xl bg-pink-500/10 flex items-center justify-center text-pink-600 mb-8">
              <Cpu className="w-8 h-8" />
            </div>
            <h3 className="text-3xl font-black tracking-tight">Financial Clarity</h3>
            <p className="text-xl text-muted-foreground leading-relaxed">
              Clarify cash, hybrid, and participation-point terms so contributors understand how approved work can share in future project earnings.
            </p>
          </div>
        </div>
      </section>

      {/* Live Marketplace Preview */}
      <section className="py-20 w-full px-6 md:px-12 border-y border-border/40 bg-muted/20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <Badge variant="outline" className="mb-3">Mock marketplace data</Badge>
            <h2 className="text-4xl font-black tracking-tight">Featured hiring productions</h2>
            <p className="text-muted-foreground text-lg">The landing page now reads from the same public marketplace mock service as Marketplace and Discovery.</p>
          </div>
          <Link to="/marketplace">
            <Button variant="outline" className="gap-2">View Marketplace <ChevronRight className="w-4 h-4" /></Button>
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredProjects.map((project) => (
            <div key={project.id} className="rounded-3xl border bg-card overflow-hidden shadow-sm">
              <ImageWithFallback src={project.posterUrl || ''} alt={project.title} className="aspect-video w-full object-cover" />
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-black text-xl">{project.title}</h3>
                  <Badge variant="secondary" className="capitalize">{project.stage.replace('-', ' ')}</Badge>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">{project.synopsis}</p>
                <div className="flex flex-wrap gap-2">
                  {project.openRoles.slice(0, 2).map((role) => <Badge key={role.id} variant="outline">{role.title}</Badge>)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Discovery & Marketplace Callout */}
      <section className="py-32 bg-slate-950 text-white overflow-hidden relative">
        <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 pointer-events-none">
          <ImageWithFallback
            src="https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=1200&auto=format&fit=crop"
            alt="Cinematic Background"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="w-full px-6 md:px-12 relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
          <div className="space-y-10">
            <Badge className="bg-white/10 text-white border-white/20 px-4 py-1.5 backdrop-blur-md">
              Public Marketplace
            </Badge>
            <h2 className="text-5xl md:text-6xl font-black tracking-tight leading-tight">
              Open Discovery. <br />
              <span className="text-indigo-400">Professional Talent.</span>
            </h2>
            <p className="text-2xl text-slate-300 leading-relaxed">
              Anyone can browse projects and talent. The PostFlow Talent Network ensures professional standards through a verified production history.
            </p>
            <div className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 rounded-2xl bg-indigo-500 flex items-center justify-center shrink-0">
                  <Globe className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-xl font-bold">Global Discovery</h4>
                  <p className="text-lg text-slate-400">Browse productions from LA to Seoul.</p>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 rounded-2xl bg-purple-500 flex items-center justify-center shrink-0">
                  <Users className="w-7 h-7" />
                </div>
                <div>
                  <h4 className="text-xl font-bold">Verified Talent Network</h4>
                  <p className="text-lg text-slate-400">Showreels linked directly to project history.</p>
                </div>
              </div>
            </div>
            <Link to="/marketplace">
              <Button size="lg" className="h-16 px-10 text-xl font-bold bg-white text-indigo-950 hover:bg-slate-100 mt-8 shadow-xl shadow-white/5">
                Browse the Marketplace
              </Button>
            </Link>
          </div>
          
          <div className="relative">
            <div className="aspect-[4/5] rounded-[3rem] overflow-hidden border border-white/10 shadow-[0_0_100px_rgba(79,70,229,0.2)] rotate-2">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1542204172-373a441556a5?q=80&w=800&auto=format&fit=crop"
                alt="Talent Network"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="absolute -bottom-10 -left-10 p-10 rounded-[2rem] bg-white text-indigo-950 shadow-2xl -rotate-2 max-w-[300px]">
              <p className="text-sm font-black uppercase tracking-widest opacity-60 mb-3">Top Performer</p>
              <p className="text-2xl font-black tracking-tight mb-2">{featuredTalent[0]?.name ?? 'Marcus Chen'}</p>
              <p className="text-md font-bold text-indigo-600 mb-6">{featuredTalent[0]?.role ?? 'Senior Colorist'}</p>
              <div className="flex gap-2">
                {[1,2,3,4,5,6].map(i => <div key={i} className="w-1.5 h-4 bg-indigo-600 rounded-full" />)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-48 w-full px-6 md:px-12 text-center">
        <div className="w-full space-y-12">
          <h2 className="text-5xl md:text-7xl font-black tracking-tight leading-tight">Ready to orchestrate your next title?</h2>
          <p className="text-2xl text-muted-foreground leading-relaxed">
            Launch productions with the talent, workflow, review, delivery, and participation model in one clear operating layer.
          </p>
          <div className="flex flex-wrap justify-center gap-6 pt-8">
            <Link to="/signup">
              <Button size="lg" className="h-20 px-16 text-2xl font-bold bg-indigo-600 hover:bg-indigo-700 shadow-2xl shadow-indigo-500/20">
                Get Started Now
              </Button>
            </Link>
            <Link to="/login">
              <Button size="lg" variant="ghost" className="h-20 px-16 text-2xl font-bold">
                Existing User? Sign In
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

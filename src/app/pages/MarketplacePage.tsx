import { PageShell } from '../components/layouts/PageShell';
import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { publicMarketplaceService } from '../lib/publicMarketplaceService';
import { CommercialProjectCard, RoleItem, CommercialViability } from '../components/commercial/CommercialComponents';
import { ApplicationFlowExplainer, RoleApplicationTerms } from '../components/commercial/MarketplaceApplicationFlow';
import { MarketplaceCompensationSummary } from '../components/participation/ParticipationModelCards';
import { ApplyModal } from '../components/commercial/CommercialModals';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Search, Filter, Sparkles, Globe, X, Info, LayoutGrid, Building2, ChevronDown, List } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { CommercialProject, CommercialRole } from '../types/commercial.types';

const BUDGET_BANDS = ['all', 'ultra-low', 'low', 'medium', 'high', 'blockbuster'] as const;
const STAGES = ['all', 'development', 'pre-production', 'production', 'post-production', 'released'] as const;

export function MarketplacePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState<CommercialProject | null>(null);
  const [applyingRole, setApplyingRole] = useState<CommercialRole | null>(null);
  const [currentStudio, setCurrentStudio] = useState<string | null>(null);
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [selectedStage, setSelectedStage] = useState<(typeof STAGES)[number]>('all');
  const [selectedBudget, setSelectedBudget] = useState<(typeof BUDGET_BANDS)[number]>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const studios = useMemo(() => publicMarketplaceService.listStudios(), []);
  const genres = useMemo(() => publicMarketplaceService.listGenres(), []);

  const openProjects = useMemo(() => publicMarketplaceService.listMarketplaceProjects({
    search: searchQuery,
    studio: currentStudio,
    genre: selectedGenre,
    stage: selectedStage,
    budgetBand: selectedBudget,
    openOnly: true,
  }), [searchQuery, currentStudio, selectedGenre, selectedStage, selectedBudget]);

  const handleApply = (role: CommercialRole) => {
    setApplyingRole(role);
  };

  const clearFilters = () => {
    setCurrentStudio(null);
    setSelectedGenre(null);
    setSelectedStage('all');
    setSelectedBudget('all');
    setSearchQuery('');
  };

  return (
    <PageShell surface="public">
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 p-12 text-white border border-white/10 shadow-2xl">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Globe className="w-64 h-64" />
        </div>
        <div className="relative z-10 space-y-4">
          <Badge className="bg-primary/20 text-primary-foreground border-primary/30 backdrop-blur-md px-3 py-1">
            <Sparkles className="w-3 h-3 mr-2" />
            PostFlow Global Marketplace
          </Badge>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Build the future of <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-purple-400">cinema together.</span>
          </h1>
          <p className="text-lg text-slate-300 leading-relaxed">
            Discover premium productions worldwide, apply for open roles, and structure transparent compensation with professional infrastructure.
          </p>
          <div className="flex flex-wrap gap-4 pt-4">
            <Link to="/signup">
              <Button size="lg" className="bg-white text-indigo-900 hover:bg-slate-100 font-semibold">
                Post a Project
              </Button>
            </Link>
            <Link to="/talent">
              <Button size="lg" variant="outline" className="border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white font-semibold shadow-sm">
                Browse Talent
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <ApplicationFlowExplainer />

      <div className="flex flex-col md:flex-row gap-4 items-center justify-between sticky top-0 z-20 bg-background/80 backdrop-blur-sm py-2">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 shrink-0 border-indigo-500/30 bg-indigo-50/50 hover:bg-indigo-100">
                <Building2 className="w-4 h-4 text-indigo-600" />
                <span className="max-w-[120px] truncate">{currentStudio || 'Global Network'}</span>
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={() => setCurrentStudio(null)}>
                <Globe className="w-4 h-4 mr-2" />
                Global Network
              </DropdownMenuItem>
              {studios.map((studio) => (
                <DropdownMenuItem key={studio} onClick={() => setCurrentStudio(studio)}>
                  <div className="w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold text-white mr-2 bg-indigo-600">
                    {studio.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                  </div>
                  {studio}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="relative flex-1 w-full md:min-w-[300px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by title, genre, or role..."
              className="pl-10 h-11 shadow-sm"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
        </div>
        <div className="flex gap-2 w-full md:w-auto">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 shadow-sm">
                <Filter className="w-4 h-4" />
                Filters
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Stage</DropdownMenuLabel>
              {STAGES.map((stage) => (
                <DropdownMenuItem key={stage} onClick={() => setSelectedStage(stage)}>
                  <span className="capitalize">{stage.replace('-', ' ')}</span>
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuLabel>Budget</DropdownMenuLabel>
              {BUDGET_BANDS.map((budget) => (
                <DropdownMenuItem key={budget} onClick={() => setSelectedBudget(budget)}>
                  <span className="capitalize">{budget.replace('-', ' ')}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" className="h-11 gap-2 shadow-sm" onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}>
            {viewMode === 'grid' ? <LayoutGrid className="w-4 h-4" /> : <List className="w-4 h-4" />}
            {viewMode === 'grid' ? 'Grid' : 'List'}
          </Button>
        </div>
      </div>

      {(currentStudio || selectedGenre || searchQuery || selectedStage !== 'all' || selectedBudget !== 'all') && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active filters</span>
          {currentStudio && <Badge variant="secondary">Studio: {currentStudio}</Badge>}
          {selectedGenre && <Badge variant="secondary">Genre: {selectedGenre}</Badge>}
          {selectedStage !== 'all' && <Badge variant="secondary">Stage: {selectedStage.replace('-', ' ')}</Badge>}
          {selectedBudget !== 'all' && <Badge variant="secondary">Budget: {selectedBudget.replace('-', ' ')}</Badge>}
          {searchQuery && <Badge variant="secondary">Search: {searchQuery}</Badge>}
          <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={clearFilters}>
            <X className="w-3 h-3" />
            Clear
          </Button>
        </div>
      )}

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {currentStudio && (
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white bg-indigo-600">
                {currentStudio.split(' ').map((part) => part[0]).join('').slice(0, 2)}
              </div>
            )}
            <h2 className="text-2xl font-semibold">
              {currentStudio ? `${currentStudio} Productions` : 'Featured Productions'}
            </h2>
          </div>
          <span className="text-sm text-muted-foreground">{openProjects.length} projects hiring now</span>
        </div>

        <div className={viewMode === 'grid'
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500"
          : "space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500"
        }>
          {openProjects.length > 0 ? openProjects.map((project) => (
            <CommercialProjectCard
              key={project.id}
              project={project}
              onViewDetails={() => setSelectedProject(project)}
            />
          )) : (
            <div className="col-span-full py-20 text-center space-y-4">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                <Building2 className="w-8 h-8 text-muted-foreground opacity-20" />
              </div>
              <p className="text-muted-foreground font-medium">No projects found for this selection.</p>
              <Button variant="link" onClick={clearFilters}>Clear filters</Button>
            </div>
          )}
        </div>
      </div>

      <Dialog open={!!selectedProject} onOpenChange={() => setSelectedProject(null)}>
        <DialogContent className="sm:max-w-[650px] max-h-[85vh] overflow-y-auto">
          {selectedProject && (
            <div className="space-y-6">
              <DialogHeader>
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="uppercase text-[10px]">{selectedProject.format}</Badge>
                  <Badge className="bg-primary/10 text-primary border-primary/20 text-[10px]">{selectedProject.stage.replace('-', ' ')}</Badge>
                </div>
                <DialogTitle className="text-2xl font-black tracking-tight">{selectedProject.title}</DialogTitle>
              </DialogHeader>

              <div className="space-y-6">
                <div className="relative aspect-video rounded-xl overflow-hidden border">
                  <img
                    src={selectedProject.posterUrl}
                    alt={selectedProject.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                    <p className="text-white text-sm font-medium line-clamp-2">
                      {selectedProject.synopsis}
                    </p>
                  </div>
                </div>

                <MarketplaceCompensationSummary project={selectedProject} />

                <CommercialViability project={selectedProject} />

                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Open Roles</h4>
                    <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-100">Mock applications enabled</Badge>
                  </div>
                  <div className="space-y-2">
                    {selectedProject.openRoles.map((role) => (
                      <div key={role.id} className="space-y-2">
                        <RoleItem
                          role={role}
                          onApply={handleApply}
                        />
                        <RoleApplicationTerms role={role} project={selectedProject} />
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Info className="w-3 h-3" />
                    Applications are captured in the mock marketplace store and can be replaced by the real API later without changing the page flow.
                  </p>
                </div>

                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950">
                  <p className="font-semibold">Producer review happens inside the signed-in Deal Room.</p>
                  <p className="mt-1 text-indigo-800/80">Public applicants can apply here, while producers review, shortlist, make offers, and staff productions from the internal commercial workspace.</p>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <ApplyModal
        isOpen={!!applyingRole}
        onClose={() => setApplyingRole(null)}
        role={applyingRole}
        project={selectedProject}
      />

      <div className="pt-8">
        <h3 className="text-lg font-medium mb-4">Browse by Genre</h3>
        <div className="flex flex-wrap gap-2">
          {genres.map((genre) => (
            <Badge
              key={genre}
              variant={selectedGenre === genre ? 'default' : 'secondary'}
              className="px-4 py-2 cursor-pointer hover:bg-secondary/80 transition-colors text-sm"
              onClick={() => setSelectedGenre(selectedGenre === genre ? null : genre)}
            >
              {genre}
            </Badge>
          ))}
        </div>
      </div>
    </PageShell>
  );
}

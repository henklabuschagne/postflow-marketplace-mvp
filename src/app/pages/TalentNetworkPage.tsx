import { PageShell } from '../components/layouts/PageShell';
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { publicMarketplaceService } from '../lib/publicMarketplaceService';
import { TalentCard } from '../components/commercial/CommercialComponents';
import { HireTalentModal } from '../components/commercial/CommercialModals';
import { TalentComparisonView } from '../components/commercial/TalentComparisonView';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { Search, SlidersHorizontal, MapPin, Zap, Target, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '../components/ui/dropdown-menu';
import { Badge } from '../components/ui/badge';
import { TalentProfile } from '../types/commercial.types';
import { toast } from 'sonner@2.0.3';

const TALENT_TABS = ['All Talent', 'Editorial', 'Camera', 'Cast', 'Sound', 'VFX', 'Color', 'Art Dept'];

export function TalentNetworkPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all talent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTalent, setSelectedTalent] = useState<TalentProfile | null>(null);
  const [comparisonList, setComparisonList] = useState<TalentProfile[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [locationFilter, setLocationFilter] = useState<string | null>(null);
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'busy' | 'not-looking'>('all');

  const talentLocations = useMemo(() => publicMarketplaceService.listTalentLocations(), []);

  const filteredTalent = useMemo(() => publicMarketplaceService.listTalent({
    search: searchQuery,
    department: activeTab,
    location: locationFilter,
    availability: availabilityFilter,
  }), [activeTab, searchQuery, locationFilter, availabilityFilter]);

  const handleViewProfile = (id: string) => {
    navigate(`/talent/${id}`);
  };

  const handleAddToCompare = (talent: TalentProfile) => {
    if (comparisonList.find((existingTalent) => existingTalent.id === talent.id)) {
      toast.error(`${talent.name} is already in the comparison list.`);
      return;
    }
    if (comparisonList.length >= 4) {
      toast.error('You can compare up to 4 candidates at once.');
      return;
    }
    setComparisonList([...comparisonList, talent]);
    toast.success(`Added ${talent.name} to comparison.`);
  };

  const handleRemoveFromCompare = (id: string) => {
    setComparisonList(comparisonList.filter((talent) => talent.id !== id));
  };

  const clearFilters = () => {
    setSearchQuery('');
    setActiveTab('all talent');
    setLocationFilter(null);
    setAvailabilityFilter('all');
  };

  return (
    <PageShell surface="public">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <Badge variant="outline" className="text-primary border-primary/20 bg-primary/5">
            <Zap className="w-3 h-3 mr-1 fill-current" />
            Verified Talent
          </Badge>
          <h1 className="text-3xl font-bold tracking-tight">Talent Network</h1>
          <p className="text-muted-foreground">Hire verified professionals across all production departments.</p>
        </div>
        <div className="flex gap-2">
          {comparisonList.length > 0 && (
            <Button
              variant="outline"
              className="gap-2 border-primary/50 text-primary hover:bg-primary/5 animate-in slide-in-from-right-4"
              onClick={() => setIsComparing(true)}
            >
              <Target className="w-4 h-4" />
              Compare ({comparisonList.length})
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, skill, role, or credit..."
            className="pl-10 h-11 shadow-sm"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 shadow-sm">
                <MapPin className="w-4 h-4" />
                {locationFilter ?? 'Location'}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setLocationFilter(null)}>All Locations</DropdownMenuItem>
              <DropdownMenuSeparator />
              {talentLocations.map((location) => (
                <DropdownMenuItem key={location} onClick={() => setLocationFilter(location)}>{location}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-11 gap-2 shadow-sm">
                <SlidersHorizontal className="w-4 h-4" />
                More Filters
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Availability</DropdownMenuLabel>
              {(['all', 'available', 'busy', 'not-looking'] as const).map((availability) => (
                <DropdownMenuItem key={availability} onClick={() => setAvailabilityFilter(availability)}>
                  <span className="capitalize">{availability.replace('-', ' ')}</span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex gap-2 border-b overflow-x-auto pb-px scrollbar-hide">
        {TALENT_TABS.map((tab) => {
          const key = tab.toLowerCase();
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(key)}
              className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${
                activeTab === key
                  ? 'border-primary text-primary'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {(searchQuery || activeTab !== 'all talent' || locationFilter || availabilityFilter !== 'all') && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active filters</span>
          {activeTab !== 'all talent' && <Badge variant="secondary">Department: {activeTab}</Badge>}
          {locationFilter && <Badge variant="secondary">Location: {locationFilter}</Badge>}
          {availabilityFilter !== 'all' && <Badge variant="secondary">Availability: {availabilityFilter.replace('-', ' ')}</Badge>}
          {searchQuery && <Badge variant="secondary">Search: {searchQuery}</Badge>}
          <Button variant="ghost" size="sm" className="h-7 gap-1" onClick={clearFilters}>
            <X className="w-3 h-3" />
            Clear
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 3xl:grid-cols-6 gap-6">
        {filteredTalent.length > 0 ? filteredTalent.map((talent) => (
          <TalentCard
            key={talent.id}
            talent={talent}
            onViewProfile={handleViewProfile}
            onCompare={handleAddToCompare}
          />
        )) : (
          <div className="col-span-full py-20 text-center space-y-4">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
              <Search className="w-8 h-8 text-muted-foreground opacity-20" />
            </div>
            <p className="text-muted-foreground font-medium">No talent matched this selection.</p>
            <Button variant="link" onClick={clearFilters}>Clear filters</Button>
          </div>
        )}
      </div>

      <HireTalentModal
        isOpen={!!selectedTalent}
        onClose={() => setSelectedTalent(null)}
        talent={selectedTalent}
      />

      {isComparing && (
        <TalentComparisonView
          talentList={comparisonList}
          onRemove={handleRemoveFromCompare}
          onClose={() => setIsComparing(false)}
          onViewDetail={handleViewProfile}
          onAddCandidate={() => setIsComparing(false)}
          onHire={(talent) => {
            setIsComparing(false);
            setSelectedTalent(talent);
          }}
        />
      )}
    </PageShell>
  );
}

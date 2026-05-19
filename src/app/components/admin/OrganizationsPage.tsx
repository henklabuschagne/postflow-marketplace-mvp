import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Building2, Plus, Users, Settings } from 'lucide-react';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';

interface OrganizationsPageProps {
  onSelectOrganization: (orgId: string) => void;
}

export function OrganizationsPage({ onSelectOrganization }: OrganizationsPageProps) {
  const organizations = [
    { id: 'org-1', name: 'Apex Post Studios', members: 15, projects: 8, plan: 'Professional', status: 'active', storage: '128 GB' },
    { id: 'org-2', name: 'Meridian Pictures', members: 42, projects: 14, plan: 'Enterprise', status: 'active', storage: '2.1 TB' },
    { id: 'org-3', name: 'Sunbird Media', members: 8, projects: 3, plan: 'Starter', status: 'active', storage: '45 GB' },
    { id: 'org-4', name: 'Iron Gate Studios', members: 67, projects: 22, plan: 'Enterprise', status: 'active', storage: '4.7 TB' },
    { id: 'org-5', name: 'Coastal Sound & Vision', members: 12, projects: 5, plan: 'Professional', status: 'active', storage: '210 GB' },
    { id: 'org-6', name: 'Redwood Post', members: 31, projects: 9, plan: 'Professional', status: 'active', storage: '890 GB' },
    { id: 'org-7', name: 'Nimbus Creative', members: 5, projects: 2, plan: 'Starter', status: 'trial', storage: '12 GB' },
    { id: 'org-8', name: 'Pinnacle Films', members: 0, projects: 0, plan: 'Starter', status: 'inactive', storage: '0 GB' },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            Organizations
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Manage all organizations on the platform
          </p>
        </div>
        <Button onClick={() => toast.info('Create Organization', { description: 'Organization creation will be available when connected to a backend.' })}>
          <Plus className="w-4 h-4 mr-2" />
          New Organization
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {organizations.map((org) => (
          <Card
            key={org.id}
            className="p-6 cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => onSelectOrganization(org.id)}
          >
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <Button variant="ghost" size="icon" onClick={() => toast(`Opening ${org.name} settings`)}>
                <Settings className="w-4 h-4" />
              </Button>
            </div>
            <h3 className="font-semibold text-lg mb-2">{org.name}</h3>
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="secondary" className={
                org.status === 'active' ? 'bg-green-500/10 text-green-600' :
                org.status === 'trial' ? 'bg-amber-500/10 text-amber-600' :
                'bg-gray-500/10 text-gray-600'
              }>
                {org.status === 'trial' ? 'Trial' : org.status === 'active' ? org.plan : 'Inactive'}
              </Badge>
            </div>
            <div className="space-y-1 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                <span>{org.members} members</span>
              </div>
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                <span>{org.projects} projects</span>
              </div>
              <div className="text-xs mt-1">{org.storage} used</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
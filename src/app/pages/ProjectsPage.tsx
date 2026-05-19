import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ProjectsDashboard } from '../components/dashboard/ProjectsDashboard';
import { CreateProjectDialog } from '../components/project/CreateProjectDialog';
import { Card } from '../components/ui/card';
import { DollarSign, TrendingUp, Users } from 'lucide-react';
import { PageShell } from '../components/layouts/PageShell';
import { canManageProjects } from '../lib/permissions';

export function ProjectsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const isAdmin = user?.role === 'Admin';
  const canCreateProject = canManageProjects(user);

  const handleProjectClick = (projectId: string) => {
    navigate(`/app/projects/${projectId}`);
  };

  const handleProjectCreated = (projectId: string) => {
    setIsCreateProjectOpen(false);
    navigate(`/app/projects/${projectId}`);
  };

  const dashboard = (
    <ProjectsDashboard
      onProjectSelect={handleProjectClick}
      onCreateProject={canCreateProject ? () => setIsCreateProjectOpen(true) : undefined}
    />
  );

  return (
    <PageShell>
      {isAdmin ? (
        <>
          <header>
            <h1 className="text-3xl font-black tracking-tight">Production Portfolio</h1>
            <p className="text-muted-foreground">
              Commercial overview of your productions, participation model, and delivery health.
            </p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 space-y-2 border-border/40 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600">
                  <DollarSign className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs font-black uppercase text-muted-foreground tracking-widest">Projected Revenue</p>
              <p className="text-2xl font-black">$1.2M</p>
            </Card>
            <Card className="p-6 space-y-2 border-border/40 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center text-green-600">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs font-black uppercase text-muted-foreground tracking-widest">Tracked Participation Value</p>
              <p className="text-2xl font-black">$850K</p>
            </Card>
            <Card className="p-6 space-y-2 border-border/40 shadow-sm">
              <div className="flex justify-between items-start">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-600">
                  <Users className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs font-black uppercase text-muted-foreground tracking-widest">Talent Participation</p>
              <p className="text-2xl font-black">15.4%</p>
            </Card>
          </div>

          {dashboard}
        </>
      ) : (
        <>
          <header>
            <h1 className="text-3xl font-black tracking-tight">Production Workspaces</h1>
            <p className="text-muted-foreground mt-1">
              Access assigned productions, deliverables, review queues, and participation context.
            </p>
          </header>
          {dashboard}
        </>
      )}

      {canCreateProject && (
        <CreateProjectDialog
          isOpen={isCreateProjectOpen}
          onClose={() => setIsCreateProjectOpen(false)}
          onCreated={handleProjectCreated}
        />
      )}
    </PageShell>
  );
}

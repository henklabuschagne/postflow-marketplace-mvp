import { useState, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Avatar, AvatarFallback } from '../ui/avatar';
import {
  Plus,
  Mail,
  UserPlus,
  Users,
  Trash2,
  X,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../ui/dialog';
import { GridListTemplate } from '../layouts/content-templates/GridListTemplate';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { useAppStore } from '../../hooks/useAppStore';
import { type TeamMember } from '../../lib/appStore';
import { toast } from 'sonner@2.0.3';
import { useRBAC } from '../../hooks/useRBAC';

interface ProjectTeamProps {
  project: ProjectWithDeliverables;
}

const ROLE_OPTIONS = ['Producer', 'Lead Editor', 'Editor', 'Colorist', 'VFX Artist', 'Sound Designer', 'QC Specialist', 'Compositor', 'Musician', 'Subtitle Editor'];
const WORKFLOW_OPTIONS = ['Editing', 'Color', 'VFX', 'Sound Design', 'Music', 'QC', 'ADR', 'Subtitles', 'Delivery', 'Foley'];
const COLOR_OPTIONS = ['#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16'];

export function ProjectTeam({ project }: ProjectTeamProps) {
  const { reads, actions } = useAppStore('team');
  const { ctx } = useRBAC();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWorkflow, setSelectedWorkflow] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', role: 'Editor', workflows: [] as string[], color: '#3B82F6' });

  const teamMembers = useMemo(() => reads.getTeamByProject(project.id), [project.id, reads]);
  const canInviteMembers = ctx.actions.canInviteMembers;
  const canRemoveMembers = ctx.actions.canRemoveMembers;

  // Filter team members
  const filteredMembers = useMemo(() => {
    return teamMembers.filter(member => {
      const matchesSearch = member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        member.role.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesWorkflow = selectedWorkflow === 'all' || 
        member.workflows.some(w => w.toLowerCase() === selectedWorkflow.toLowerCase()) ||
        member.workflows.includes('all');
      return matchesSearch && matchesWorkflow;
    });
  }, [teamMembers, searchQuery, selectedWorkflow]);

  const handleInvite = async () => {
    if (!canInviteMembers) {
      toast.error('You do not have permission to invite project members');
      return;
    }
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    const result = await actions.addTeamMember({
      projectId: project.id,
      name: inviteForm.name.trim(),
      email: inviteForm.email.trim(),
      role: inviteForm.role,
      avatar: inviteForm.name.trim().split(' ').map(n => n[0]).join('').toUpperCase(),
      workflows: inviteForm.workflows.length > 0 ? inviteForm.workflows : ['Editing'],
      color: inviteForm.color,
    });
    if (result.success) {
      toast.success(`${inviteForm.name} added to ${project.name}`);
      setInviteForm({ name: '', email: '', role: 'Editor', workflows: [], color: '#3B82F6' });
      setIsInviteOpen(false);
    } else {
      toast.error(result.error.message);
    }
  };

  const handleRemoveMember = async (member: TeamMember) => {
    if (!canRemoveMembers) {
      toast.error('You do not have permission to remove project members');
      return;
    }
    const result = await actions.removeTeamMember(member.id);
    if (result.success) {
      toast.success(`${member.name} removed from team`);
    } else {
      toast.error(result.error.message);
    }
  };

  const toggleWorkflow = (wf: string) => {
    setInviteForm(prev => ({
      ...prev,
      workflows: prev.workflows.includes(wf)
        ? prev.workflows.filter(w => w !== wf)
        : [...prev.workflows, wf],
    }));
  };

  return (
    <>
      <GridListTemplate
        summary={
          <span>
            {teamMembers.length} team members · {teamMembers.filter(m => m.status === 'active').length} active · Working across {project.deliverables?.length || 0} {project.deliverableTerminologyPlural.toLowerCase()}
          </span>
        }
        searchPlaceholder="Search team members..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        filters={
          <Select value={selectedWorkflow} onValueChange={setSelectedWorkflow}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Workflows</SelectItem>
              {WORKFLOW_OPTIONS.map(wf => (
                <SelectItem key={wf} value={wf.toLowerCase()}>{wf}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        primaryAction={canInviteMembers ? (
          <Button onClick={() => setIsInviteOpen(true)}>
            <UserPlus className="w-4 h-4 mr-2" />
            Invite Member
          </Button>
        ) : undefined}
        isEmpty={filteredMembers.length === 0}
        emptyState={
          <div className="text-center py-12">
            <Users className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-xl mb-2" style={{ fontWeight: 600 }}>No team members found</h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery || selectedWorkflow !== 'all'
                ? 'No team members matching your filters'
                : 'Get started by inviting your first team member'
              }
            </p>
            {!searchQuery && selectedWorkflow === 'all' && canInviteMembers && (
              <Button onClick={() => setIsInviteOpen(true)}>
                <UserPlus className="w-4 h-4 mr-2" />
                Invite Member
              </Button>
            )}
          </div>
        }
      >
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredMembers.map((member) => (
              <Card key={member.id} className="p-6 hover:bg-muted/50 transition-colors relative group">
                {canRemoveMembers && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                    onClick={() => handleRemoveMember(member)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
                <div className="flex flex-col items-center text-center">
                  <Avatar className="w-20 h-20 mb-4">
                    <AvatarFallback style={{ backgroundColor: member.color || '#6b7280', color: 'white' }}>
                      {member.avatar || member.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <h3 className="text-lg mb-1" style={{ fontWeight: 600 }}>{member.name}</h3>
                  <Badge variant="secondary" className="mb-3">
                    {member.role}
                  </Badge>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                    <Mail className="w-4 h-4" />
                    <span className="truncate">{member.email}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 justify-center">
                    {member.workflows.includes('all') ? (
                      <Badge variant="outline" className="text-xs">All Workflows</Badge>
                    ) : (
                      member.workflows.map(workflow => (
                        <Badge key={workflow} variant="outline" className="text-xs capitalize">
                          {workflow}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMembers.map((member) => (
              <Card key={member.id} className="p-4 hover:bg-muted/50 transition-colors group">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <Avatar className="w-12 h-12">
                      <AvatarFallback style={{ backgroundColor: member.color || '#6b7280', color: 'white' }}>
                        {member.avatar || member.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 style={{ fontWeight: 600 }}>{member.name}</h3>
                        <Badge variant="secondary" className="text-xs">
                          {member.role}
                        </Badge>
                        <Badge variant="outline" className="text-xs capitalize">{member.status}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                        <Mail className="w-3 h-3" />
                        <span>{member.email}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-wrap gap-1 justify-end max-w-xs">
                      {member.workflows.includes('all') ? (
                        <Badge variant="outline" className="text-xs">All Workflows</Badge>
                      ) : (
                        member.workflows.map(workflow => (
                          <Badge key={workflow} variant="outline" className="text-xs capitalize">
                            {workflow}
                          </Badge>
                        ))
                      )}
                    </div>
                    {canRemoveMembers && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive"
                        onClick={() => handleRemoveMember(member)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </GridListTemplate>

      {/* Invite Member Dialog */}
      {canInviteMembers && (
        <Dialog open={isInviteOpen} onOpenChange={setIsInviteOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Invite Team Member</DialogTitle>
            <DialogDescription>Add a new team member to {project.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Full Name *</Label>
              <Input
                value={inviteForm.name}
                onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                placeholder="e.g., John Smith"
              />
            </div>
            <div>
              <Label>Email *</Label>
              <Input
                type="email"
                value={inviteForm.email}
                onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                placeholder="e.g., john@example.com"
              />
            </div>
            <div>
              <Label>Role</Label>
              <Select value={inviteForm.role} onValueChange={(v) => setInviteForm({ ...inviteForm, role: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map(r => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Workflows</Label>
              <div className="flex flex-wrap gap-2 mt-1">
                {WORKFLOW_OPTIONS.map(wf => (
                  <Badge
                    key={wf}
                    variant={inviteForm.workflows.includes(wf) ? 'default' : 'outline'}
                    className="cursor-pointer"
                    onClick={() => toggleWorkflow(wf)}
                  >
                    {wf}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <Label>Color</Label>
              <div className="flex gap-2 mt-1">
                {COLOR_OPTIONS.map(c => (
                  <button
                    key={c}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${inviteForm.color === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                    onClick={() => setInviteForm({ ...inviteForm, color: c })}
                  />
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsInviteOpen(false)}>Cancel</Button>
            <Button onClick={handleInvite} disabled={!inviteForm.name.trim() || !inviteForm.email.trim()}>
              <UserPlus className="w-4 h-4 mr-2" />
              Add Member
            </Button>
          </DialogFooter>
        </DialogContent>
        </Dialog>
      )}
    </>
  );
}
import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { toast } from 'sonner';
import { useAppStore } from '../../hooks/useAppStore';
import { UserCheck, UserPlus, Users, Shield, Mail, Layers, TrendingUp, Film, Clock, Palette, Plus, Edit, Trash2, Music, Tv, CheckCircle2, XCircle, MoreVertical, AlertCircle, Search } from 'lucide-react';
import {
  mockTeamMembers,
  roleOptions,
  workflowOptions,
  formatLastActive,
  type TeamMember,
  type PendingInvitation,
} from '../../lib/teamManagementMockData';
import { usePermissions } from '../../hooks/usePermissions';
import { getTeamColor, getTeamColors, type TeamColor } from '../../lib/teamColors';
import type { WorkflowType } from '../../types/workflow.types';
import { CreateTeamDialog, type CustomTeam } from './CreateTeamDialog';
import { TeamColorConfigurator } from './TeamColorConfigurator';

// Mock project assignments data — project IDs reference canonical store data
const PROJECT_ASSIGNMENT_DEFS = [
  {
    projectId: 'project-1',
    members: [
      { name: 'Priya Patel', role: 'Colorist', workflow: 'Color', workflowColor: '#8B5CF6' },
      { name: 'Marcus Johnson', role: 'Sound Designer', workflow: 'Sound Design', workflowColor: '#F59E0B' },
      { name: 'Jordan Lee', role: 'VFX Artist', workflow: 'VFX', workflowColor: '#EF4444' },
      { name: 'Alex Kim', role: 'Editor', workflow: 'Editing', workflowColor: '#3B82F6' },
      { name: 'Sophie Anderson', role: 'Foley Artist', workflow: 'Foley', workflowColor: '#10B981' },
    ]
  },
  {
    projectId: 'project-2',
    members: [
      { name: 'Alex Kim', role: 'Editor', workflow: 'Editing', workflowColor: '#3B82F6' },
      { name: 'Priya Patel', role: 'Colorist', workflow: 'Color', workflowColor: '#8B5CF6' },
      { name: 'Isabella Martinez', role: 'Music Composer', workflow: 'Music', workflowColor: '#EC4899' },
    ]
  },
  {
    projectId: 'project-3',
    members: [
      { name: 'Ethan Garcia', role: 'Colorist', workflow: 'Color', workflowColor: '#8B5CF6' },
      { name: 'Isabella Martinez', role: 'Music Composer', workflow: 'Music', workflowColor: '#EC4899' },
      { name: 'Sophie Anderson', role: 'Foley Artist', workflow: 'Foley', workflowColor: '#10B981' },
    ]
  },
];

export function TeamsPage({ onBack }: { onBack?: () => void }) {
  const { permissions } = usePermissions();
  const { invitations, customTeams, projects, orgTeamMembers: members, actions } = useAppStore('invitations', 'customTeams', 'projects', 'orgTeamMembers');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [showCreateTeamDialog, setShowCreateTeamDialog] = useState(false);
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null);
  const [selectedTeam, setSelectedTeam] = useState<CustomTeam | null>(null);

  const filteredMembers = members.filter((member) => {
    const matchesSearch =
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = filterRole === 'all' || member.role === filterRole;
    const matchesStatus = filterStatus === 'all' || member.status === filterStatus;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const activeMembers = members.filter((m) => m.status === 'active').length;
  const pendingCount = invitations.length;
  const workflowTeams = getTeamColors();
  const allTeams = workflowTeams.length + customTeams.length;

  return (
    <div className="pf-page-shell flex flex-col bg-background w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Quick Stats */}
      <div className="border-b border-border bg-muted/30 px-4 sm:px-6 lg:px-8 py-6">
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center">
                  <UserCheck className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{activeMembers}</div>
                  <div className="text-xs text-muted-foreground">Active Members</div>
                </div>
              </div>
            </Card>
            <Card className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center">
                  <Layers className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{allTeams}</div>
                  <div className="text-xs text-muted-foreground">Total Teams</div>
                </div>
              </div>
            </Card>
            <Card className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                  <Mail className="w-6 h-6 text-yellow-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{pendingCount}</div>
                  <div className="text-xs text-muted-foreground">Pending Invites</div>
                </div>
              </div>
            </Card>
            <Card className="p-4 hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-purple-500/10 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <div className="text-2xl font-bold">
                    {members.filter((m) => m.role === 'Admin' || m.role === 'Producer').length}
                  </div>
                  <div className="text-xs text-muted-foreground">Admins & Producers</div>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 px-8 py-6">
        <div>
          <Tabs defaultValue="overview" className="h-full">
            <TabsList className="mb-6">
              <TabsTrigger value="overview">
                <TrendingUp className="w-4 h-4 mr-2" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="members">
                <Users className="w-4 h-4 mr-2" />
                Members ({members.length})
              </TabsTrigger>
              <TabsTrigger value="teams">
                <Layers className="w-4 h-4 mr-2" />
                Teams ({allTeams})
              </TabsTrigger>
              <TabsTrigger value="projects">
                <Film className="w-4 h-4 mr-2" />
                By Project ({PROJECT_ASSIGNMENT_DEFS.length})
              </TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                {/* Recent Activity */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Recent Activity
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center">
                        <UserPlus className="w-4 h-4 text-green-600" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">New member joined</div>
                        <div className="text-xs text-muted-foreground">Alex Chen · 2 hours ago</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center">
                        <Layers className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">Custom team created</div>
                        <div className="text-xs text-muted-foreground">Senior Editors · 1 day ago</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                      <div className="w-8 h-8 rounded-full bg-purple-500/10 flex items-center justify-center">
                        <Palette className="w-4 h-4 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">Team colors updated</div>
                        <div className="text-xs text-muted-foreground">VFX Team · 2 days ago</div>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Quick Actions */}
                <Card className="p-6">
                  <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
                  <div className="space-y-3">
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setShowInviteDialog(true)}
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Invite New Member
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                      onClick={() => setShowCreateTeamDialog(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Create Custom Team
                    </Button>
                    <Button 
                      className="w-full justify-start" 
                      variant="outline"
                    >
                      <Palette className="w-4 h-4 mr-2" />
                      Customize Team Colors
                    </Button>
                  </div>
                </Card>
              </div>

              {/* Team Overview */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold">All Teams</h3>
                  <Button variant="outline" size="sm" onClick={() => setShowCreateTeamDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    New Team
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {workflowTeams.slice(0, 6).map((team) => (
                    <div
                      key={team.id}
                      className="p-4 rounded-lg border border-border hover:shadow-md transition-shadow cursor-pointer"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className="w-12 h-12 rounded-full flex items-center justify-center text-xl flex-shrink-0"
                          style={{ backgroundColor: team.color, color: 'white' }}
                        >
                          {team.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm mb-1">{team.name}</div>
                          <div className="text-xs text-muted-foreground line-clamp-2 mb-2">
                            {team.description}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {members.filter(m => m.workflows.includes(team.name)).length} members
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>

            {/* Members Tab */}
            <TabsContent value="members" className="space-y-4">
              {/* Filters and Search */}
              <Card className="p-4">
                <div className="flex items-center gap-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by name or email..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <select
                    value={filterRole}
                    onChange={(e) => setFilterRole(e.target.value)}
                    className="px-3 py-2 rounded-md border border-border bg-background"
                  >
                    <option value="all">All Roles</option>
                    {roleOptions.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-3 py-2 rounded-md border border-border bg-background"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="inactive">Inactive</option>
                  </select>
                  <Button onClick={() => setShowInviteDialog(true)}>
                    <UserPlus className="w-4 h-4 mr-2" />
                    Invite Member
                  </Button>
                </div>
              </Card>

              {/* Pending Invitations */}
              {invitations.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold mb-3">Pending Invitations ({invitations.length})</h3>
                  <div className="space-y-2">
                    {invitations.map((invitation) => (
                      <PendingInvitationCard
                        key={invitation.id}
                        invitation={invitation}
                        onResend={() => {
                          toast.success(`Invitation resent to ${invitation.email}`);
                          actions.addNotification({
                            type: 'system',
                            title: 'Invitation resent',
                            message: `Invitation resent to ${invitation.email}`,
                            isImportant: false,
                          });
                        }}
                        onCancel={() => {
                          actions.removeInvitation(invitation.id);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Team Members */}
              <div>
                <h3 className="text-lg font-semibold mb-3">
                  Team Members ({filteredMembers.length})
                </h3>
                <div className="space-y-2">
                  {filteredMembers.map((member) => (
                    <TeamMemberCard
                      key={member.id}
                      member={member}
                      onEdit={() => setSelectedMember(member)}
                      onRemove={() => {
                        if (confirm(`Remove ${member.name} from the team?`)) {
                          actions.removeOrgTeamMember(member.id);
                        }
                      }}
                    />
                  ))}
                </div>
              </div>
            </TabsContent>

            {/* Teams Tab */}
            <TabsContent value="teams" className="space-y-6">
              {/* Workflow Teams */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">Workflow Teams</h3>
                    <p className="text-sm text-muted-foreground">
                      Default teams for each workflow with customizable colors
                    </p>
                  </div>
                </div>
                <TeamColorConfigurator />
              </div>

              {/* Custom Teams */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">Custom Teams</h3>
                    <p className="text-sm text-muted-foreground">
                      Create specialized teams beyond workflow categories
                    </p>
                  </div>
                  <Button onClick={() => setShowCreateTeamDialog(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Custom Team
                  </Button>
                </div>

                {customTeams.length === 0 ? (
                  <Card className="p-12 text-center">
                    <Layers className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Custom Teams Yet</h3>
                    <p className="text-muted-foreground mb-4 max-w-md mx-auto">
                      Create custom teams for cross-functional groups, senior staff, or specialized roles.
                    </p>
                    <Button onClick={() => setShowCreateTeamDialog(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Create Your First Team
                    </Button>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {customTeams.map((team) => (
                      <Card key={team.id} className="p-5 border-l-4 hover:shadow-md transition-shadow" style={{ borderLeftColor: team.color }}>
                        <div className="flex items-start gap-4">
                          <div 
                            className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-semibold flex-shrink-0"
                            style={{
                              backgroundColor: team.color,
                              color: 'white'
                            }}
                          >
                            {team.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold text-lg">{team.name}</h4>
                              <Badge variant="secondary" className="text-xs">Custom</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mb-3">{team.description}</p>
                            {team.workflows.length > 0 && (
                              <div className="flex items-center gap-1 flex-wrap mb-3">
                                {team.workflows.map((workflow) => (
                                  <Badge
                                    key={workflow}
                                    variant="outline"
                                    className="text-xs"
                                    style={{
                                      borderColor: team.color,
                                      backgroundColor: team.lightColor,
                                      color: team.darkColor
                                    }}
                                  >
                                    {workflow}
                                  </Badge>
                                ))}
                              </div>
                            )}
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" onClick={() => setSelectedTeam(team)}>
                                <Edit className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => {
                                  if (confirm(`Delete team "${team.name}"? This cannot be undone.`)) {
                                    actions.removeCustomTeam(team.id);
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4 mr-1 text-red-600" />
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Projects Tab */}
            <TabsContent value="projects" className="space-y-6">
              {/* Project Assignments */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold">Project Assignments</h3>
                    <p className="text-sm text-muted-foreground">
                      View team members assigned to specific projects
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {PROJECT_ASSIGNMENT_DEFS.map((project) => {
                    const storeProject = projects.find(p => p.id === project.projectId);
                    const projectName = storeProject?.name || project.projectId;
                    const projectType = storeProject?.type || 'movie';
                    return (
                    <Card key={project.projectId} className="p-5 hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-4">
                        <div 
                          className="w-14 h-14 rounded-full flex items-center justify-center text-2xl font-semibold flex-shrink-0"
                          style={{
                            backgroundColor: '#3B82F6',
                            color: 'white'
                          }}
                        >
                          {projectType === 'movie' ? <Film className="w-6 h-6" /> : projectType === 'music' ? <Music className="w-6 h-6" /> : <Tv className="w-6 h-6" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-lg">{projectName}</h4>
                            <Badge variant="secondary" className="text-xs">{projectType}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">Assigned Members:</p>
                          {project.members.length > 0 && (
                            <div className="flex items-center gap-1 flex-wrap mb-3">
                              {project.members.map((member) => (
                                <Badge
                                  key={member.name}
                                  variant="outline"
                                  className="text-xs"
                                  style={{
                                    borderColor: '#3B82F6',
                                    backgroundColor: '#F3F4F6',
                                    color: '#1F2937'
                                  }}
                                >
                                  {member.name} - {member.role}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                    );
                  })}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Dialogs */}
      {showInviteDialog && (
        <InviteMemberDialog
          onClose={() => setShowInviteDialog(false)}
          onInvite={(data) => {
            actions.addActivity({
              type: 'team',
              title: `Invitation sent to ${data.email}`,
              description: `${data.email} has been invited as ${data.role}`,
              userId: 'current-user',
              userName: 'Current User',
            });
            actions.addNotification({
              type: 'system',
              title: 'Invitation sent',
              message: `${data.email} has been invited as ${data.role}`,
              isImportant: false,
              projectName: 'Team Management',
            });
            toast.success(`Invitation sent to ${data.email}`, { description: `Role: ${data.role}` });
            setShowInviteDialog(false);
          }}
        />
      )}

      {showCreateTeamDialog && (
        <CreateTeamDialog
          onClose={() => setShowCreateTeamDialog(false)}
          onCreateTeam={(team) => {
            actions.addCustomTeam(team);
            setShowCreateTeamDialog(false);
          }}
        />
      )}

      {selectedMember && (
        <EditMemberDialog
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          onSave={(data) => {
            toast.success(`${selectedMember.name} updated`, { description: `Role: ${data.role}` });
            setSelectedMember(null);
          }}
        />
      )}
    </div>
  );
}

// Component implementations (keeping the same logic, just moved here)
function TeamMemberCard({
  member,
  onEdit,
  onRemove,
}: {
  member: TeamMember;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [showMenu, setShowMenu] = useState(false);

  const getRoleColor = (role: string) => {
    const roleOption = roleOptions.find((r) => r.value === role);
    return roleOption?.color || 'text-gray-600';
  };

  const primaryTeamColor = member.workflows.length > 0 
    ? getTeamColor(member.workflows[0].toLowerCase().replace(/\s+/g, '-') as WorkflowType)
    : null;

  return (
    <Card className="p-4 relative overflow-hidden hover:shadow-md transition-shadow">
      {primaryTeamColor && (
        <div 
          className="absolute left-0 top-0 bottom-0 w-1"
          style={{ backgroundColor: primaryTeamColor.color }}
        />
      )}
      
      <div className="flex items-center gap-4 pl-2">
        <div 
          className="w-12 h-12 rounded-full flex items-center justify-center text-white font-semibold text-lg flex-shrink-0 ring-2"
          style={{
            background: primaryTeamColor 
              ? `linear-gradient(135deg, ${primaryTeamColor.color}, ${primaryTeamColor.darkColor})`
              : 'linear-gradient(135deg, rgb(59, 130, 246), rgb(147, 51, 234))',
            ringColor: primaryTeamColor?.color || 'rgb(59, 130, 246)'
          }}
        >
          {member.avatar}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold">{member.name}</h3>
            {member.status === 'active' ? (
              <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                <CheckCircle2 className="w-3 h-3 mr-1" />
                Active
              </Badge>
            ) : member.status === 'inactive' ? (
              <Badge variant="outline" className="bg-gray-500/10 text-gray-600 border-gray-500/20">
                <XCircle className="w-3 h-3 mr-1" />
                Inactive
              </Badge>
            ) : null}
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{member.email}</span>
            <span>•</span>
            <span className={getRoleColor(member.role)}>{member.role}</span>
            <span>•</span>
            <span>{member.projectsAssigned} projects</span>
          </div>
          {member.workflows.length > 0 && (
            <div className="flex items-center gap-1 mt-2 flex-wrap">
              {member.workflows.slice(0, 3).map((workflow) => {
                const workflowType = workflow.toLowerCase().replace(/\s+/g, '-') as WorkflowType;
                const teamColor = getTeamColor(workflowType);
                return (
                  <Badge 
                    key={workflow} 
                    variant="outline" 
                    className="text-xs"
                    style={{
                      borderColor: teamColor.color,
                      backgroundColor: teamColor.lightColor,
                      color: teamColor.darkColor
                    }}
                  >
                    <span className="mr-1">{teamColor.icon}</span>
                    {workflow}
                  </Badge>
                );
              })}
              {member.workflows.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{member.workflows.length - 3} more
                </Badge>
              )}
            </div>
          )}
        </div>

        <div className="text-right text-sm text-muted-foreground flex-shrink-0">
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatLastActive(member.lastActive)}
          </div>
          <div className="text-xs mt-1">
            Joined {new Date(member.joinedDate).toLocaleDateString()}
          </div>
        </div>

        <div className="relative flex-shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowMenu(!showMenu)}
          >
            <MoreVertical className="w-4 h-4" />
          </Button>
          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 top-full mt-1 w-48 bg-card border border-border rounded-lg shadow-lg z-20">
                <button
                  onClick={() => {
                    onEdit();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-muted flex items-center gap-2 rounded-t-lg"
                >
                  <Edit className="w-4 h-4" />
                  Edit Member
                </button>
                <button
                  onClick={() => {
                    onRemove();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-muted flex items-center gap-2 text-red-600 rounded-b-lg"
                >
                  <Trash2 className="w-4 h-4" />
                  Remove Member
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </Card>
  );
}

function PendingInvitationCard({
  invitation,
  onResend,
  onCancel,
}: {
  invitation: PendingInvitation;
  onResend: () => void;
  onCancel: () => void;
}) {
  const daysUntilExpiry = Math.ceil(
    (new Date(invitation.expiresDate).getTime() - new Date().getTime()) / 86400000
  );

  return (
    <Card className="p-4 border-l-4 border-l-yellow-500 bg-yellow-500/5 hover:shadow-md transition-shadow">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center flex-shrink-0">
          <Mail className="w-6 h-6 text-yellow-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold">{invitation.email}</div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
            <span>Role: {invitation.role}</span>
            <span>•</span>
            <span>Invited by {invitation.invitedBy}</span>
            <span>•</span>
            <span className="text-yellow-600">Expires in {daysUntilExpiry} days</span>
          </div>
          {invitation.workflows.length > 0 && (
            <div className="flex items-center gap-1 mt-2">
              {invitation.workflows.map((workflow) => (
                <Badge key={workflow} variant="secondary" className="text-xs">
                  {workflow}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={onResend}>
            <Mail className="w-4 h-4 mr-2" />
            Resend
          </Button>
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <XCircle className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        </div>
      </div>
    </Card>
  );
}

function InviteMemberDialog({
  onClose,
  onInvite,
}: {
  onClose: () => void;
  onInvite: (data: any) => void;
}) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('Editor');
  const [workflows, setWorkflows] = useState<string[]>([]);

  const handleSubmit = () => {
    if (!email) return;
    onInvite({ email, role, workflows });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Invite Team Member</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <XCircle className="w-4 h-4" />
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Email Address</label>
            <Input
              type="email"
              placeholder="colleague@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 rounded-md border border-border bg-background"
            >
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} - {option.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Assign to Workflows</label>
            <div className="grid grid-cols-2 gap-2">
              {workflowOptions.map((workflow) => (
                <label
                  key={workflow}
                  className="flex items-center gap-2 p-2 rounded border border-border hover:bg-muted cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={workflows.includes(workflow)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setWorkflows([...workflows, workflow]);
                      } else {
                        setWorkflows(workflows.filter((w) => w !== workflow));
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{workflow}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-muted/50 p-4 rounded-lg">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-muted-foreground">
                An invitation email will be sent to the specified address. The invitation will expire in 7 days.
              </div>
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit} disabled={!email}>
              <Mail className="w-4 h-4 mr-2" />
              Send Invitation
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function EditMemberDialog({
  member,
  onClose,
  onSave,
}: {
  member: TeamMember;
  onClose: () => void;
  onSave: (data: any) => void;
}) {
  const [role, setRole] = useState(member.role);
  const [workflows, setWorkflows] = useState<string[]>(member.workflows);
  const [status, setStatus] = useState(member.status);

  const handleSubmit = () => {
    onSave({ role, workflows, status });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold">Edit Team Member</h2>
            <p className="text-sm text-muted-foreground mt-1">{member.name} • {member.email}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <XCircle className="w-4 h-4" />
          </Button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-2 block">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as TeamMember['role'])}
              className="w-full px-3 py-2 rounded-md border border-border bg-background"
            >
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} - {option.description}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TeamMember['status'])}
              className="w-full px-3 py-2 rounded-md border border-border bg-background"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Assign to Workflows</label>
            <div className="grid grid-cols-2 gap-2">
              {workflowOptions.map((workflow) => (
                <label
                  key={workflow}
                  className="flex items-center gap-2 p-2 rounded border border-border hover:bg-muted cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={workflows.includes(workflow)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setWorkflows([...workflows, workflow]);
                      } else {
                        setWorkflows(workflows.filter((w) => w !== workflow));
                      }
                    }}
                    className="rounded"
                  />
                  <span className="text-sm">{workflow}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}
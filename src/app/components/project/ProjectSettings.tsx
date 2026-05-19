import { useState } from 'react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import {
  Save,
  Trash2,
  Archive,
  Loader2,
} from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { SettingsTemplate } from '../layouts/content-templates/SettingsTemplate';
import type { ProjectWithDeliverables } from '../../types/project.types';
import { toast } from "sonner@2.0.3";
import { useAppStore } from '../../hooks/useAppStore';
import { useRBAC } from '../../hooks/useRBAC';

interface ProjectSettingsProps {
  project: ProjectWithDeliverables;
  onProjectDeleted?: () => void;
}

export function ProjectSettings({ project, onProjectDeleted }: ProjectSettingsProps) {
  const { actions } = useAppStore('projects');
  const { ctx } = useRBAC();
  const [projectName, setProjectName] = useState(project.name);
  const [projectDescription, setProjectDescription] = useState(project.description || '');
  const [deliverableTerminology, setDeliverableTerminology] = useState(project.deliverableTerminology);
  const [deliverableTerminologyPlural, setDeliverableTerminologyPlural] = useState(project.deliverableTerminologyPlural);
  const [enableNotifications, setEnableNotifications] = useState(true);
  const [autoArchive, setAutoArchive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const canEditProject = ctx.actions.canEditProject;
  const canArchiveProject = ctx.actions.canArchiveProject;
  const canDeleteProject = ctx.actions.canDeleteProject;
  const canManageAccess = ctx.actions.canInviteMembers || ctx.actions.canChangeRoles;

  const handleSave = async () => {
    if (!canEditProject) {
      toast.error('You do not have permission to edit project settings');
      return;
    }
    setSaving(true);
    const result = await actions.updateProject(project.id, {
      name: projectName,
      description: projectDescription,
      deliverableTerminology,
      deliverableTerminologyPlural,
    });
    setSaving(false);
    if (result.success) {
      toast.success('Project settings saved successfully');
    } else {
      toast.error(result.error.message);
    }
  };

  const handleArchive = async () => {
    if (!canArchiveProject) {
      toast.error('You do not have permission to archive this project');
      return;
    }
    setArchiving(true);
    const result = await actions.updateProject(project.id, { status: 'archived' });
    setArchiving(false);
    if (result.success) {
      toast.success('Project archived');
      actions.addActivity({
        type: 'status-change',
        title: `${project.name} archived`,
        description: `Project "${project.name}" has been archived`,
        userId: 'current-user',
        userName: 'You',
        projectId: project.id,
        projectName: project.name,
      });
    } else {
      toast.error(result.error.message);
    }
  };

  const handleDelete = async () => {
    if (!canDeleteProject) {
      toast.error('You do not have permission to delete this project');
      return;
    }
    setDeleting(true);
    const result = await actions.deleteProject(project.id);
    setDeleting(false);
    if (result.success) {
      toast.success(`Project "${project.name}" deleted`);
      actions.addActivity({
        type: 'status-change',
        title: `${project.name} deleted`,
        description: `Project "${project.name}" has been permanently deleted`,
        userId: 'current-user',
        userName: 'You',
      });
      onProjectDeleted?.();
    } else {
      toast.error(result.error.message);
    }
  };

  if (!canEditProject && !canArchiveProject && !canDeleteProject && !canManageAccess) {
    return (
      <div className="p-6 text-sm text-muted-foreground">
        Project settings are only available to project owners and production managers.
      </div>
    );
  }

  const sections = [
    {
      title: 'General',
      description: 'Basic project information and terminology',
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Project Name</Label>
            <Input
              id="project-name"
              disabled={!canEditProject}
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Enter project name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="project-description">Description</Label>
            <Textarea
              id="project-description"
              disabled={!canEditProject}
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Enter project description"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="deliverable-term">Deliverable Terminology (Singular)</Label>
              <Select value={deliverableTerminology} onValueChange={setDeliverableTerminology} disabled={!canEditProject}>
                <SelectTrigger id="deliverable-term">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Episode">Episode</SelectItem>
                  <SelectItem value="Deliverable">Deliverable</SelectItem>
                  <SelectItem value="Video">Video</SelectItem>
                  <SelectItem value="Project">Project</SelectItem>
                  <SelectItem value="Asset">Asset</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="deliverable-term-plural">Deliverable Terminology (Plural)</Label>
              <Select value={deliverableTerminologyPlural} onValueChange={setDeliverableTerminologyPlural} disabled={!canEditProject}>
                <SelectTrigger id="deliverable-term-plural">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Episodes">Episodes</SelectItem>
                  <SelectItem value="Deliverables">Deliverables</SelectItem>
                  <SelectItem value="Videos">Videos</SelectItem>
                  <SelectItem value="Projects">Projects</SelectItem>
                  <SelectItem value="Assets">Assets</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="pt-4">
            {canEditProject && (
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Notifications',
      description: 'Configure notification preferences for this project',
      content: (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="enable-notifications">Enable Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications for project updates and changes
              </p>
            </div>
            <Switch
              id="enable-notifications"
              checked={enableNotifications}
              onCheckedChange={setEnableNotifications}
              disabled={!canEditProject}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label htmlFor="auto-archive">Auto-Archive Completed Deliverables</Label>
              <p className="text-sm text-muted-foreground">
                Automatically archive deliverables after 30 days of completion
              </p>
            </div>
            <Switch
              id="auto-archive"
              checked={autoArchive}
              onCheckedChange={setAutoArchive}
              disabled={!canEditProject}
            />
          </div>

          <div className="pt-4">
            {canEditProject && (
              <Button onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                Save Changes
              </Button>
            )}
          </div>
        </div>
      ),
    },
    ...(canManageAccess ? [{
      title: 'Access & Permissions',
      description: 'Manage who can access this project',
      content: (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Project Visibility</Label>
            <Select defaultValue="team" disabled={!canManageAccess}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="private">Private - Only invited members</SelectItem>
                <SelectItem value="team">Team - All organization members</SelectItem>
                <SelectItem value="public">Public - Anyone with link</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Default Member Role</Label>
            <Select defaultValue="viewer" disabled={!canManageAccess}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="admin">Admin - Full control</SelectItem>
                <SelectItem value="editor">Editor - Can edit and review</SelectItem>
                <SelectItem value="viewer">Viewer - Can view only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="pt-4">
            <Button onClick={handleSave} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
              Save Changes
            </Button>
          </div>
        </div>
      ),
    }] : []),
    ...(canArchiveProject || canDeleteProject ? [{
      title: 'Danger Zone',
      description: 'Irreversible actions for this project',
      content: (
        <div className="space-y-4">
          <div className="p-4 border border-orange-200 dark:border-orange-900 rounded-lg bg-orange-50 dark:bg-orange-950/30">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="font-semibold text-orange-900 dark:text-orange-100">Archive Project</h4>
                <p className="text-sm text-orange-700 dark:text-orange-300 mt-1">
                  Archiving will hide this project from active projects list. You can restore it later.
                </p>
              </div>
              {canArchiveProject && (
                <Button variant="outline" className="ml-4" disabled={archiving} onClick={handleArchive}>
                {archiving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Archive className="w-4 h-4 mr-2" />}
                Archive
                </Button>
              )}
            </div>
          </div>

          {canDeleteProject && (
          <div className="p-4 border border-red-200 dark:border-red-900 rounded-lg bg-red-50 dark:bg-red-950/30">
            <div className="flex items-start justify-between mb-2">
              <div>
                <h4 className="font-semibold text-red-900 dark:text-red-100">Delete Project</h4>
                <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                  Permanently delete this project and all its data. This action cannot be undone.
                </p>
              </div>
              <Button variant="destructive" className="ml-4" disabled={deleting} onClick={handleDelete}>
                {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                Delete
              </Button>
            </div>
          </div>
          )}
        </div>
      ),
    }] : []),
  ];

  return <SettingsTemplate sections={sections} />;
}
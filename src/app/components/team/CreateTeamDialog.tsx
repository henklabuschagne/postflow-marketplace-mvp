import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { 
  XCircle, 
  Plus, 
  Palette, 
  AlertCircle,
  Users,
  Sparkles,
  Check
} from 'lucide-react';
import { workflowOptions } from '../../lib/teamManagementMockData';
import { generateLightColor, generateDarkColor } from '../../lib/teamColors';

interface CreateTeamDialogProps {
  onClose: () => void;
  onCreateTeam: (team: CustomTeam) => void;
}

export interface CustomTeam {
  id: string;
  name: string;
  description: string;
  color: string;
  lightColor: string;
  darkColor: string;
  icon: string;
  workflows: string[];
  isCustom: boolean;
  createdBy: string;
  createdAt: string;
}

const PRESET_COLORS = [
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Purple', value: '#8b5cf6' },
  { name: 'Pink', value: '#ec4899' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Yellow', value: '#eab308' },
  { name: 'Lime', value: '#84cc16' },
  { name: 'Green', value: '#22c55e' },
  { name: 'Emerald', value: '#10b981' },
  { name: 'Teal', value: '#14b8a6' },
  { name: 'Cyan', value: '#06b6d4' },
  { name: 'Sky', value: '#0ea5e9' },
  { name: 'Indigo', value: '#6366f1' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Fuchsia', value: '#d946ef' },
  { name: 'Rose', value: '#f43f5e' },
  { name: 'Slate', value: '#64748b' },
];

const PRESET_ICONS = [
  '🎬', '🎥', '🎞️', '📹', '🎨', '✨', '🔊', '🎵', '🎙️', '💬',
  '📝', '✂️', '🖼️', '🎭', '🎪', '🎯', '🎲', '🎰', '🎮', '🎸',
  '🥁', '🎹', '🎺', '🎻', '🎧', '📻', '📺', '📷', '📸', '🖥️',
  '💾', '📀', '💿', '📱', '⚡', '🔥', '💎', '🌟', '⭐', '✓',
  '📦', '🚀', '🎉', '🎊', '🏆', '👥', '🧑‍🎨', '🧑‍💻', '🛠️', '⚙️'
];

export function CreateTeamDialog({ onClose, onCreateTeam }: CreateTeamDialogProps) {
  const [teamName, setTeamName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0].value);
  const [customColor, setCustomColor] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('👥');
  const [selectedWorkflows, setSelectedWorkflows] = useState<string[]>([]);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [errors, setErrors] = useState<{name?: string; workflows?: string}>({});

  const currentColor = customColor || selectedColor;

  const handleSubmit = () => {
    const newErrors: {name?: string; workflows?: string} = {};
    
    if (!teamName.trim()) {
      newErrors.name = 'Team name is required';
    }
    
    if (selectedWorkflows.length === 0) {
      newErrors.workflows = 'Select at least one workflow';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const team: CustomTeam = {
      id: `custom-${teamName.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      name: teamName,
      description: description,
      color: currentColor,
      lightColor: generateLightColor(currentColor),
      darkColor: generateDarkColor(currentColor),
      icon: selectedIcon,
      workflows: selectedWorkflows,
      isCustom: true,
      createdBy: 'Current User', // This would come from auth context
      createdAt: new Date().toISOString(),
    };

    onCreateTeam(team);
  };

  const toggleWorkflow = (workflow: string) => {
    if (selectedWorkflows.includes(workflow)) {
      setSelectedWorkflows(selectedWorkflows.filter(w => w !== workflow));
    } else {
      setSelectedWorkflows([...selectedWorkflows, workflow]);
    }
    setErrors({ ...errors, workflows: undefined });
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-3xl p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              Create Custom Team
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              Define a new team with custom color, workflows, and permissions
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}>
            <XCircle className="w-5 h-5" />
          </Button>
        </div>

        <div className="space-y-6">
          {/* Team Name */}
          <div>
            <Label htmlFor="team-name" className="text-sm font-semibold mb-2 block">
              Team Name *
            </Label>
            <Input
              id="team-name"
              placeholder="e.g., Senior Editors, Creative Team, Post Supervisors"
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                setErrors({ ...errors, name: undefined });
              }}
              className={errors.name ? 'border-red-500' : ''}
              autoFocus
            />
            {errors.name && (
              <p className="text-sm text-red-600 mt-1 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.name}
              </p>
            )}
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description" className="text-sm font-semibold mb-2 block">
              Description / Role
            </Label>
            <textarea
              id="description"
              placeholder="Describe what this team does and their responsibilities..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[80px] px-3 py-2 rounded-md border border-border bg-background resize-none"
            />
          </div>

          {/* Team Color */}
          <div>
            <Label className="text-sm font-semibold mb-2 block">
              Team Color *
            </Label>
            <div className="space-y-3">
              {/* Color Preview */}
              <div 
                className="h-16 rounded-lg border-2 flex items-center justify-center text-3xl"
                style={{ 
                  backgroundColor: currentColor,
                  borderColor: generateDarkColor(currentColor)
                }}
              >
                <span>{selectedIcon}</span>
              </div>

              {/* Preset Colors */}
              <div className="grid grid-cols-9 gap-2">
                {PRESET_COLORS.map((color) => (
                  <button
                    key={color.name}
                    onClick={() => {
                      setSelectedColor(color.value);
                      setCustomColor('');
                    }}
                    className={`w-10 h-10 rounded-lg border-2 transition-all hover:scale-110 ${
                      currentColor === color.value && !customColor
                        ? 'border-white ring-2 ring-primary ring-offset-2'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: color.value }}
                    title={color.name}
                  />
                ))}
              </div>

              {/* Custom Color Picker */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowColorPicker(!showColorPicker)}
                >
                  <Palette className="w-4 h-4 mr-2" />
                  Custom Color
                </Button>
                {showColorPicker && (
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={customColor || selectedColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      className="w-12 h-8 rounded border border-border cursor-pointer"
                    />
                    <Input
                      type="text"
                      value={customColor || selectedColor}
                      onChange={(e) => setCustomColor(e.target.value)}
                      placeholder="#3b82f6"
                      className="w-28 font-mono text-sm"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Team Icon */}
          <div>
            <Label className="text-sm font-semibold mb-2 block">
              Team Icon / Emoji *
            </Label>
            <div className="grid grid-cols-10 gap-2">
              {PRESET_ICONS.map((icon, index) => (
                <button
                  key={`icon-${index}`}
                  onClick={() => setSelectedIcon(icon)}
                  className={`w-10 h-10 rounded-lg border-2 text-xl transition-all hover:scale-110 ${
                    selectedIcon === icon
                      ? 'border-primary bg-primary/10'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  {icon}
                </button>
              ))}
            </div>
          </div>

          {/* Workflow Access */}
          <div>
            <Label className="text-sm font-semibold mb-2 block">
              Workflow Access *
            </Label>
            <p className="text-sm text-muted-foreground mb-3">
              Select which workflows this team has access to
            </p>
            <div className="grid grid-cols-2 gap-2">
              {workflowOptions.map((workflow) => (
                <label
                  key={workflow}
                  className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedWorkflows.includes(workflow)
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-muted'
                  }`}
                >
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={selectedWorkflows.includes(workflow)}
                      onChange={() => toggleWorkflow(workflow)}
                      className="sr-only"
                    />
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                      selectedWorkflows.includes(workflow)
                        ? 'border-primary bg-primary'
                        : 'border-muted-foreground'
                    }`}>
                      {selectedWorkflows.includes(workflow) && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </div>
                  </div>
                  <span className="text-sm font-medium">{workflow}</span>
                </label>
              ))}
            </div>
            {errors.workflows && (
              <p className="text-sm text-red-600 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {errors.workflows}
              </p>
            )}
          </div>

          {/* Info Banner */}
          <Card className="bg-blue-500/10 border-blue-500/20 p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-semibold text-blue-600 mb-1">Custom Team Benefits</div>
                <p className="text-muted-foreground">
                  Custom teams allow you to organize your crew beyond standard workflow categories. 
                  Perfect for cross-functional groups, senior staff, or specialized roles. Team colors 
                  will appear in @mentions, comments, and throughout the platform.
                </p>
              </div>
            </div>
          </Card>

          {/* Preview */}
          <div>
            <Label className="text-sm font-semibold mb-2 block">
              Preview
            </Label>
            <Card className="p-4 border-l-4" style={{ borderLeftColor: currentColor }}>
              <div className="flex items-center gap-3">
                <div 
                  className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-semibold"
                  style={{
                    backgroundColor: currentColor,
                    color: 'white'
                  }}
                >
                  {selectedIcon}
                </div>
                <div className="flex-1">
                  <div className="font-semibold">
                    {teamName || 'Team Name'}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    {description || 'Team description will appear here...'}
                  </div>
                  {selectedWorkflows.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {selectedWorkflows.map((workflow) => (
                        <Badge
                          key={workflow}
                          variant="outline"
                          className="text-xs"
                          style={{
                            borderColor: currentColor,
                            backgroundColor: generateLightColor(currentColor),
                            color: generateDarkColor(currentColor)
                          }}
                        >
                          {workflow}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              <Plus className="w-4 h-4 mr-2" />
              Create Team
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

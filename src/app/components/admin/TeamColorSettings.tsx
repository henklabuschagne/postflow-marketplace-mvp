import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Palette, RotateCcw, Save, Check, Sparkles } from 'lucide-react';
import { 
  getTeamColors, 
  saveTeamColors, 
  resetTeamColors, 
  defaultTeamColors,
  type TeamColor,
  getContrastTextColor,
  generateLightColor,
  generateDarkColor
} from '../../lib/teamColors';
import { useToast } from '../../contexts/ToastContext';

export function TeamColorSettings() {
  const [colors, setColors] = useState<TeamColor[]>(getTeamColors());
  const [hasChanges, setHasChanges] = useState(false);
  const { showToast } = useToast();

  const handleColorChange = (teamId: string, value: string) => {
    setColors(prev => prev.map(team => 
      team.id === teamId 
        ? { 
            ...team, 
            color: value,
            lightColor: generateLightColor(value),
            darkColor: generateDarkColor(value)
          }
        : team
    ));
    setHasChanges(true);
  };

  const handleSave = () => {
    saveTeamColors(colors);
    setHasChanges(false);
    showToast('Team colors saved successfully!', 'success');
    // Trigger a page refresh to apply colors everywhere
    window.dispatchEvent(new Event('teamColorsUpdated'));
  };

  const handleReset = () => {
    if (confirm('Reset all team colors to defaults? This cannot be undone.')) {
      resetTeamColors();
      setColors(defaultTeamColors);
      setHasChanges(false);
      showToast('Team colors reset to defaults', 'success');
      window.dispatchEvent(new Event('teamColorsUpdated'));
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Palette className="w-8 h-8 text-primary" />
            Team Color Settings
          </h1>
          <p className="text-muted-foreground mt-2">
            Customize colors for each workflow team. These colors will appear in comments, approvals, activity feeds, and throughout the platform.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset to Defaults
          </Button>
          <Button onClick={handleSave} disabled={!hasChanges}>
            <Save className="w-4 h-4 mr-2" />
            Save Changes
          </Button>
        </div>
      </div>

      {/* Info Banner */}
      <Card className="bg-blue-500/10 border-blue-500/20 p-4">
        <div className="flex items-start gap-3">
          <div className="text-blue-600 text-2xl">💡</div>
          <div className="text-sm">
            <div className="font-semibold text-blue-600 mb-1">Color Coding Benefits</div>
            <p className="text-muted-foreground">
              Color coding helps everyone quickly identify which team made a comment, who needs to review content, 
              and what actions are required from different teams. This visual system improves collaboration and reduces confusion.
            </p>
          </div>
        </div>
      </Card>

      {/* Auto-Generate Info Banner */}
      <Card className="bg-purple-500/10 border-purple-500/20 p-4">
        <div className="flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-purple-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-purple-600 mb-1">Auto-Generated Color Variants</div>
            <p className="text-muted-foreground">
              Simply choose your main team color, and PostFlow automatically generates the perfect light and dark variants 
              for backgrounds, borders, and text. This ensures consistent, accessible design throughout the platform.
            </p>
          </div>
        </div>
      </Card>

      {/* Team Colors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {colors.map((team) => (
          <Card key={team.id} className="p-6">
            <div className="space-y-4">
              {/* Team Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div 
                    className="w-12 h-12 rounded-lg flex items-center justify-center text-2xl"
                    style={{ 
                      backgroundColor: team.lightColor,
                      border: `2px solid ${team.color}`
                    }}
                  >
                    {team.icon}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">{team.name}</h3>
                    <p className="text-sm text-muted-foreground">/{team.id}</p>
                  </div>
                </div>
                
                {/* Preview Badge */}
                <Badge 
                  style={{ 
                    backgroundColor: team.color,
                    color: getContrastTextColor(team.color)
                  }}
                  className="px-3 py-1"
                >
                  Preview
                </Badge>
              </div>

              {/* Color Inputs */}
              <div className="space-y-3">
                {/* Main Color */}
                <div className="grid grid-cols-2 gap-3 items-center">
                  <Label className="text-sm font-medium">Main Color</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      value={team.color}
                      onChange={(e) => handleColorChange(team.id, e.target.value)}
                      className="w-16 h-10 p-1 cursor-pointer"
                    />
                    <Input
                      type="text"
                      value={team.color}
                      onChange={(e) => handleColorChange(team.id, e.target.value)}
                      className="flex-1 font-mono text-sm"
                      placeholder="#000000"
                    />
                  </div>
                </div>

                {/* Auto-Generated Colors Display */}
                <div className="grid grid-cols-2 gap-3 items-center pt-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-3 h-3 text-purple-500" />
                    <Label className="text-xs text-muted-foreground">Auto-Generated</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-6 h-6 rounded border border-border"
                      style={{ backgroundColor: team.lightColor }}
                      title={`Light: ${team.lightColor}`}
                    />
                    <div 
                      className="w-6 h-6 rounded border border-border"
                      style={{ backgroundColor: team.darkColor }}
                      title={`Dark: ${team.darkColor}`}
                    />
                    <span className="text-xs text-muted-foreground">Light & Dark</span>
                  </div>
                </div>
              </div>

              {/* Preview Examples */}
              <div className="pt-3 border-t border-border space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Preview Examples:</p>
                
                {/* Comment Preview */}
                <div 
                  className="p-3 rounded-lg border-l-4"
                  style={{
                    backgroundColor: team.lightColor,
                    borderLeftColor: team.color
                  }}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <div 
                      className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold"
                      style={{ 
                        backgroundColor: team.color,
                        color: getContrastTextColor(team.color)
                      }}
                    >
                      {team.icon}
                    </div>
                    <span className="text-xs font-medium" style={{ color: team.darkColor }}>
                      {team.name} Team
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">This is how a comment will look</p>
                </div>

                {/* Badge Preview */}
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline"
                    style={{ 
                      borderColor: team.color,
                      color: team.darkColor,
                      backgroundColor: 'transparent'
                    }}
                  >
                    Outline Style
                  </Badge>
                  <Badge 
                    style={{ 
                      backgroundColor: team.color,
                      color: getContrastTextColor(team.color)
                    }}
                  >
                    Filled Style
                  </Badge>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Usage Examples */}
      <Card className="p-6">
        <h3 className="font-semibold text-lg mb-4">Where Team Colors Appear</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Timeline Comments</div>
              <p className="text-muted-foreground text-xs">Color-coded borders and badges</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Activity Feed</div>
              <p className="text-muted-foreground text-xs">Team icons and indicators</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Approval Cards</div>
              <p className="text-muted-foreground text-xs">Team assignment badges</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Workflow Tabs</div>
              <p className="text-muted-foreground text-xs">Active tab indicators</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Team Assignments</div>
              <p className="text-muted-foreground text-xs">Member role badges</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Notifications</div>
              <p className="text-muted-foreground text-xs">Team-specific alerts</p>
            </div>
          </div>
        </div>
      </Card>

      {/* Save reminder */}
      {hasChanges && (
        <Card className="bg-yellow-500/10 border-yellow-500/20 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="text-yellow-600 text-xl">⚠️</div>
              <div className="text-sm">
                <div className="font-semibold text-yellow-600">Unsaved Changes</div>
                <p className="text-muted-foreground">You have unsaved color changes. Click "Save Changes" to apply them.</p>
              </div>
            </div>
            <Button onClick={handleSave}>
              <Save className="w-4 h-4 mr-2" />
              Save Now
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
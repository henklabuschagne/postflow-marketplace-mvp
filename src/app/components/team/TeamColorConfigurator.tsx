import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Palette, RotateCcw, Save, Edit2, Check, X, ChevronDown, ChevronUp, Shield } from 'lucide-react';
import { 
  getTeamColors, 
  saveTeamColors, 
  resetTeamColors, 
  defaultTeamColors,
  type TeamColor,
  generateLightColor,
  generateDarkColor
} from '../../lib/teamColors';
import { useToast } from '../../contexts/ToastContext';

export function TeamColorConfigurator() {
  const [colors, setColors] = useState<TeamColor[]>(getTeamColors());
  const [hasChanges, setHasChanges] = useState(false);
  const [editingTeam, setEditingTeam] = useState<string | null>(null);
  const [expandedTeam, setExpandedTeam] = useState<string | null>(null);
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
    setEditingTeam(null);
    showToast('Team colors saved successfully!', 'success');
    window.dispatchEvent(new Event('teamColorsUpdated'));
  };

  const handleReset = () => {
    if (confirm('Reset all team colors to defaults? This cannot be undone.')) {
      resetTeamColors();
      setColors(defaultTeamColors);
      setHasChanges(false);
      setEditingTeam(null);
      showToast('Team colors reset to defaults', 'success');
      window.dispatchEvent(new Event('teamColorsUpdated'));
    }
  };

  const toggleExpand = (teamId: string) => {
    setExpandedTeam(expandedTeam === teamId ? null : teamId);
  };

  return (
    <div className="space-y-4">
      {/* Action Buttons */}
      <div className="flex gap-2 justify-end">
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="w-4 h-4 mr-2" />
          Reset to Defaults
        </Button>
        <Button size="sm" onClick={handleSave} disabled={!hasChanges}>
          <Save className="w-4 h-4 mr-2" />
          Save Changes
        </Button>
      </div>

      {/* Team Color Grid */}
      <div className="grid grid-cols-1 gap-3">
        {colors.map((team) => (
          <Card 
            key={team.id} 
            className="border-l-4 hover:shadow-md transition-shadow overflow-hidden"
            style={{ borderLeftColor: team.color }}
          >
            <div className="p-4">
              <div className="flex items-start gap-4">
                {/* Team Icon & Color Preview */}
                <div 
                  className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-semibold flex-shrink-0 cursor-pointer hover:scale-105 transition-transform"
                  style={{
                    backgroundColor: team.color,
                    color: 'white'
                  }}
                  onClick={() => setEditingTeam(editingTeam === team.id ? null : team.id)}
                  title="Click to edit color"
                >
                  {team.icon}
                </div>

                {/* Team Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-lg">{team.name}</h4>
                        <Badge variant="secondary" className="text-xs">Workflow Team</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{team.description}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleExpand(team.id)}
                    >
                      {expandedTeam === team.id ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  
                  {editingTeam === team.id ? (
                    /* Editing Mode */
                    <div className="space-y-3 mt-3 p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={team.color}
                          onChange={(e) => handleColorChange(team.id, e.target.value)}
                          className="w-12 h-10 rounded border border-border cursor-pointer"
                        />
                        <Input
                          type="text"
                          value={team.color}
                          onChange={(e) => handleColorChange(team.id, e.target.value)}
                          placeholder="#3b82f6"
                          className="flex-1 font-mono text-sm"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button 
                          variant="default" 
                          size="sm"
                          onClick={() => setEditingTeam(null)}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          Done
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            const defaultTeam = defaultTeamColors.find(t => t.id === team.id);
                            if (defaultTeam) {
                              handleColorChange(team.id, defaultTeam.color);
                            }
                          }}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Reset This Team
                        </Button>
                      </div>
                    </div>
                  ) : (
                    /* Display Mode */
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono bg-muted px-2 py-1 rounded">
                          {team.color}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 px-2"
                          onClick={() => setEditingTeam(team.id)}
                        >
                          <Edit2 className="w-3 h-3 mr-1" />
                          Edit Color
                        </Button>
                        {/* Color Swatches */}
                        <div className="flex gap-1 ml-auto">
                          <div 
                            className="w-7 h-7 rounded border border-border"
                            style={{ backgroundColor: team.lightColor }}
                            title="Light variant"
                          />
                          <div 
                            className="w-7 h-7 rounded border-2"
                            style={{ 
                              backgroundColor: team.color,
                              borderColor: team.darkColor
                            }}
                            title="Main color"
                          />
                          <div 
                            className="w-7 h-7 rounded border border-border"
                            style={{ backgroundColor: team.darkColor }}
                            title="Dark variant"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Expanded Access Permissions */}
              {expandedTeam === team.id && (
                <div className="mt-4 pt-4 border-t border-border">
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-4 h-4 text-muted-foreground" />
                    <h5 className="font-semibold text-sm">Default Access Permissions</h5>
                    <Badge variant="outline" className="text-xs">Read-only</Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {team.defaultAccess.map((access, index) => (
                      <div 
                        key={index}
                        className="flex items-center gap-2 p-2 rounded bg-muted/50 text-sm"
                      >
                        <Check className="w-3 h-3 text-green-600 flex-shrink-0" />
                        <span className="text-muted-foreground">{access}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted-foreground mt-3 italic">
                    These permissions are automatically granted when a user is assigned to this workflow team.
                    Admins and Producers can override these on a per-user basis.
                  </p>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Info Message */}
      {hasChanges && (
        <Card className="bg-blue-500/10 border-blue-500/20 p-4">
          <div className="flex items-center gap-2 text-sm text-blue-600">
            <Palette className="w-4 h-4" />
            <span className="font-medium">You have unsaved changes.</span>
            <span className="text-muted-foreground">Click "Save Changes" to apply them across the platform.</span>
          </div>
        </Card>
      )}

      {/* Info About Predefined Teams */}
      <Card className="bg-muted/30 border-muted p-4">
        <div className="text-sm text-muted-foreground">
          <p className="font-medium mb-2">About Workflow Teams:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>These are predefined teams based on post-production workflows</li>
            <li>Each team has default access permissions tailored to their role</li>
            <li>You can customize colors but not descriptions or access (use Custom Teams for that)</li>
            <li>Team members inherit these permissions automatically when assigned</li>
            <li>Access can be overridden per-user by Admins and Producers</li>
          </ul>
        </div>
      </Card>
    </div>
  );
}

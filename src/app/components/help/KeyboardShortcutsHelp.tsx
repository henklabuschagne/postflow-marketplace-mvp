import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { X, Keyboard } from 'lucide-react';

interface KeyboardShortcutsHelpProps {
  onClose: () => void;
}

export function KeyboardShortcutsHelp({ onClose }: KeyboardShortcutsHelpProps) {
  const shortcutGroups = [
    {
      title: 'Playback',
      shortcuts: [
        { keys: ['Space'], description: 'Play / Pause' },
        { keys: ['J'], description: 'Skip backward 1 second' },
        { keys: ['K'], description: 'Play / Pause (alternative)' },
        { keys: ['L'], description: 'Skip forward 1 second' },
        { keys: ['←'], description: 'Previous frame' },
        { keys: ['→'], description: 'Next frame' },
        { keys: ['F'], description: 'Toggle fullscreen' },
      ],
    },
    {
      title: 'Navigation',
      shortcuts: [
        { keys: ['Ctrl', 'K'], description: 'Open search' },
        { keys: ['Shift', '?'], description: 'Show keyboard shortcuts' },
        { keys: ['Esc'], description: 'Close modal / Cancel' },
        { keys: ['1-9'], description: 'Switch between workflows' },
      ],
    },
    {
      title: 'Comments',
      shortcuts: [
        { keys: ['C'], description: 'Add comment at current time' },
        { keys: ['R'], description: 'Resolve selected comment' },
        { keys: ['N'], description: 'Jump to next comment' },
        { keys: ['P'], description: 'Jump to previous comment' },
      ],
    },
    {
      title: 'Actions',
      shortcuts: [
        { keys: ['Ctrl', 'S'], description: 'Save changes' },
        { keys: ['Ctrl', 'Z'], description: 'Undo' },
        { keys: ['Ctrl', 'Shift', 'Z'], description: 'Redo' },
        { keys: ['Ctrl', 'Enter'], description: 'Submit / Approve' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-card border-b border-border p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Keyboard className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Keyboard Shortcuts</h2>
              <p className="text-sm text-muted-foreground">Speed up your workflow</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="w-5 h-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 grid grid-cols-2 gap-6">
          {shortcutGroups.map((group, groupIdx) => (
            <div key={groupIdx}>
              <h3 className="font-bold text-lg mb-4">{group.title}</h3>
              <div className="space-y-3">
                {group.shortcuts.map((shortcut, shortcutIdx) => (
                  <div 
                    key={shortcutIdx} 
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                  >
                    <span className="text-sm">{shortcut.description}</span>
                    <div className="flex gap-1">
                      {shortcut.keys.map((key, keyIdx) => (
                        <Badge 
                          key={keyIdx} 
                          variant="secondary" 
                          className="font-mono font-semibold px-2 py-1 text-xs"
                        >
                          {key}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-muted/30 border-t border-border p-4 text-center text-sm text-muted-foreground">
          Press <Badge variant="secondary" className="font-mono mx-1">Shift</Badge> + 
          <Badge variant="secondary" className="font-mono mx-1">?</Badge> anytime to see this help
        </div>
      </Card>
    </div>
  );
}

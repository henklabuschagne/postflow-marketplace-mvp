import React, { useEffect, useRef } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Zap,
  Pencil,
} from 'lucide-react';

interface SlashCommand {
  command: string;
  description: string;
  icon: React.ElementType;
  example: string;
}

interface SlashCommandAutocompleteProps {
  query: string;
  onSelect: (command: string) => void;
}

const SLASH_COMMANDS: SlashCommand[] = [
  {
    command: '/task',
    description: 'Create a new task',
    icon: CheckSquare,
    example: '/task Review final color grade @John by Friday',
  },
  {
    command: '/approval',
    description: 'Request approval',
    icon: CheckCircle2,
    example: '/approval Final mix approval from @Sarah @Mike',
  },
  {
    command: '/deadline',
    description: 'Set a deadline',
    icon: Calendar,
    example: '/deadline Final delivery by March 15th',
  },
  {
    command: '/comment',
    description: 'Link to timeline comment',
    icon: MessageSquare,
    example: '/comment Check the audio sync at 00:12:34',
  },
  {
    command: '/action',
    description: 'Create task + approval + deadline + comment',
    icon: Zap,
    example: '/action Full review package @Sarah by Friday 00:15:00',
  },
  {
    command: '/edit',
    description: 'Edit your last message',
    icon: Pencil,
    example: '/edit corrected text for my previous message',
  },
];

export function SlashCommandAutocomplete({
  query,
  onSelect,
}: SlashCommandAutocompleteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  // Filter commands based on query
  const filteredCommands = SLASH_COMMANDS.filter((cmd) =>
    cmd.command.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredCommands.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && filteredCommands.length > 0) {
        e.preventDefault();
        onSelect(filteredCommands[selectedIndex].command);
      } else if (e.key === 'Tab' && filteredCommands.length > 0) {
        e.preventDefault();
        onSelect(filteredCommands[selectedIndex].command);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredCommands, selectedIndex, onSelect]);

  if (filteredCommands.length === 0) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      className="w-96 bg-popover border border-border rounded-lg shadow-lg overflow-hidden"
    >
      <div className="max-h-80 overflow-y-auto">
        {filteredCommands.map((cmd, index) => {
          const Icon = cmd.icon;
          return (
            <button
              key={cmd.command}
              className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-accent transition-colors text-left ${
                index === selectedIndex ? 'bg-accent' : ''
              }`}
              onClick={() => onSelect(cmd.command)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <div className="p-2 rounded-lg bg-primary/10 mt-0.5">
                <Icon className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-semibold text-sm">
                    {cmd.command}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {cmd.description}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground mt-1 font-mono">
                  {cmd.example}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="px-4 py-2 bg-muted/50 text-xs text-muted-foreground border-t border-border">
        Use ↑↓ to navigate • Tab or Enter to select
      </div>
    </div>
  );
}
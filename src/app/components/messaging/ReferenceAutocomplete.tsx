import React, { useEffect, useRef } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Calendar,
  MessageSquare,
  FileText,
  AlertCircle,
} from 'lucide-react';
import { Badge } from '../ui/badge';

export type ReferenceType = 'task' | 'approval' | 'deadline' | 'comment' | 'review' | 'qc-issue';

export interface ReferenceItem {
  id: string;
  type: ReferenceType;
  title: string;
  description?: string;
  status?: string;
  timecode?: string;
  thumbnailUrl?: string;
  workflow?: string;
  dueDate?: string;
}

interface ReferenceAutocompleteProps {
  query: string;
  items: ReferenceItem[];
  onSelect: (item: ReferenceItem) => void;
}

const REFERENCE_ICONS: Record<ReferenceType, React.ElementType> = {
  task: CheckSquare,
  approval: CheckCircle2,
  deadline: Calendar,
  comment: MessageSquare,
  review: FileText,
  'qc-issue': AlertCircle,
};

const REFERENCE_COLORS: Record<ReferenceType, string> = {
  task: 'bg-blue-500/10 text-blue-600',
  approval: 'bg-green-500/10 text-green-600',
  deadline: 'bg-purple-500/10 text-purple-600',
  comment: 'bg-indigo-500/10 text-indigo-600',
  review: 'bg-orange-500/10 text-orange-600',
  'qc-issue': 'bg-red-500/10 text-red-600',
};

export function ReferenceAutocomplete({
  query,
  items,
  onSelect,
}: ReferenceAutocompleteProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedIndex, setSelectedIndex] = React.useState(0);

  // Filter items based on query
  const filteredItems = items.filter(
    (item) =>
      item.title.toLowerCase().includes(query.toLowerCase()) ||
      item.description?.toLowerCase().includes(query.toLowerCase()) ||
      item.type.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < filteredItems.length - 1 ? prev + 1 : prev
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : 0));
      } else if (e.key === 'Enter' && filteredItems.length > 0) {
        e.preventDefault();
        onSelect(filteredItems[selectedIndex]);
      } else if (e.key === 'Tab' && filteredItems.length > 0) {
        e.preventDefault();
        onSelect(filteredItems[selectedIndex]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredItems, selectedIndex, onSelect]);

  if (filteredItems.length === 0) {
    return (
      <div className="w-96 bg-popover border border-border rounded-lg shadow-lg p-4">
        <p className="text-sm text-muted-foreground text-center">
          No items found matching "{query}"
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-[32rem] bg-popover border border-border rounded-lg shadow-lg overflow-hidden"
    >
      <div className="max-h-80 overflow-y-auto">
        {filteredItems.map((item, index) => {
          const Icon = REFERENCE_ICONS[item.type];
          const colorClass = REFERENCE_COLORS[item.type];
          
          return (
            <button
              key={item.id}
              className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-accent transition-colors text-left ${
                index === selectedIndex ? 'bg-accent' : ''
              }`}
              onClick={() => onSelect(item)}
              onMouseEnter={() => setSelectedIndex(index)}
            >
              <div className={`p-2 rounded-lg ${colorClass} mt-0.5`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-sm">{item.title}</span>
                  <Badge variant="outline" className="text-xs capitalize">
                    {item.type.replace('-', ' ')}
                  </Badge>
                  {item.status && (
                    <Badge variant="secondary" className="text-xs capitalize">
                      {item.status}
                    </Badge>
                  )}
                </div>
                {item.description && (
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                    {item.description}
                  </p>
                )}
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  {item.workflow && (
                    <span className="capitalize">{item.workflow.replace('-', ' ')}</span>
                  )}
                  {item.timecode && (
                    <span className="font-mono">{item.timecode}</span>
                  )}
                  {item.dueDate && (
                    <span>{new Date(item.dueDate).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className="px-4 py-2 bg-muted/50 text-xs text-muted-foreground border-t border-border">
        Use ↑↓ to navigate • Tab or Enter to select • Type to filter
      </div>
    </div>
  );
}
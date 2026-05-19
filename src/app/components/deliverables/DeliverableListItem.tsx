import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Button } from '../ui/button';
import { Calendar, Clock, User, ChevronRight, Film, Pencil } from 'lucide-react';
import type { Deliverable } from '../../types/project.types';

interface DeliverableListItemProps {
  deliverable: Deliverable;
  onClick: () => void;
  onEdit?: (deliverable: Deliverable) => void;
}

const statusColors = {
  active: 'bg-blue-500',
  review: 'bg-yellow-500',
  final: 'bg-purple-500',
  delivered: 'bg-green-500',
  archived: 'bg-gray-400',
};

const statusLabels = {
  active: 'Active',
  review: 'In Review',
  final: 'Final',
  delivered: 'Delivered',
  archived: 'Archived',
};

export function DeliverableListItem({ deliverable, onClick, onEdit }: DeliverableListItemProps) {
  return (
    <Card
      className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden group"
      onClick={onClick}
    >
      <div className="flex items-center gap-4">
        {/* Thumbnail */}
        <div className="w-24 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 relative overflow-hidden shrink-0">
          {deliverable.thumbnail ? (
            <img 
              src={deliverable.thumbnail} 
              alt={deliverable.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Film className="w-8 h-8 text-white/50" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 grid grid-cols-12 gap-4 items-center py-4 pr-4">
          {/* Name & Description */}
          <div className="col-span-4 min-w-0">
            <h3 className="font-semibold truncate">{deliverable.name}</h3>
            {deliverable.description && (
              <p className="text-sm text-muted-foreground truncate">
                {deliverable.description}
              </p>
            )}
          </div>

          {/* Status */}
          <div className="col-span-2">
            <Badge
              variant="secondary"
              className={`${statusColors[deliverable.status]} text-white`}
            >
              {statusLabels[deliverable.status]}
            </Badge>
          </div>

          {/* Duration/Metadata */}
          <div className="col-span-2 flex items-center gap-2 text-sm text-muted-foreground">
            {deliverable.metadata?.duration ? (
              <>
                <Clock className="size-4" />
                <span>{deliverable.metadata.duration} min</span>
              </>
            ) : (
              <span>—</span>
            )}
          </div>

          {/* Workflows */}
          <div className="col-span-2">
            {deliverable.workflows && deliverable.workflows.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {deliverable.workflows.slice(0, 2).map((workflow) => (
                  <Badge key={workflow} variant="outline" className="text-xs">
                    {workflow}
                  </Badge>
                ))}
                {deliverable.workflows.length > 2 && (
                  <Badge variant="outline" className="text-xs">
                    +{deliverable.workflows.length - 2}
                  </Badge>
                )}
              </div>
            ) : (
              <span className="text-sm text-muted-foreground">—</span>
            )}
          </div>

          {/* Updated */}
          <div className="col-span-1 flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="size-4" />
            <span className="text-xs">{new Date(deliverable.updatedAt).toLocaleDateString()}</span>
          </div>

          {/* Arrow */}
          <div className="col-span-1 flex items-center justify-end gap-1">
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={(e) => { e.stopPropagation(); onEdit(deliverable); }}
              >
                <Pencil className="w-3.5 h-3.5" />
              </Button>
            )}
            <ChevronRight className="size-5 text-muted-foreground" />
          </div>
        </div>
      </div>
    </Card>
  );
}
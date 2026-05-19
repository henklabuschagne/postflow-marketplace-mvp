import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Film, Calendar, User, Clock, Package, Pencil } from 'lucide-react';
import type { Deliverable } from '../../types/project.types';

interface DeliverableCardProps {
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

export function DeliverableCard({ deliverable, onClick, onEdit }: DeliverableCardProps) {
  return (
    <Card
      className="overflow-hidden hover:shadow-lg transition-shadow cursor-pointer group"
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="h-40 bg-gradient-to-br from-indigo-500 to-purple-600 relative overflow-hidden">
        {deliverable.thumbnail ? (
          <img 
            src={deliverable.thumbnail} 
            alt={deliverable.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-white/70">
              <Film className="w-12 h-12 mx-auto mb-2" />
              <p className="text-xs">No thumbnail</p>
            </div>
          </div>
        )}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors" />
        
        <div className="absolute top-3 right-3 flex items-center gap-2">
          {onEdit && (
            <Button
              variant="secondary"
              size="sm"
              className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => { e.stopPropagation(); onEdit(deliverable); }}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
          )}
          <Badge
            className={`${statusColors[deliverable.status]} text-white`}
          >
            {statusLabels[deliverable.status]}
          </Badge>
        </div>
      </div>

      {/* Content */}
      <div className="p-5 space-y-3">
        {/* Header */}
        <div>
          <h3 className="font-semibold text-lg truncate group-hover:text-primary transition-colors">
            {deliverable.name}
          </h3>
          {deliverable.description && (
            <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
              {deliverable.description}
            </p>
          )}
        </div>

        {/* Details */}
        <div className="space-y-2 text-sm">
          {deliverable.metadata?.duration && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="size-4" />
              <span>{deliverable.metadata.duration} min</span>
            </div>
          )}
          <div className="flex items-center gap-2 text-muted-foreground">
            <Calendar className="size-4" />
            <span>Updated {new Date(deliverable.updatedAt).toLocaleDateString()}</span>
          </div>
        </div>

        {/* Workflows */}
        {deliverable.workflows && deliverable.workflows.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {deliverable.workflows.slice(0, 3).map((workflow) => (
              <Badge key={workflow} variant="outline" className="text-xs">
                {workflow}
              </Badge>
            ))}
            {deliverable.workflows.length > 3 && (
              <Badge variant="outline" className="text-xs">
                +{deliverable.workflows.length - 3}
              </Badge>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
import type { LucideIcon } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

interface RoleEmptyStateAction {
  label: string;
  onClick: () => void;
}

interface RoleEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  guidance?: string;
  action?: RoleEmptyStateAction;
  secondaryAction?: RoleEmptyStateAction;
  className?: string;
}

export function RoleEmptyState({
  icon: Icon,
  title,
  description,
  guidance,
  action,
  secondaryAction,
  className = '',
}: RoleEmptyStateProps) {
  return (
    <Card className={`p-10 sm:p-12 text-center rounded-3xl border-border/50 bg-muted/20 ${className}`}>
      <div className="w-16 h-16 mx-auto mb-5 rounded-2xl bg-background border border-border/60 flex items-center justify-center shadow-sm">
        <Icon className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="text-xl font-black tracking-tight mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xl mx-auto leading-relaxed">{description}</p>
      {guidance && (
        <p className="text-xs text-muted-foreground/80 max-w-xl mx-auto mt-3 leading-relaxed">
          {guidance}
        </p>
      )}
      {(action || secondaryAction) && (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-6">
          {action && <Button onClick={action.onClick}>{action.label}</Button>}
          {secondaryAction && <Button variant="outline" onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>}
        </div>
      )}
    </Card>
  );
}

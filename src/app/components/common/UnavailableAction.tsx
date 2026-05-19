import React from 'react';
import { Badge } from '../ui/badge';

type UnavailableActionProps = {
  label?: string;
};

export function UnavailableAction({ label = 'API not connected yet' }: UnavailableActionProps) {
  return (
    <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-900">
      {label}
    </Badge>
  );
}

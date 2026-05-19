import { useState, useMemo } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Input } from '../ui/input';
import {
  FileText, Download, Filter, Search, ChevronDown, ChevronRight,
  Upload, CheckCircle, XCircle, MessageSquare, Lock, Unlock,
  Package, Link, ArrowRight, UserPlus, Shield, Calendar, AlertTriangle,
  Activity, Eye,
} from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import { useAppStore } from '../../hooks/useAppStore';
import { EVENT_TYPE_META, type DomainEvent, type AuditCategory, type EventType } from '../../types/event.types';

const ICON_MAP: Record<string, React.ElementType> = {
  Upload, CheckCircle, XCircle, MessageSquare, Lock, Unlock,
  Package, Link, ArrowRight, UserPlus, Shield, Calendar, AlertTriangle,
  Activity, Eye, Download, Filter, Search, FileText,
};

function getEventIcon(eventType: EventType): React.ElementType {
  const meta = EVENT_TYPE_META[eventType];
  if (meta?.icon && ICON_MAP[meta.icon]) return ICON_MAP[meta.icon];
  return Activity;
}

function getCategoryColor(category: AuditCategory): string {
  switch (category) {
    case 'Auth': return 'bg-blue-500/10 text-blue-600';
    case 'Approval': return 'bg-purple-500/10 text-purple-600';
    case 'Asset': return 'bg-amber-500/10 text-amber-600';
    case 'Team': return 'bg-cyan-500/10 text-cyan-600';
    case 'Project': return 'bg-green-500/10 text-green-600';
    case 'System': return 'bg-gray-500/10 text-gray-600';
    case 'Integration': return 'bg-indigo-500/10 text-indigo-600';
    case 'Comment': return 'bg-pink-500/10 text-pink-600';
    case 'Share': return 'bg-orange-500/10 text-orange-600';
    case 'Security': return 'bg-red-500/10 text-red-600';
    case 'Workflow': return 'bg-violet-500/10 text-violet-600';
    case 'Delivery': return 'bg-teal-500/10 text-teal-600';
    case 'Export': return 'bg-sky-500/10 text-sky-600';
    default: return 'bg-gray-500/10 text-gray-600';
  }
}

function formatTimestamp(date: Date | string): string {
  const d = date instanceof Date ? date : new Date(date);
  return d.toLocaleString('en-US', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
}

function getEventDetail(event: DomainEvent): string {
  if (typeof event.payload?.description === 'string') return event.payload.description;
  if (typeof event.payload?.title === 'string') return event.payload.title;
  if (typeof event.payload?.text === 'string') return (event.payload.text as string).substring(0, 80);
  return `${event.entityType} ${event.entityId}`;
}

export function AuditLogsPage() {
  const { eventLog } = useAppStore('eventLog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<AuditCategory | 'all'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  const [displayCount, setDisplayCount] = useState(50);

  // Get all unique categories from events
  const allCategories = useMemo(() => {
    const cats = new Set<AuditCategory>();
    for (const e of eventLog) {
      const meta = EVENT_TYPE_META[e.eventType];
      if (meta) cats.add(meta.category);
    }
    return Array.from(cats).sort();
  }, [eventLog]);

  // Filter events
  const filteredEvents = useMemo(() => {
    // Reverse to show newest first (eventLog is chronological/append-only)
    let events = [...eventLog].reverse();
    if (categoryFilter !== 'all') {
      events = events.filter(e => EVENT_TYPE_META[e.eventType]?.category === categoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      events = events.filter(e =>
        EVENT_TYPE_META[e.eventType]?.label.toLowerCase().includes(q) ||
        e.userName.toLowerCase().includes(q) ||
        getEventDetail(e).toLowerCase().includes(q) ||
        e.entityType.toLowerCase().includes(q)
      );
    }
    return events;
  }, [eventLog, categoryFilter, searchQuery]);

  const displayedEvents = filteredEvents.slice(0, displayCount);
  const hasMore = displayCount < filteredEvents.length;

  const toggleExpand = (id: string) => {
    setExpandedEvents(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleExport = () => {
    const csvHeader = 'Timestamp,Action,Category,User,Entity Type,Entity ID,Detail\n';
    const csvRows = filteredEvents.map(e => {
      const meta = EVENT_TYPE_META[e.eventType];
      return [
        formatTimestamp(e.timestamp),
        meta?.label || e.eventType,
        meta?.category || '',
        e.userName,
        e.entityType,
        e.entityId,
        `"${getEventDetail(e).replace(/"/g, '""')}"`,
      ].join(',');
    }).join('\n');
    const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `postflow-audit-log-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredEvents.length} audit entries`);
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
            <FileText className="w-6 h-6" />
            Audit Logs
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {filteredEvents.length} event{filteredEvents.length !== 1 ? 's' : ''} recorded
            {categoryFilter !== 'all' && ` (filtered: ${categoryFilter})`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowFilters(f => !f)}>
            <Filter className="w-4 h-4 mr-2" />
            Filter
            {showFilters ? <ChevronDown className="w-3 h-3 ml-1" /> : <ChevronRight className="w-3 h-3 ml-1" />}
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      {showFilters && (
        <Card className="p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search actions, users, details..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="h-8"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Category:</span>
              <select
                value={categoryFilter}
                onChange={e => setCategoryFilter(e.target.value as AuditCategory | 'all')}
                className="h-8 rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="all">All Categories</option>
                {allCategories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            {(searchQuery || categoryFilter !== 'all') && (
              <Button variant="ghost" size="sm" onClick={() => { setSearchQuery(''); setCategoryFilter('all'); }}>
                Clear
              </Button>
            )}
          </div>
        </Card>
      )}

      {/* Event log table */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b">
              <tr>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>Timestamp</th>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>Action</th>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>Details</th>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>User</th>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>Category</th>
                <th className="text-left p-4" style={{ fontWeight: 600 }}>Entity</th>
              </tr>
            </thead>
            <tbody>
              {displayedEvents.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">
                    {eventLog.length === 0
                      ? 'No events recorded yet. Events are logged as you interact with PostFlow.'
                      : 'No events match the current filters.'}
                  </td>
                </tr>
              )}
              {displayedEvents.map((event) => {
                const meta = EVENT_TYPE_META[event.eventType];
                const Icon = getEventIcon(event.eventType);
                const isExpanded = expandedEvents.has(event.id);
                const hasDiff = event.beforeState || event.afterState;
                return (
                  <tr
                    key={event.id}
                    className={`border-b last:border-0 hover:bg-muted/50 cursor-pointer ${
                      event.severity === 'error' || event.severity === 'critical' ? 'bg-red-500/5' :
                      event.severity === 'warning' ? 'bg-amber-500/5' : ''
                    }`}
                    onClick={() => toggleExpand(event.id)}
                  >
                    <td className="p-4 font-mono text-sm whitespace-nowrap align-top">
                      <div className="flex items-center gap-1">
                        {hasDiff && (
                          isExpanded
                            ? <ChevronDown className="w-3 h-3 text-muted-foreground" />
                            : <ChevronRight className="w-3 h-3 text-muted-foreground" />
                        )}
                        {formatTimestamp(event.timestamp)}
                      </div>
                      {isExpanded && event.correlationId && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Corr: {event.correlationId.slice(0, 12)}...
                        </div>
                      )}
                    </td>
                    <td className="p-4 whitespace-nowrap align-top">
                      <div className="flex items-center gap-2">
                        <Icon className="w-4 h-4 text-muted-foreground" />
                        <span style={{ fontWeight: 500 }}>{meta?.label || event.eventType}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-muted-foreground max-w-xs align-top">
                      <div className="truncate">{getEventDetail(event)}</div>
                      {isExpanded && hasDiff && (
                        <div className="mt-2 space-y-1">
                          {event.beforeState && (
                            <div className="p-2 rounded bg-red-500/5 border border-red-500/10 text-xs font-mono">
                              <span className="text-red-600">— Before:</span>{' '}
                              {JSON.stringify(event.beforeState, null, 0).substring(0, 120)}
                            </div>
                          )}
                          {event.afterState && (
                            <div className="p-2 rounded bg-green-500/5 border border-green-500/10 text-xs font-mono">
                              <span className="text-green-600">+ After:</span>{' '}
                              {JSON.stringify(event.afterState, null, 0).substring(0, 120)}
                            </div>
                          )}
                        </div>
                      )}
                      {isExpanded && Object.keys(event.payload || {}).length > 0 && (
                        <div className="mt-2 p-2 rounded bg-muted/50 text-xs font-mono overflow-hidden">
                          {JSON.stringify(event.payload, null, 2).substring(0, 300)}
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-muted-foreground text-sm align-top">{event.userName}</td>
                    <td className="p-4 align-top">
                      <Badge variant="secondary" className={getCategoryColor(meta?.category || 'System')}>
                        {meta?.category || 'System'}
                      </Badge>
                      {event.severity && event.severity !== 'info' && (
                        <Badge variant="secondary" className={
                          event.severity === 'critical' ? 'bg-red-500/20 text-red-700 ml-1' :
                          event.severity === 'error' ? 'bg-red-500/10 text-red-600 ml-1' :
                          'bg-amber-500/10 text-amber-600 ml-1'
                        }>
                          {event.severity}
                        </Badge>
                      )}
                    </td>
                    <td className="p-4 text-sm text-muted-foreground align-top">
                      <span className="font-mono text-xs">{event.entityType}</span>
                      {isExpanded && (
                        <div className="text-xs mt-1 font-mono text-muted-foreground/70">
                          ID: {event.entityId.substring(0, 16)}{event.entityId.length > 16 ? '...' : ''}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Load more */}
        {hasMore && (
          <div className="p-4 border-t text-center">
            <Button variant="ghost" size="sm" onClick={() => setDisplayCount(c => c + 50)}>
              Load more ({filteredEvents.length - displayCount} remaining)
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
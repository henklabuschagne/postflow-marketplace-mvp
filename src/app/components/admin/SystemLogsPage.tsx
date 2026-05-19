import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Terminal, Download, Filter, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';

export function SystemLogsPage() {
  const logs = [
    {
      id: '1',
      level: 'INFO',
      message: 'User authentication successful — sarah.chen@apexpost.com (MFA)',
      timestamp: '2026-03-06 14:35:22',
      source: 'auth-service',
    },
    {
      id: '2',
      level: 'INFO',
      message: 'Version upload completed — Color Grade v4 (2.3 GB, SHA-256 verified)',
      timestamp: '2026-03-06 14:33:08',
      source: 'upload-service',
    },
    {
      id: '3',
      level: 'WARN',
      message: 'High memory usage detected on worker-03 — 87% utilization (threshold: 80%)',
      timestamp: '2026-03-06 14:30:15',
      source: 'monitoring',
    },
    {
      id: '4',
      level: 'INFO',
      message: 'Webhook delivered successfully — Slack #postflow-reviews (approval.granted)',
      timestamp: '2026-03-06 14:28:45',
      source: 'webhook-service',
    },
    {
      id: '5',
      level: 'ERROR',
      message: 'Google Drive API rate limit exceeded — retrying in 30s (attempt 2/5)',
      timestamp: '2026-03-06 14:25:08',
      source: 'storage-connector',
    },
    {
      id: '6',
      level: 'INFO',
      message: 'Thumbnail generation completed — 48 thumbnails for Night Runner Theatrical Cut',
      timestamp: '2026-03-06 14:20:33',
      source: 'media-processor',
    },
    {
      id: '7',
      level: 'WARN',
      message: 'Slow query detected — GET /api/projects/project-1/deliverables (1.2s, threshold: 500ms)',
      timestamp: '2026-03-06 14:15:44',
      source: 'api-gateway',
    },
    {
      id: '8',
      level: 'INFO',
      message: 'Email notification sent — review request to emma.w@apexpost.com',
      timestamp: '2026-03-06 14:10:12',
      source: 'notification-service',
    },
    {
      id: '9',
      level: 'ERROR',
      message: 'Failed to connect to Dropbox API — timeout after 10s (conn-4)',
      timestamp: '2026-03-06 14:05:55',
      source: 'storage-connector',
    },
    {
      id: '10',
      level: 'INFO',
      message: 'Database backup completed — postflow_prod (12.4 GB, incremental)',
      timestamp: '2026-03-06 14:00:00',
      source: 'backup-service',
    },
    {
      id: '11',
      level: 'INFO',
      message: 'CDN cache purged for project-2 assets — 156 objects invalidated',
      timestamp: '2026-03-06 13:55:22',
      source: 'cdn-service',
    },
    {
      id: '12',
      level: 'WARN',
      message: 'SSL certificate for api.postflow.io expires in 14 days — auto-renewal scheduled',
      timestamp: '2026-03-06 13:50:00',
      source: 'cert-manager',
    },
    {
      id: '13',
      level: 'INFO',
      message: 'Scheduled job completed — orphan file cleanup removed 23 temp files (1.8 GB)',
      timestamp: '2026-03-06 13:45:18',
      source: 'scheduler',
    },
    {
      id: '14',
      level: 'ERROR',
      message: 'WebSocket connection dropped — reconnecting client user-6 (jordan.l@apexpost.com)',
      timestamp: '2026-03-06 13:40:33',
      source: 'realtime-service',
    },
    {
      id: '15',
      level: 'INFO',
      message: 'ProRes proxy generation queued — 3 files for Dark Waters S1E04 (est. 12 min)',
      timestamp: '2026-03-06 13:35:07',
      source: 'transcode-service',
    },
    {
      id: '16',
      level: 'INFO',
      message: 'Health check passed — all 8 services responding (avg latency: 23ms)',
      timestamp: '2026-03-06 13:30:00',
      source: 'health-monitor',
    },
  ];

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'ERROR':
        return 'bg-red-500/10 text-red-600';
      case 'WARN':
        return 'bg-orange-500/10 text-orange-600';
      case 'INFO':
        return 'bg-blue-500/10 text-blue-600';
      default:
        return 'bg-gray-500/10 text-gray-600';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Terminal className="w-6 h-6" />
            System Logs
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor system events and errors
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => toast.success('Logs refreshed')}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button variant="outline" onClick={() => toast.info('Filters', { description: 'Advanced log filtering will be available in a future update.' })}>
            <Filter className="w-4 h-4 mr-2" />
            Filter
          </Button>
          <Button variant="outline" onClick={() => toast.success('System logs exported')}>
            <Download className="w-4 h-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b">
              <tr>
                <th className="text-left p-4 font-semibold">Timestamp</th>
                <th className="text-left p-4 font-semibold">Level</th>
                <th className="text-left p-4 font-semibold">Message</th>
                <th className="text-left p-4 font-semibold">Source</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b last:border-0 hover:bg-muted/50">
                  <td className="p-4 font-mono text-sm">{log.timestamp}</td>
                  <td className="p-4">
                    <Badge variant="secondary" className={getLevelColor(log.level)}>
                      {log.level}
                    </Badge>
                  </td>
                  <td className="p-4">{log.message}</td>
                  <td className="p-4">
                    <code className="bg-muted px-2 py-0.5 rounded text-xs">
                      {log.source}
                    </code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
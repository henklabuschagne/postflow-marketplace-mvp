import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Plus, Settings, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export function WebhooksPage() {
  const webhooks = [
    {
      id: '1',
      name: 'Slack — #postflow-reviews',
      url: 'https://hooks.slack.com/services/T04N.../B06R.../xYz...',
      events: ['approval.granted', 'approval.rejected', 'approval.changes-requested'],
      status: 'Active',
      lastTriggered: '15 minutes ago',
      successRate: '99.8%',
    },
    {
      id: '2',
      name: 'Slack — #postflow-uploads',
      url: 'https://hooks.slack.com/services/T04N.../B07K.../aBc...',
      events: ['version.uploaded', 'deliverable.created'],
      status: 'Active',
      lastTriggered: '2 hours ago',
      successRate: '100%',
    },
    {
      id: '3',
      name: 'CI/CD — Render Pipeline',
      url: 'https://ci.apexpost.com/hooks/postflow-render',
      events: ['approval.granted', 'workflow.status-changed'],
      status: 'Active',
      lastTriggered: '1 day ago',
      successRate: '97.2%',
    },
    {
      id: '4',
      name: 'Client Notification Service',
      url: 'https://notify.apexpost.com/api/client-events',
      events: ['share-link.accessed', 'comment.created', 'approval.granted'],
      status: 'Active',
      lastTriggered: '3 hours ago',
      successRate: '100%',
    },
    {
      id: '5',
      name: 'QC Automation Trigger',
      url: 'https://qc.apexpost.com/hooks/auto-check',
      events: ['version.uploaded', 'workflow.status-changed'],
      status: 'Active',
      lastTriggered: '6 hours ago',
      successRate: '95.5%',
    },
    {
      id: '6',
      name: 'Legacy — Frame.io Sync',
      url: 'https://api.frame.io/webhooks/pf-sync',
      events: ['version.uploaded'],
      status: 'Paused',
      lastTriggered: '2 weeks ago',
      successRate: '82.1%',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Configure webhooks for external integrations
        </p>
        <Button onClick={() => toast.info('Add Webhook', { description: 'Webhook configuration will be available when connected to a backend.' })}>
          <Plus className="w-4 h-4 mr-2" />
          Add Webhook
        </Button>
      </div>

      <div className="space-y-4">
        {webhooks.map((webhook) => (
          <Card key={webhook.id} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-lg">{webhook.name}</h3>
                  <Badge
                    variant="secondary"
                    className={
                      webhook.status === 'Active'
                        ? 'bg-green-500/10 text-green-600'
                        : 'bg-amber-500/10 text-amber-600'
                    }
                  >
                    {webhook.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{webhook.successRate} success</span>
                </div>
                <div className="text-sm text-muted-foreground space-y-2">
                  <div>
                    <span className="font-medium">URL:</span>{' '}
                    <code className="bg-muted px-2 py-0.5 rounded text-xs">
                      {webhook.url}
                    </code>
                  </div>
                  <div>
                    <span className="font-medium">Events:</span>{' '}
                    {webhook.events.map((event) => (
                      <Badge key={event} variant="secondary" className="mr-1 text-xs">
                        {event}
                      </Badge>
                    ))}
                  </div>
                  <div>Last triggered: {webhook.lastTriggered}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => toast(`Configuring ${webhook.name}`)}>
                  <Settings className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => toast.error(`Webhook "${webhook.name}" deleted`)}>
                  <Trash2 className="w-4 h-4 text-red-600" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Plus, Copy, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export function APITokensPage() {
  const tokens = [
    {
      id: '1',
      name: 'Production API',
      key: 'pf_live_sk7Kd9mR2xPq...',
      created: '2025-11-15',
      lastUsed: '2026-03-06',
      status: 'Active',
      scope: 'read/write',
      createdBy: 'Michael Rodriguez',
    },
    {
      id: '2',
      name: 'CI/CD Pipeline',
      key: 'pf_live_wN4hF8vL3bTy...',
      created: '2026-01-20',
      lastUsed: '2026-03-06',
      status: 'Active',
      scope: 'read/write',
      createdBy: 'Michael Rodriguez',
    },
    {
      id: '3',
      name: 'Slack Integration',
      key: 'pf_live_jQ6rA1cX9mHe...',
      created: '2026-02-01',
      lastUsed: '2026-03-06',
      status: 'Active',
      scope: 'read-only',
      createdBy: 'Sarah Chen',
    },
    {
      id: '4',
      name: 'Development / Staging',
      key: 'pf_dev_zP8tE5gW2kRn...',
      created: '2026-01-10',
      lastUsed: '2026-03-05',
      status: 'Active',
      scope: 'read/write',
      createdBy: 'Michael Rodriguez',
    },
    {
      id: '5',
      name: 'Legacy Webhook',
      key: 'pf_live_yU3bN7oS1fMa...',
      created: '2025-09-22',
      lastUsed: '2026-02-01',
      status: 'Expiring',
      scope: 'read-only',
      createdBy: 'Michael Rodriguez',
    },
    {
      id: '6',
      name: 'QC Automation Bot',
      key: 'pf_live_dK9mV4pJ6wCx...',
      created: '2026-02-15',
      lastUsed: '2026-03-05',
      status: 'Active',
      scope: 'read/write',
      createdBy: 'Chris Taylor',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Manage API access tokens for integrations
        </p>
        <Button onClick={() => toast.info('Create API Token', { description: 'Token generation will be available when connected to a backend.' })}>
          <Plus className="w-4 h-4 mr-2" />
          Create Token
        </Button>
      </div>

      <div className="space-y-4">
        {tokens.map((token) => (
          <Card key={token.id} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-lg">{token.name}</h3>
                  <Badge
                    variant="secondary"
                    className={
                      token.status === 'Active'
                        ? 'bg-green-500/10 text-green-600'
                        : 'bg-amber-500/10 text-amber-600'
                    }
                  >
                    {token.status}
                  </Badge>
                  <Badge variant="outline" className="text-xs">{token.scope}</Badge>
                </div>
                <div className="flex items-center gap-2 mb-3">
                  <code className="bg-muted px-3 py-1 rounded font-mono text-sm">
                    {token.key}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText(token.key);
                      toast.success('Token copied to clipboard');
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <div className="text-sm text-muted-foreground space-y-1">
                  <div>Created: {token.created} by {token.createdBy}</div>
                  <div>Last used: {token.lastUsed}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toast.success(`Token "${token.name}" regenerated`)}
                >
                  Regenerate
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toast.error(`Token "${token.name}" revoked`)}
                >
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
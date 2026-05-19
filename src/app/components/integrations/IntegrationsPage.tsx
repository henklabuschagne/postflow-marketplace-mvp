import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Plus, ExternalLink, HardDrive, MessageSquare, Film, Cloud, Music, Video, Shield, Workflow } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export function IntegrationsPage() {
  const [connections, setConnections] = useState<Record<string, boolean>>({
    'Google Drive': true,
    'Slack': true,
    'Frame.io': false,
    'Dropbox': true,
    'Amazon S3': false,
    'DaVinci Resolve': false,
    'Avid Media Composer': false,
    'Shotgrid': false,
    'Microsoft Teams': false,
    'Okta SSO': true,
  });

  const integrations = [
    {
      name: 'Google Drive',
      description: 'Stream video, audio, and project files directly from Google Drive. Supports shared drives and team folders.',
      icon: HardDrive,
      category: 'Storage',
      color: 'text-blue-500',
    },
    {
      name: 'Dropbox',
      description: 'Link and stream assets from Dropbox Business. Auto-sync project folders with version tracking.',
      icon: Cloud,
      category: 'Storage',
      color: 'text-blue-600',
    },
    {
      name: 'Amazon S3',
      description: 'Connect S3 buckets for high-performance asset storage and CDN-backed delivery.',
      icon: HardDrive,
      category: 'Storage',
      color: 'text-orange-500',
    },
    {
      name: 'Slack',
      description: 'Real-time notifications for approvals, comments, uploads, and deadline reminders in your Slack channels.',
      icon: MessageSquare,
      category: 'Communication',
      color: 'text-purple-500',
    },
    {
      name: 'Microsoft Teams',
      description: 'Push review requests, approval decisions, and activity alerts to Teams channels.',
      icon: MessageSquare,
      category: 'Communication',
      color: 'text-indigo-500',
    },
    {
      name: 'Frame.io',
      description: 'Import projects and sync review comments bi-directionally between PostFlow and Frame.io.',
      icon: Film,
      category: 'Review',
      color: 'text-violet-500',
    },
    {
      name: 'Shotgrid',
      description: 'Sync VFX shot status, task assignments, and review notes with Autodesk Shotgrid.',
      icon: Video,
      category: 'Production',
      color: 'text-green-500',
    },
    {
      name: 'DaVinci Resolve',
      description: 'Round-trip color grading projects. Export timelines and import graded media automatically.',
      icon: Workflow,
      category: 'NLE',
      color: 'text-red-500',
    },
    {
      name: 'Avid Media Composer',
      description: 'AAF/OMF interchange for editorial round-trips. Bin metadata sync for version tracking.',
      icon: Film,
      category: 'NLE',
      color: 'text-cyan-500',
    },
    {
      name: 'Okta SSO',
      description: 'SAML 2.0 single sign-on for enterprise authentication. Auto-provision users from Okta directory.',
      icon: Shield,
      category: 'Security',
      color: 'text-gray-600',
    },
  ];

  const handleConnect = (name: string) => {
    // MVP mock — toggle connection state
    setConnections((prev) => {
      const next = { ...prev, [name]: !prev[name] };
      toast.success(next[name] ? `${name} connected` : `${name} disconnected`);
      return next;
    });
  };

  return (
    <div className="bg-background p-6">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Connect PostFlow with your favorite tools
          </p>
          <Button onClick={() => toast('Browse integrations marketplace')}>
            <Plus className="w-4 h-4 mr-2" />
            Browse Integrations
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {integrations.map((integration) => {
            const connected = connections[integration.name] ?? false;
            return (
              <Card key={integration.name} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg bg-muted flex items-center justify-center ${integration.color}`}>
                      <integration.icon className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-lg">{integration.name}</h3>
                        <Badge variant="outline" className="text-xs">{integration.category}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {integration.description}
                      </p>
                    </div>
                  </div>
                  {connected && (
                    <Badge variant="secondary" className="bg-green-500/10 text-green-600">
                      Connected
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={connected ? 'outline' : 'default'}
                    className="flex-1"
                    onClick={() => handleConnect(integration.name)}
                  >
                    {connected ? 'Disconnect' : 'Connect'}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => toast(`Opening ${integration.name} documentation`)}>
                    <ExternalLink className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
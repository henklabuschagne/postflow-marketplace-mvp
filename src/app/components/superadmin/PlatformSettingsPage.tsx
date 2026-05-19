import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Settings, Save, Globe, HardDrive, Shield, Bell, Zap, Clock } from 'lucide-react';
import { toast } from 'sonner';

export function PlatformSettingsPage() {
  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Settings className="w-6 h-6" />
            Platform Settings
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Global platform configuration for all organizations
          </p>
        </div>
        <Badge variant="secondary" className="text-xs">Last saved: 2 hours ago by Rachel Torres</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* General */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4" />
            General Settings
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Platform Name</label>
              <Input defaultValue="PostFlow" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Support Email</label>
              <Input type="email" defaultValue="support@postflow.io" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Platform URL</label>
              <Input defaultValue="https://app.postflow.io" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Organizations</label>
              <Input type="number" defaultValue="500" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Projects Per Org</label>
              <Input type="number" defaultValue="100" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Team Members Per Org</label>
              <Input type="number" defaultValue="200" />
            </div>
            <Button onClick={() => toast.success('General settings saved')}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </Card>

        {/* Storage */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <HardDrive className="w-4 h-4" />
            Storage & Media
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Default Storage Quota Per Org (TB)</label>
              <Input type="number" defaultValue="5" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Single File Size (GB)</label>
              <Input type="number" defaultValue="50" />
              <p className="text-xs text-muted-foreground mt-1">Applies to direct uploads; linked storage files have no limit</p>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Proxy Transcode Format</label>
              <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm">
                <option>H.264 (1080p, 8 Mbps)</option>
                <option>H.264 (720p, 4 Mbps)</option>
                <option>H.265 (1080p, 6 Mbps)</option>
                <option>ProRes Proxy (1080p)</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Thumbnail Generation</label>
              <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm">
                <option>Every 5 seconds</option>
                <option>Every 10 seconds</option>
                <option>Every 30 seconds</option>
                <option>Key frames only</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">CDN Region</label>
              <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm">
                <option>US West (Los Angeles)</option>
                <option>US East (Virginia)</option>
                <option>EU West (London)</option>
                <option>Asia Pacific (Tokyo)</option>
                <option>Multi-region (All)</option>
              </select>
            </div>
            <Button onClick={() => toast.success('Storage settings saved')}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </Card>

        {/* Security */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Shield className="w-4 h-4" />
            Security Defaults
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Default Session Timeout (minutes)</label>
              <Input type="number" defaultValue="30" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Failed Login Attempts</label>
              <Input type="number" defaultValue="5" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Lockout Duration (minutes)</label>
              <Input type="number" defaultValue="15" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Minimum Password Length</label>
              <Input type="number" defaultValue="12" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Audit Log Retention (days)</label>
              <Input type="number" defaultValue="90" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Share Link Default Expiry (days)</label>
              <Input type="number" defaultValue="7" />
            </div>
            <Button onClick={() => toast.success('Security defaults saved')}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </Card>

        {/* Notifications & Limits */}
        <Card className="p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2">
            <Bell className="w-4 h-4" />
            Notifications & Rate Limits
          </h3>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Email Send Rate (per org/hour)</label>
              <Input type="number" defaultValue="200" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Webhook Retry Attempts</label>
              <Input type="number" defaultValue="5" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Webhook Timeout (seconds)</label>
              <Input type="number" defaultValue="10" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">API Rate Limit (requests/min per token)</label>
              <Input type="number" defaultValue="300" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Max Concurrent Uploads Per Org</label>
              <Input type="number" defaultValue="10" />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Weekly Digest Day</label>
              <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm">
                <option>Monday</option>
                <option>Friday</option>
                <option>Sunday</option>
              </select>
            </div>
            <Button onClick={() => toast.success('Notification settings saved')}>
              <Save className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </div>
        </Card>
      </div>

      {/* Maintenance */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4" />
          Maintenance & Operations
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Database Backup</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Last: 2 hours ago (12.4 GB incremental)</p>
            <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success('Manual backup initiated')}>
              Run Now
            </Button>
          </div>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 mb-2">
              <HardDrive className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Orphan File Cleanup</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Last: 6 hours ago (23 files, 1.8 GB)</p>
            <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success('Cleanup job queued')}>
              Run Now
            </Button>
          </div>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 mb-2">
              <Shield className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">Security Scan</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Last: 5 days ago (0 critical, 1 low)</p>
            <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success('Security scan started')}>
              Run Now
            </Button>
          </div>
          <div className="p-4 rounded-lg border border-border">
            <div className="flex items-center gap-2 mb-2">
              <Globe className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-medium">CDN Cache Purge</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">Last: 4 hours ago (156 objects)</p>
            <Button variant="outline" size="sm" className="w-full" onClick={() => toast.success('CDN cache purge initiated')}>
              Purge All
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

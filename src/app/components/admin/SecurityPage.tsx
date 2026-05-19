import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Lock, Key, Shield, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

export function SecurityPage() {
  const securitySettings = [
    { name: 'Two-Factor Authentication', enabled: true, description: 'Required for all users — TOTP or hardware key' },
    { name: 'Session Timeout', enabled: true, description: '30 minutes of inactivity — configurable per role' },
    { name: 'IP Whitelist', enabled: false, description: 'Restrict access by IP range — recommended for enterprise' },
    { name: 'Password Policy', enabled: true, description: 'Minimum 12 characters, mixed case, numbers, symbols' },
    { name: 'Single Sign-On (SSO)', enabled: true, description: 'SAML 2.0 via Okta — 12 users enrolled' },
    { name: 'Audit Log Retention', enabled: true, description: '90-day retention with encrypted archival' },
    { name: 'File Encryption at Rest', enabled: true, description: 'AES-256 encryption for all stored assets' },
    { name: 'Brute Force Protection', enabled: true, description: 'Account lockout after 5 failed attempts (15 min cooldown)' },
  ];

  const recentAlerts = [
    {
      id: '1',
      type: 'critical',
      message: '3 failed login attempts from IP 185.220.101.33 — IP temporarily blocked',
      time: '15 minutes ago',
    },
    {
      id: '2',
      type: 'warning',
      message: 'Unusual login location detected for alex.k@apexpost.com (São Paulo, Brazil)',
      time: '2 hours ago',
    },
    {
      id: '3',
      type: 'warning',
      message: 'API token "Legacy Webhook" unused for 30+ days — consider revoking',
      time: '6 hours ago',
    },
    {
      id: '4',
      type: 'info',
      message: 'SSL certificate for api.postflow.io auto-renewed successfully (expires 2027-03-05)',
      time: '1 day ago',
    },
    {
      id: '5',
      type: 'info',
      message: 'Security policy update applied — session timeout reduced from 60 to 30 minutes',
      time: '2 days ago',
    },
    {
      id: '6',
      type: 'warning',
      message: 'Client user ava.m@clientstudio.com accessed 3 share links from new device',
      time: '3 days ago',
    },
    {
      id: '7',
      type: 'info',
      message: 'Monthly vulnerability scan completed — 0 critical, 1 low-severity finding',
      time: '5 days ago',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Security Score */}
      <Card className="p-6 bg-gradient-to-r from-green-500/5 to-blue-500/5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold mb-2">Security Score</h3>
            <p className="text-muted-foreground text-sm">Your organization is well protected</p>
          </div>
          <div className="text-center">
            <div className="text-5xl font-bold text-green-600">92</div>
            <p className="text-sm text-muted-foreground">/ 100</p>
          </div>
        </div>
      </Card>

      {/* Security Settings */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          Organization Security Policies
        </h3>
        <div className="space-y-3">
          {securitySettings.map((setting, i) => (
            <div key={i} className="flex items-center justify-between p-4 bg-muted/30 rounded-lg">
              <div>
                <div className="font-medium mb-1">{setting.name}</div>
                <div className="text-sm text-muted-foreground">{setting.description}</div>
              </div>
              <Badge
                variant="secondary"
                className={
                  setting.enabled
                    ? 'bg-green-500/10 text-green-600'
                    : 'bg-gray-500/10 text-gray-600'
                }
              >
                {setting.enabled ? 'Enabled' : 'Disabled'}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {/* Recent Security Alerts */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5" />
          Recent Security Alerts
        </h3>
        <div className="space-y-3">
          {recentAlerts.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-lg ${
                alert.type === 'critical'
                  ? 'bg-red-500/10 border border-red-500/20'
                  : alert.type === 'warning'
                  ? 'bg-orange-500/10 border border-orange-500/20'
                  : 'bg-blue-500/10 border border-blue-500/20'
              }`}
            >
              <div className="flex items-start justify-between">
                <p className="flex-1">{alert.message}</p>
                <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">
                  {alert.time}
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Quick Actions */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="justify-start" onClick={() => toast.success('All API keys have been reset')}>
            <Key className="w-4 h-4 mr-2" />
            Reset All API Keys
          </Button>
          <Button variant="outline" className="justify-start" onClick={() => toast.success('Password reset initiated for all users')}>
            <Lock className="w-4 h-4 mr-2" />
            Force Password Reset
          </Button>
          <Button variant="outline" className="justify-start" onClick={() => toast.info('Permissions Review', { description: 'Detailed permissions audit will be available in a future update.' })}>
            <Shield className="w-4 h-4 mr-2" />
            Review Permissions
          </Button>
          <Button variant="outline" className="justify-start" onClick={() => toast.info('Security Alerts', { description: 'Alert management will be available in a future update.' })}>
            <AlertTriangle className="w-4 h-4 mr-2" />
            View All Alerts
          </Button>
        </div>
      </Card>
    </div>
  );
}
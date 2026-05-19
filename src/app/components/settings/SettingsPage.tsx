import { useEffect, useMemo, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  CreditCard,
  Plug,
  HardDrive,
  Cloud,
  Key,
  Globe,
  Monitor,
  Moon,
  Sun,
  Workflow,
  Webhook,
  Lock,
  Zap,
  Save,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { WorkflowTemplatesPage } from '../admin/WorkflowTemplatesPage';
import { APITokensPage } from '../admin/APITokensPage';
import { WebhooksPage } from '../admin/WebhooksPage';
import { SecurityPage } from '../admin/SecurityPage';
import { AISettingsPage } from './ai/AISettingsPage';
import { useRBAC } from '../../hooks/useRBAC';
import { useAppStore } from '../../hooks/useAppStore';
import { useAuth } from '../../contexts/AuthContext';
import { isClientReviewRole, isProjectManagerRole, isReadOnlyRole, isTalentRole, isTenantAdminRole } from '../../lib/roleRouting';
import {
  addBillingHistory,
  getBillingSettings,
  getIntegrationRecords,
  getMockSessions,
  getPersonalSettings,
  getStorageConnections,
  revokeMockSession,
  saveBillingSettings,
  savePersonalSettings,
  toggleIntegrationRecord,
  toggleStorageConnection,
  type BillingSettings,
  type IntegrationRecord,
  type MockSession,
  type PersonalSettings,
  type StorageConnection,
} from '../../lib/settingsPersistenceService';

const talentRoles = ['Editor', 'Colorist', 'VFX Artist', 'Sound Designer', 'Music Composer'];

function formatDate(value?: string) {
  if (!value) return 'Never';
  try {
    return new Date(value).toLocaleString();
  } catch {
    return value;
  }
}

function groupByCategory(records: IntegrationRecord[]) {
  return records.reduce<Record<string, IntegrationRecord[]>>((acc, record) => {
    acc[record.category] = acc[record.category] || [];
    acc[record.category].push(record);
    return acc;
  }, {});
}

export function SettingsPage() {
  const { ctx } = useRBAC();
  const { preferences, actions } = useAppStore('preferences');
  const { user, updateProfile } = useAuth();
  const role = user?.role;
  const userId = user?.id;

  const isTenantAdmin = isTenantAdminRole(role);
  const isProducer = isProjectManagerRole(role);
  const isTalent = isTalentRole(role);
  const isViewer = isReadOnlyRole(role);
  const isClient = isClientReviewRole(role);

  const canManageTenantBilling = isTenantAdmin;
  const canManageTenantIntegrations = isTenantAdmin;
  const canManageTenantStorage = isTenantAdmin;
  const canManageWorkflows = isTenantAdmin || isProducer;
  const canManageAI = isTenantAdmin || isProducer;
  const canManageApiSecurity = isTenantAdmin && ctx.actions.canChangeRoles;
  const isPersonalOnlyUser = isTalent || isViewer || isClient;

  const [personalSettings, setPersonalSettings] = useState<PersonalSettings>(() => getPersonalSettings(userId, role));
  const [profileName, setProfileName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar || '');
  const [sessions, setSessions] = useState<MockSession[]>(() => getMockSessions(userId));
  const [integrations, setIntegrations] = useState<IntegrationRecord[]>(() => getIntegrationRecords(userId));
  const [storageConnections, setStorageConnections] = useState<StorageConnection[]>(() => getStorageConnections(userId));
  const [billing, setBilling] = useState<BillingSettings>(() => getBillingSettings(userId));
  const [passwordFields, setPasswordFields] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    setPersonalSettings(getPersonalSettings(userId, role));
    setProfileName(user?.name || '');
    setAvatarUrl(user?.avatar || '');
    setSessions(getMockSessions(userId));
    setIntegrations(getIntegrationRecords(userId));
    setStorageConnections(getStorageConnections(userId));
    setBilling(getBillingSettings(userId));
  }, [userId, role, user?.name, user?.avatar]);

  const integrationGroups = useMemo(() => groupByCategory(integrations), [integrations]);
  const activeStorageCount = storageConnections.filter(provider => provider.connected).length;
  const totalStorageGb = storageConnections.reduce((total, provider) => total + (provider.connected ? provider.usedGb : 0), 0);

  const saveProfileAndPersonalSettings = async () => {
    if (!user) return;

    const cleanName = profileName.trim();
    if (!cleanName) {
      toast.error('Display name is required');
      return;
    }

    await updateProfile({ name: cleanName, avatar: avatarUrl.trim() });
    savePersonalSettings(user.id, personalSettings);
    toast.success('Profile and preferences saved', {
      description: 'Mock settings are persisted in this browser.',
    });
  };

  const savePersonalPreferences = () => {
    if (!user) return;
    savePersonalSettings(user.id, personalSettings);
    toast.success('Personal preferences saved', {
      description: 'Default view, timezone, date format, and language now persist in mock mode.',
    });
  };

  const updateMockPassword = () => {
    if (!user) return;
    if (!passwordFields.current || !passwordFields.next || !passwordFields.confirm) {
      toast.error('Complete all password fields');
      return;
    }
    if (passwordFields.next !== passwordFields.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordFields.next.length < 6) {
      toast.error('Use at least 6 characters for the mock password');
      return;
    }

    const nextSettings = {
      ...personalSettings,
      lastPasswordUpdatedAt: new Date().toISOString(),
    };
    setPersonalSettings(savePersonalSettings(user.id, nextSettings));
    setPasswordFields({ current: '', next: '', confirm: '' });
    toast.success('Mock password update recorded', {
      description: 'Demo login still uses demo123 unless this is connected to a real auth backend.',
    });
  };

  const handleRevokeSession = (sessionId: string) => {
    setSessions(revokeMockSession(userId, sessionId));
    toast.success('Session revoked in mock mode');
  };

  const handleToggleIntegration = (integrationId: string) => {
    const next = toggleIntegrationRecord(userId, integrationId);
    setIntegrations(next);
    const integration = next.find(item => item.id === integrationId);
    toast.success(`${integration?.name || 'Integration'} ${integration?.connected ? 'connected' : 'disconnected'}`);
  };

  const handleToggleStorage = (storageId: string) => {
    const next = toggleStorageConnection(userId, storageId);
    setStorageConnections(next);
    const provider = next.find(item => item.id === storageId);
    toast.success(`${provider?.name || 'Storage'} ${provider?.connected ? 'connected' : 'disconnected'}`);
  };

  const handlePlanChange = () => {
    const nextPlan = billing.plan === 'Enterprise' ? 'Professional' : 'Enterprise';
    const nextBilling = saveBillingSettings(userId, {
      ...billing,
      plan: nextPlan,
      monthlyCost: nextPlan === 'Enterprise' ? 149 : 49,
      seatsTotal: nextPlan === 'Enterprise' ? 50 : 15,
      history: [
        {
          id: `billing-${Date.now()}`,
          type: 'plan-change',
          title: `Changed mock plan to ${nextPlan}`,
          description: 'Local mock billing plan updated for MVP demo purposes.',
          createdAt: new Date().toISOString(),
        },
        ...billing.history,
      ].slice(0, 12),
    });
    setBilling(nextBilling);
    toast.success(`Mock plan changed to ${nextPlan}`);
  };

  const handlePaymentUpdate = () => {
    const nextBilling = saveBillingSettings(userId, {
      ...billing,
      paymentBrand: billing.paymentBrand === 'Visa' ? 'Mastercard' : 'Visa',
      paymentLast4: billing.paymentLast4 === '4242' ? '1881' : '4242',
      paymentExpiry: billing.paymentExpiry === '12/2027' ? '08/2028' : '12/2027',
      history: [
        {
          id: `billing-${Date.now()}`,
          type: 'payment-update',
          title: 'Updated mock payment method',
          description: 'Payment method token changed in browser-local mock billing state.',
          createdAt: new Date().toISOString(),
        },
        ...billing.history,
      ].slice(0, 12),
    });
    setBilling(nextBilling);
    toast.success('Mock payment method updated');
  };

  const handleInvoiceDownload = (invoiceId: string) => {
    const nextBilling = addBillingHistory(userId, {
      type: 'invoice-download',
      title: `Invoice ${invoiceId} downloaded`,
      description: 'Mock invoice PDF download recorded in billing history.',
    });
    setBilling(nextBilling);
    toast.success('Mock invoice download recorded');
  };

  const handleBillingSettings = () => {
    const nextBilling = addBillingHistory(userId, {
      type: 'billing-settings',
      title: 'Opened billing settings',
      description: 'Billing settings action recorded for MVP mock auditability.',
    });
    setBilling(nextBilling);
    toast.success('Billing settings action recorded');
  };

  return (
    <div className="pf-page-shell bg-background p-4 sm:p-6 w-full max-w-full overflow-x-hidden">
      <Tabs defaultValue="profile" className="space-y-6">
        <TabsList className="max-w-full overflow-x-auto flex flex-nowrap justify-start">
          <TabsTrigger value="profile"><User className="w-4 h-4 mr-2" />Profile</TabsTrigger>
          <TabsTrigger value="notifications"><Bell className="w-4 h-4 mr-2" />Notifications</TabsTrigger>
          <TabsTrigger value="appearance"><Palette className="w-4 h-4 mr-2" />Appearance</TabsTrigger>
          <TabsTrigger value="security"><Shield className="w-4 h-4 mr-2" />Security</TabsTrigger>
          {canManageTenantIntegrations && <TabsTrigger value="integrations"><Plug className="w-4 h-4 mr-2" />Integrations</TabsTrigger>}
          {canManageTenantStorage && <TabsTrigger value="storage"><HardDrive className="w-4 h-4 mr-2" />Storage</TabsTrigger>}
          {canManageTenantBilling && <TabsTrigger value="billing"><CreditCard className="w-4 h-4 mr-2" />Billing</TabsTrigger>}
          {canManageWorkflows && <TabsTrigger value="workflows"><Workflow className="w-4 h-4 mr-2" />Workflows</TabsTrigger>}
          {canManageApiSecurity && <TabsTrigger value="api-tokens"><Key className="w-4 h-4 mr-2" />API Tokens</TabsTrigger>}
          {canManageApiSecurity && <TabsTrigger value="webhooks"><Webhook className="w-4 h-4 mr-2" />Webhooks</TabsTrigger>}
          {canManageApiSecurity && <TabsTrigger value="org-security"><Lock className="w-4 h-4 mr-2" />Org Security</TabsTrigger>}
          {canManageAI && <TabsTrigger value="ai-settings"><Zap className="w-4 h-4 mr-2" />AI</TabsTrigger>}
        </TabsList>

        {isPersonalOnlyUser && (
          <Card className="p-4 border-blue-200 bg-blue-50/60 text-blue-900">
            <div className="flex items-start gap-3">
              <Shield className="w-5 h-5 mt-0.5 text-blue-600" />
              <div>
                <p className="font-semibold text-sm">Personal settings only</p>
                <p className="text-xs text-blue-800/80">Your role can manage profile, notification, appearance, and account security preferences. Tenant configuration, billing, integrations, storage, API tokens, webhooks, organisation security, workflows, and AI administration are hidden unless your role is upgraded.</p>
              </div>
            </div>
          </Card>
        )}

        <TabsContent value="profile">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><User className="w-5 h-5" />Profile Information</h3>
              <div className="space-y-4">
                <div className="flex items-center gap-4 mb-6">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={profileName || user?.name || 'Profile'} className="w-20 h-20 rounded-full object-cover border" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
                      {(profileName || user?.name || 'User').split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <label className="text-sm font-medium mb-2 block">Avatar URL</label>
                    <Input value={avatarUrl} onChange={event => setAvatarUrl(event.target.value)} placeholder="https://..." />
                    <p className="text-xs text-muted-foreground mt-1">Saved locally in mock mode.</p>
                  </div>
                </div>

                <div><label className="text-sm font-medium mb-2 block">Full Name</label><Input value={profileName} onChange={event => setProfileName(event.target.value)} /></div>
                <div><label className="text-sm font-medium mb-2 block">Email</label><Input type="email" value={user?.email || ''} readOnly className="bg-muted" /></div>
                <div><label className="text-sm font-medium mb-2 block">Job Title / Role Label</label><Input value={personalSettings.jobTitle} onChange={event => setPersonalSettings({ ...personalSettings, jobTitle: event.target.value })} /></div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Bio</label>
                  <textarea className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm min-h-[92px]" value={personalSettings.bio} onChange={event => setPersonalSettings({ ...personalSettings, bio: event.target.value })} />
                </div>
                <Button onClick={saveProfileAndPersonalSettings} className="gap-2"><Save className="w-4 h-4" />Save Profile</Button>
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2"><Globe className="w-5 h-5" />Personal Preferences</h3>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Default Project View</label>
                  <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" value={personalSettings.defaultProjectView} onChange={event => setPersonalSettings({ ...personalSettings, defaultProjectView: event.target.value as PersonalSettings['defaultProjectView'] })}>
                    <option value="grid">Grid View</option>
                    <option value="list">List View</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Timezone</label>
                  <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" value={personalSettings.timezone} onChange={event => setPersonalSettings({ ...personalSettings, timezone: event.target.value })}>
                    <option>Africa/Johannesburg (SAST)</option>
                    <option>America/Los_Angeles (PT)</option>
                    <option>America/New_York (ET)</option>
                    <option>Europe/London (GMT)</option>
                    <option>Asia/Tokyo (JST)</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Date Format</label>
                  <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" value={personalSettings.dateFormat} onChange={event => setPersonalSettings({ ...personalSettings, dateFormat: event.target.value as PersonalSettings['dateFormat'] })}>
                    <option>DD/MM/YYYY</option>
                    <option>MM/DD/YYYY</option>
                    <option>YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">Language</label>
                  <select className="w-full px-3 py-2 rounded-md border border-border bg-background text-sm" value={personalSettings.language} onChange={event => setPersonalSettings({ ...personalSettings, language: event.target.value })}>
                    <option>English</option>
                    <option>Spanish</option>
                    <option>French</option>
                    <option>German</option>
                    <option>Japanese</option>
                  </select>
                </div>
                <Button onClick={savePersonalPreferences} className="gap-2"><Save className="w-4 h-4" />Save Preferences</Button>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Email Notifications</h3>
              <div className="space-y-3">
                {([
                  { key: 'newVersions' as const, label: 'New version uploads', description: 'When a team member uploads a new version' },
                  { key: 'reviewRequests' as const, label: 'Review requests', description: 'When someone requests your review' },
                  { key: 'approvalDecisions' as const, label: 'Approval decisions', description: 'When a version is approved or rejected' },
                  { key: 'commentsMentions' as const, label: 'Comments & mentions', description: 'When you are mentioned in a comment' },
                  { key: 'deadlineReminders' as const, label: 'Deadline reminders', description: '24 and 2 hours before a deadline' },
                  { key: 'weeklyDigest' as const, label: 'Weekly digest', description: "Summary of the week's activity" },
                ]).map(pref => (
                  <div key={pref.key} className="flex items-center justify-between p-3 rounded-lg border border-border gap-3">
                    <div><span className="text-sm font-medium">{pref.label}</span><p className="text-xs text-muted-foreground">{pref.description}</p></div>
                    <Button variant={preferences.emailNotifications[pref.key] ? 'default' : 'outline'} size="sm" onClick={async () => {
                      const result = await actions.updateEmailNotificationPref(pref.key, !preferences.emailNotifications[pref.key]);
                      if (result.success) toast.success(`${pref.label} ${preferences.emailNotifications[pref.key] ? 'disabled' : 'enabled'}`);
                      else toast.error(result.error.message);
                    }}>{preferences.emailNotifications[pref.key] ? 'On' : 'Off'}</Button>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold mb-4">In-App Notifications</h3>
              <div className="space-y-3">
                {([
                  { key: 'pushNotifications' as const, label: 'Push notifications', description: 'Browser push notifications' },
                  { key: 'soundAlerts' as const, label: 'Sound alerts', description: 'Play a sound for new notifications' },
                  { key: 'desktopNotifications' as const, label: 'Desktop notifications', description: 'Show native desktop notifications' },
                  { key: 'badgeCount' as const, label: 'Badge count', description: 'Show unread count in browser tab' },
                ]).map(pref => (
                  <div key={pref.key} className="flex items-center justify-between p-3 rounded-lg border border-border gap-3">
                    <div><span className="text-sm font-medium">{pref.label}</span><p className="text-xs text-muted-foreground">{pref.description}</p></div>
                    <Button variant={preferences.inAppNotifications[pref.key] ? 'default' : 'outline'} size="sm" onClick={async () => {
                      const result = await actions.updateInAppNotificationPref(pref.key, !preferences.inAppNotifications[pref.key]);
                      if (result.success) toast.success(`${pref.label} ${preferences.inAppNotifications[pref.key] ? 'disabled' : 'enabled'}`);
                      else toast.error(result.error.message);
                    }}>{preferences.inAppNotifications[pref.key] ? 'On' : 'Off'}</Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="appearance">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Theme</h3>
              <div className="grid grid-cols-3 gap-3">
                {([{ id: 'light' as const, label: 'Light', icon: Sun }, { id: 'dark' as const, label: 'Dark', icon: Moon }, { id: 'system' as const, label: 'System', icon: Monitor }]).map(theme => {
                  const Icon = theme.icon;
                  const isActive = preferences.theme === theme.id;
                  return <button key={theme.id} onClick={async () => {
                    const result = await actions.updatePreferences({ theme: theme.id });
                    if (result.success) toast.success(`Theme set to ${theme.label}`);
                    else toast.error(result.error.message);
                  }} className={`p-4 rounded-lg border-2 text-center transition-colors ${isActive ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'}`}>
                    <Icon className="w-6 h-6 mx-auto mb-2" /><span className="text-sm font-medium">{theme.label}</span>
                  </button>;
                })}
              </div>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Display</h3>
              <div className="space-y-4">
                {([
                  { key: 'compactMode' as const, label: 'Compact mode', description: 'Reduce padding and spacing' },
                  { key: 'showWorkflowColors' as const, label: 'Show workflow colors', description: 'Color-code items by workflow team' },
                  { key: 'animations' as const, label: 'Animations', description: 'Enable interface animations' },
                ]).map(pref => (
                  <div key={pref.key} className="flex items-center justify-between p-3 rounded-lg border border-border gap-3">
                    <div><span className="text-sm font-medium">{pref.label}</span><p className="text-xs text-muted-foreground">{pref.description}</p></div>
                    <Button variant={preferences[pref.key] ? 'default' : 'outline'} size="sm" onClick={async () => {
                      const result = await actions.updatePreferences({ [pref.key]: !preferences[pref.key] });
                      if (result.success) toast.success(`${pref.label} ${preferences[pref.key] ? 'disabled' : 'enabled'}`);
                      else toast.error(result.error.message);
                    }}>{preferences[pref.key] ? 'On' : 'Off'}</Button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="security">
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Password & Authentication</h3>
              <div className="space-y-4">
                <Input type="password" placeholder="Current password" value={passwordFields.current} onChange={event => setPasswordFields({ ...passwordFields, current: event.target.value })} />
                <Input type="password" placeholder="New password" value={passwordFields.next} onChange={event => setPasswordFields({ ...passwordFields, next: event.target.value })} />
                <Input type="password" placeholder="Confirm new password" value={passwordFields.confirm} onChange={event => setPasswordFields({ ...passwordFields, confirm: event.target.value })} />
                <Button onClick={updateMockPassword}>Update Password</Button>
                <p className="text-xs text-muted-foreground">Last mock password update: {formatDate(personalSettings.lastPasswordUpdatedAt)}</p>
              </div>
              <div className="mt-6 pt-6 border-t border-border">
                <h4 className="font-medium mb-3">Two-Factor Authentication</h4>
                <div className="flex items-center justify-between p-3 rounded-lg border border-border">
                  <div><span className="text-sm font-medium">Authenticator App</span><p className="text-xs text-muted-foreground">Mock 2FA status for MVP demo</p></div>
                  <Badge variant="secondary" className="bg-green-500/10 text-green-600"><CheckCircle2 className="w-3 h-3 mr-1" />Enabled</Badge>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold mb-4">Active Sessions</h3>
              <div className="space-y-3">
                {sessions.filter(session => !session.revokedAt).map(session => (
                  <div key={session.id} className="flex items-center justify-between p-3 rounded-lg border border-border gap-3">
                    <div><div className="flex items-center gap-2"><span className="text-sm font-medium">{session.device}</span>{session.current && <Badge variant="secondary" className="text-xs bg-green-500/10 text-green-600">Current</Badge>}</div><p className="text-xs text-muted-foreground">{session.location} · {session.lastActive}</p></div>
                    {!session.current && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => handleRevokeSession(session.id)}>Revoke</Button>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>

        {canManageTenantIntegrations && <TabsContent value="integrations"><div className="space-y-6">
          <div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Connect PostFlow with your favourite tools. Connections persist locally in mock mode.</p><Badge variant="secondary">{integrations.filter(i => i.connected).length} connected</Badge></div>
          {Object.entries(integrationGroups).map(([category, records]) => <div key={category}><h3 className="font-semibold mb-3">{category}</h3><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{records.map(integration => <Card key={integration.id} className="p-5"><div className="flex items-start justify-between mb-3"><div className="flex items-center gap-3"><div className="text-2xl">{integration.icon}</div><div><h4 className="font-medium">{integration.name}</h4><p className="text-xs text-muted-foreground">{integration.description}</p></div></div>{integration.connected ? <Badge variant="secondary" className="bg-green-500/10 text-green-600 text-xs">Connected</Badge> : <Badge variant="secondary" className="text-xs">Not connected</Badge>}</div><p className="text-xs text-muted-foreground mb-3">Last action: {formatDate(integration.lastActionAt || integration.configuredAt)}</p><Button variant={integration.connected ? 'outline' : 'default'} size="sm" className="w-full" onClick={() => handleToggleIntegration(integration.id)}>{integration.connected ? 'Disconnect' : 'Connect'}</Button></Card>)}</div></div>)}
        </div></TabsContent>}

        {canManageTenantStorage && <TabsContent value="storage"><div className="space-y-6">
          <div className="flex items-center justify-between gap-4"><p className="text-sm text-muted-foreground">Manage external storage connections. This is browser-local mock state.</p><Button variant="outline" onClick={() => { setStorageConnections(getStorageConnections(userId)); toast.success('Storage connection state refreshed'); }}><RefreshCw className="w-4 h-4 mr-2" />Refresh</Button></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4"><Card className="p-5"><h4 className="font-medium text-sm mb-3">Total Linked Files</h4><p className="text-3xl font-bold">247</p><p className="text-xs text-muted-foreground mt-1">Across connected providers</p></Card><Card className="p-5"><h4 className="font-medium text-sm mb-3">Referenced Storage</h4><p className="text-3xl font-bold">{totalStorageGb.toFixed(1)} GB</p><p className="text-xs text-muted-foreground mt-1">Browser-local estimate</p></Card><Card className="p-5"><h4 className="font-medium text-sm mb-3">Active Connections</h4><p className="text-3xl font-bold">{activeStorageCount}</p><p className="text-xs text-muted-foreground mt-1">of {storageConnections.length} configured</p></Card></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{storageConnections.map(provider => <Card key={provider.id} className="p-5"><div className="flex items-start justify-between mb-4"><div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center"><Cloud className="w-6 h-6" /></div>{provider.connected ? <Badge variant="secondary" className="bg-green-500/10 text-green-600">Connected</Badge> : <Badge variant="secondary">Not Connected</Badge>}</div><h4 className="font-semibold mb-1">{provider.name}</h4><div className="space-y-1 text-xs text-muted-foreground mb-4"><p>Type: {provider.type}</p><p>Last sync: {formatDate(provider.lastSyncAt)}</p><p>Quota: {provider.connected ? `${provider.usedGb.toFixed(1)} GB / ${provider.totalGb.toFixed(0)} GB` : 'Not connected'}</p></div><Button variant={provider.connected ? 'outline' : 'default'} className="w-full" size="sm" onClick={() => handleToggleStorage(provider.id)}>{provider.connected ? 'Disconnect' : 'Connect'}</Button></Card>)}</div>
        </div></TabsContent>}

        {canManageTenantBilling && <TabsContent value="billing"><div className="space-y-6">
          <Card className="p-6"><div className="flex items-start justify-between gap-4 flex-wrap"><div><div className="flex items-center gap-2 mb-2"><h3 className="text-xl font-semibold">{billing.plan} Plan</h3><Badge variant="secondary" className="bg-blue-500/10 text-blue-600">{billing.status}</Badge></div><p className="text-muted-foreground text-sm mb-4">Mock billing state persists locally for MVP demo flows.</p><div className="grid grid-cols-3 gap-6 text-sm"><div><p className="text-muted-foreground">Monthly Cost</p><p className="text-2xl font-bold">${billing.monthlyCost}<span className="text-sm text-muted-foreground font-normal">/mo</span></p></div><div><p className="text-muted-foreground">Team Seats</p><p className="text-2xl font-bold">{billing.seatsUsed}<span className="text-sm text-muted-foreground font-normal">/{billing.seatsTotal}</span></p></div><div><p className="text-muted-foreground">Next Billing</p><p className="text-2xl font-bold">{new Date(billing.nextBillingDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p></div></div></div><div className="flex gap-2"><Button variant="outline" onClick={handlePlanChange}>Change Plan</Button><Button variant="outline" onClick={handleBillingSettings}><Settings className="w-4 h-4 mr-2" />Billing Settings</Button></div></div></Card>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6"><Card className="p-6"><h3 className="font-semibold mb-4">Payment Method</h3><div className="flex items-center gap-4 p-4 rounded-lg border border-border"><CreditCard className="w-8 h-8 text-muted-foreground" /><div><p className="font-medium">{billing.paymentBrand} ending in {billing.paymentLast4}</p><p className="text-xs text-muted-foreground">Expires {billing.paymentExpiry}</p></div><Button variant="ghost" size="sm" className="ml-auto" onClick={handlePaymentUpdate}>Update</Button></div></Card><Card className="p-6"><h3 className="font-semibold mb-4">Recent Invoices</h3><div className="space-y-2">{billing.invoices.map(invoice => <div key={invoice.id} className="flex items-center justify-between p-3 rounded-lg border border-border"><div className="flex items-center gap-3"><span className="text-sm">{new Date(invoice.date).toLocaleDateString()}</span><span className="text-sm font-medium">${invoice.amount.toFixed(2)}</span></div><div className="flex items-center gap-2"><Badge variant="secondary" className={`text-xs ${invoice.status === 'paid' ? 'bg-green-500/10 text-green-600' : invoice.status === 'overdue' ? 'bg-red-500/10 text-red-600' : 'bg-yellow-500/10 text-yellow-600'}`}>{invoice.status}</Badge><Button variant="ghost" size="sm" onClick={() => handleInvoiceDownload(invoice.id)}>Download</Button></div></div>)}</div></Card></div>
          <Card className="p-6"><h3 className="font-semibold mb-4 flex items-center gap-2"><FileText className="w-5 h-5" />Billing Action History</h3>{billing.history.length === 0 ? <p className="text-sm text-muted-foreground">No mock billing actions recorded yet.</p> : <div className="space-y-2">{billing.history.map(item => <div key={item.id} className="flex items-start justify-between p-3 rounded-lg border border-border gap-3"><div><p className="text-sm font-medium">{item.title}</p><p className="text-xs text-muted-foreground">{item.description}</p></div><span className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(item.createdAt)}</span></div>)}</div>}</Card>
        </div></TabsContent>}

        {canManageWorkflows && <TabsContent value="workflows"><WorkflowTemplatesPage /></TabsContent>}
        {canManageApiSecurity && <TabsContent value="api-tokens"><APITokensPage /></TabsContent>}
        {canManageApiSecurity && <TabsContent value="webhooks"><WebhooksPage /></TabsContent>}
        {canManageApiSecurity && <TabsContent value="org-security"><SecurityPage /></TabsContent>}
        {canManageAI && <TabsContent value="ai-settings"><AISettingsPage /></TabsContent>}
      </Tabs>
    </div>
  );
}

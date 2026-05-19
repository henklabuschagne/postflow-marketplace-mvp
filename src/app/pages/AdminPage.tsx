import { useState } from 'react';
import { AllUsersPage } from '../components/admin/AllUsersPage';
import { OrganizationsPage } from '../components/admin/OrganizationsPage';
import { AuditLogsPage } from '../components/admin/AuditLogsPage';
import { SystemLogsPage } from '../components/admin/SystemLogsPage';
import { SecurityPage } from '../components/admin/SecurityPage';
import { ROIProjectionsPage } from '../components/admin/ROIProjectionsPage';
import { cn } from '../lib/utils';
import {
  BarChart2, Building2, Users, ShieldCheck, ScrollText, Server,
} from 'lucide-react';

type AdminTab = 'roi' | 'orgs' | 'users' | 'security' | 'audit' | 'system';

const TABS: { id: AdminTab; label: string; icon: React.ElementType }[] = [
  { id: 'roi', label: 'ROI & Projections', icon: BarChart2 },
  { id: 'orgs', label: 'Organizations', icon: Building2 },
  { id: 'users', label: 'All Users', icon: Users },
  { id: 'security', label: 'Security', icon: ShieldCheck },
  { id: 'audit', label: 'Audit Logs', icon: ScrollText },
  { id: 'system', label: 'System', icon: Server },
];

export function AdminPage() {
  const [activeTab, setActiveTab] = useState<AdminTab>('roi');
  const [selectedOrgId, setSelectedOrgId] = useState('org-1');

  return (
    <div className="flex flex-col w-full h-full">
      {/* Page header */}
      <div className="px-6 md:px-12 pt-8 pb-0 border-b border-border bg-card/40">
        <div className="mb-4">
          <h1 className="text-3xl font-black tracking-tight">Platform Administration</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage organizations, users, revenue analytics, and platform health.
          </p>
        </div>
        {/* Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto pb-0 scrollbar-none">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center gap-2 px-4 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors',
                activeTab === tab.id
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-muted-foreground hover:text-foreground hover:border-border',
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto px-6 md:px-12 py-8">
        {activeTab === 'roi' && <ROIProjectionsPage />}
        {activeTab === 'orgs' && (
          <OrganizationsPage onSelectOrganization={setSelectedOrgId} />
        )}
        {activeTab === 'users' && <AllUsersPage selectedOrgId={selectedOrgId} />}
        {activeTab === 'security' && <SecurityPage />}
        {activeTab === 'audit' && <AuditLogsPage />}
        {activeTab === 'system' && <SystemLogsPage />}
      </div>
    </div>
  );
}

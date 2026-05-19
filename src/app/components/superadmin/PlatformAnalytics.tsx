import { useState, useEffect } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import type { PlatformAnalytics, OrganizationBilling } from '../../types/billing.types';
import { toast } from 'sonner@2.0.3';
import { useAppStore } from '../../hooks/useAppStore';
import {
  TrendingUp,
  DollarSign,
  Users,
  Package,
  Database,
  Activity,
  Building2,
  Search,
  Download,
  Filter,
  BarChart3,
  PieChart,
  Server,
  Zap,
  Loader2,
} from 'lucide-react';

export function PlatformAnalyticsDashboard() {
  const [searchQuery, setSearchQuery] = useState('');
  const [timeRange, setTimeRange] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<PlatformAnalytics | null>(null);
  const [organizations, setOrganizations] = useState<OrganizationBilling[]>([]);

  const { actions } = useAppStore();

  // Fetch via API layer (Phase 6 migration)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    Promise.all([
      actions.getPlatformAnalytics(),
      actions.getOrganizationsBilling(),
    ]).then(([analyticsResult, orgsResult]) => {
      if (cancelled) return;
      if (analyticsResult.success) setAnalytics(analyticsResult.data);
      if (orgsResult.success) setOrganizations(orgsResult.data);
      setLoading(false);
    });

    return () => { cancelled = true; };
  }, [timeRange]);

  if (loading || !analytics) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        <span className="ml-2 text-muted-foreground">Loading platform analytics...</span>
      </div>
    );
  }

  const filteredOrganizations = organizations.filter(org =>
    org.organizationName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: OrganizationBilling['subscriptionStatus']) => {
    switch (status) {
      case 'active': return 'bg-green-500/10 text-green-600 border-green-500/20';
      case 'trialing': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'past_due': return 'bg-red-500/10 text-red-600 border-red-500/20';
      case 'canceled': return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="w-6 h-6" />
            Platform Analytics
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time insights into organizations, revenue, and platform usage
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => {
            toast.success('Report exported', { description: `Platform analytics for ${timeRange} range exported as CSV` });
          }}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" onClick={() => {
            setShowFilters(!showFilters);
            if (!showFilters) toast('Filters panel opened');
          }}>
            <Filter className="w-4 h-4 mr-2" />
            Filters
          </Button>
        </div>
      </div>

      {/* Time Range Selector */}
      <div className="flex gap-2">
        {(['day', 'week', 'month', 'year'] as const).map((range) => (
          <Button
            key={range}
            variant={timeRange === range ? 'default' : 'outline'}
            size="sm"
            onClick={() => setTimeRange(range)}
            className="capitalize"
          >
            {range}
          </Button>
        ))}
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* MRR */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Monthly Recurring Revenue</p>
              <p className="text-3xl font-bold mt-1">${analytics.monthlyRecurringRevenue.toLocaleString()}</p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-green-600" />
                <span className="text-sm text-green-600 font-medium">+{analytics.revenueGrowthPercent}%</span>
                <span className="text-xs text-muted-foreground">vs last month</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-600" />
            </div>
          </div>
        </Card>

        {/* Active Organizations */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Organizations</p>
              <p className="text-3xl font-bold mt-1">{analytics.activeOrganizations}</p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-sm text-muted-foreground">
                  {analytics.newOrganizationsThisMonth} new this month
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </div>
          </div>
        </Card>

        {/* Active Projects */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Active Projects</p>
              <p className="text-3xl font-bold mt-1">{analytics.activeProjects}</p>
              <div className="flex items-center gap-1 mt-2">
                <span className="text-sm text-muted-foreground">
                  {analytics.newProjectsThisMonth} new this month
                </span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-purple-600" />
            </div>
          </div>
        </Card>

        {/* Total Storage */}
        <Card className="p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Total Storage</p>
              <p className="text-3xl font-bold mt-1">{(analytics.totalStorageGB / 1024).toFixed(1)}TB</p>
              <div className="flex items-center gap-1 mt-2">
                <TrendingUp className="w-4 h-4 text-blue-600" />
                <span className="text-sm text-blue-600 font-medium">+{(analytics.storageGrowthGB / 1024).toFixed(1)}TB</span>
                <span className="text-xs text-muted-foreground">this month</span>
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-orange-500/10 flex items-center justify-center">
              <Database className="w-5 h-5 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue & Cost Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Breakdown */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5" />
            Revenue Breakdown
          </h3>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Project Fees</span>
                <span className="text-sm font-bold">${analytics.projectRevenue.toLocaleString()}</span>
              </div>
              <Progress value={(analytics.projectRevenue / analytics.monthlyRecurringRevenue) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                {((analytics.projectRevenue / analytics.monthlyRecurringRevenue) * 100).toFixed(1)}% of total revenue
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Storage Fees</span>
                <span className="text-sm font-bold">${analytics.storageRevenue.toLocaleString()}</span>
              </div>
              <Progress value={(analytics.storageRevenue / analytics.monthlyRecurringRevenue) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground mt-1">
                {((analytics.storageRevenue / analytics.monthlyRecurringRevenue) * 100).toFixed(1)}% of total revenue
              </p>
            </div>

            <div className="pt-4 border-t border-border">
              <div className="flex items-center justify-between">
                <span className="font-semibold">Total MRR</span>
                <span className="text-xl font-bold text-green-600">
                  ${analytics.monthlyRecurringRevenue.toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </Card>

        {/* Cost & Profit Analysis */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Server className="w-5 h-5" />
            Cost & Profit Analysis
          </h3>

          <div className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Infrastructure Costs</span>
                <span className="text-sm font-bold text-red-600">${analytics.estimatedInfrastructureCost.toLocaleString()}</span>
              </div>
              <Progress value={(analytics.estimatedInfrastructureCost / analytics.monthlyRecurringRevenue) * 100} className="h-2" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Bandwidth Costs</span>
                <span className="text-sm font-bold text-red-600">${analytics.estimatedBandwidthCost.toLocaleString()}</span>
              </div>
              <Progress value={(analytics.estimatedBandwidthCost / analytics.monthlyRecurringRevenue) * 100} className="h-2" />
            </div>

            <div className="pt-4 border-t border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total Costs</span>
                <span className="font-medium text-red-600">${analytics.totalCost.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Net Profit</span>
                <span className="font-medium text-green-600">
                  ${(analytics.monthlyRecurringRevenue - analytics.totalCost).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="font-semibold">Profit Margin</span>
                <span className="text-xl font-bold text-green-600">{analytics.profitMargin}%</span>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Project States Overview */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5" />
          Projects by State
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center p-4 bg-muted/30 rounded-lg">
            <div className="w-12 h-12 rounded-full bg-gray-500/10 flex items-center justify-center mx-auto mb-2">
              <Package className="w-6 h-6 text-gray-600" />
            </div>
            <p className="text-2xl font-bold">{analytics.createdProjects}</p>
            <p className="text-xs text-muted-foreground">Created</p>
            <Badge variant="outline" className="mt-2 text-xs">$0/month</Badge>
          </div>

          <div className="text-center p-4 bg-green-500/5 rounded-lg border border-green-500/20">
            <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-2">
              <Zap className="w-6 h-6 text-green-600" />
            </div>
            <p className="text-2xl font-bold text-green-600">{analytics.activeProjects}</p>
            <p className="text-xs text-muted-foreground">Active</p>
            <Badge variant="outline" className="mt-2 text-xs bg-green-500/10 border-green-500/20">
              ${(analytics.activeProjects * 149).toLocaleString()}/mo
            </Badge>
          </div>

          <div className="text-center p-4 bg-yellow-500/5 rounded-lg border border-yellow-500/20">
            <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center mx-auto mb-2">
              <Package className="w-6 h-6 text-yellow-600" />
            </div>
            <p className="text-2xl font-bold text-yellow-600">{analytics.pausedProjects}</p>
            <p className="text-xs text-muted-foreground">Paused</p>
            <Badge variant="outline" className="mt-2 text-xs bg-yellow-500/10 border-yellow-500/20">
              ${(analytics.pausedProjects * 49).toLocaleString()}/mo
            </Badge>
          </div>

          <div className="text-center p-4 bg-gray-500/5 rounded-lg border border-gray-500/20">
            <div className="w-12 h-12 rounded-full bg-gray-500/10 flex items-center justify-center mx-auto mb-2">
              <Package className="w-6 h-6 text-gray-600" />
            </div>
            <p className="text-2xl font-bold text-gray-600">{analytics.archivedProjects}</p>
            <p className="text-xs text-muted-foreground">Archived</p>
            <Badge variant="outline" className="mt-2 text-xs bg-gray-500/10 border-gray-500/20">
              ${(analytics.archivedProjects * 29).toLocaleString()}/mo
            </Badge>
          </div>

          <div className="text-center p-4 bg-blue-500/5 rounded-lg border border-blue-500/20">
            <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-2">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-blue-600">{analytics.totalProjects}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
        </div>
      </Card>

      {/* Storage Distribution */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Database className="w-5 h-5" />
          Storage Distribution
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Internal Storage</span>
              <span className="text-sm font-bold">{(analytics.internalStorageGB / 1024).toFixed(2)} TB</span>
            </div>
            <Progress value={(analytics.internalStorageGB / analytics.totalStorageGB) * 100} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {((analytics.internalStorageGB / analytics.totalStorageGB) * 100).toFixed(1)}% of total
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">External Storage</span>
              <span className="text-sm font-bold">{(analytics.externalStorageGB / 1024).toFixed(2)} TB</span>
            </div>
            <Progress value={(analytics.externalStorageGB / analytics.totalStorageGB) * 100} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {((analytics.externalStorageGB / analytics.totalStorageGB) * 100).toFixed(1)}% of total
            </p>
          </div>

          <div className="p-4 bg-blue-500/5 rounded-lg border border-blue-500/20">
            <p className="text-sm text-muted-foreground">Storage Revenue</p>
            <p className="text-2xl font-bold text-blue-600">${analytics.storageRevenue.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground mt-1">
              ${(analytics.storageRevenue / (analytics.internalStorageGB / 1024)).toFixed(2)}/TB/month
            </p>
          </div>
        </div>
      </Card>

      {/* Organizations Table */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Organizations ({filteredOrganizations.length})
          </h3>
          <div className="relative w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search organizations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="border-b border-border">
              <tr className="text-left text-sm text-muted-foreground">
                <th className="pb-3 font-medium">Organization</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Projects</th>
                <th className="pb-3 font-medium text-right">Storage</th>
                <th className="pb-3 font-medium text-right">Monthly Fee</th>
                <th className="pb-3 font-medium">Next Payment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredOrganizations.map((org) => (
                <tr key={org.organizationId} className="hover:bg-muted/30">
                  <td className="py-3">
                    <div>
                      <p className="font-medium">{org.organizationName}</p>
                      <p className="text-xs text-muted-foreground">
                        {org.activeProjects} active · {org.pausedProjects} paused · {org.archivedProjects} archived
                      </p>
                    </div>
                  </td>
                  <td className="py-3">
                    <Badge variant="outline" className={`capitalize ${getStatusColor(org.subscriptionStatus)}`}>
                      {org.subscriptionStatus}
                    </Badge>
                  </td>
                  <td className="py-3 text-right font-medium">{org.totalProjects}</td>
                  <td className="py-3 text-right">
                    <div>
                      <p className="font-medium">{(org.totalStorageGB / 1024).toFixed(2)} TB</p>
                      <p className="text-xs text-muted-foreground">
                        {org.internalStorageGB > 0 ? `${((org.internalStorageGB / org.totalStorageGB) * 100).toFixed(0)}% internal` : 'External only'}
                      </p>
                    </div>
                  </td>
                  <td className="py-3 text-right">
                    <div>
                      <p className="font-bold text-green-600">${org.totalMonthlyFee.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground">
                        ${org.projectsFee} + ${org.storageFee}
                      </p>
                    </div>
                  </td>
                  <td className="py-3">
                    <p className="text-sm">
                      {org.nextPaymentDate ? new Date(org.nextPaymentDate).toLocaleDateString() : '—'}
                    </p>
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
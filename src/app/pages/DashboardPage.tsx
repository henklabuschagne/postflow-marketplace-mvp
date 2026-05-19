import { PageShell } from '../components/layouts/PageShell';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import {
  TrendingUp,
  DollarSign,
  Briefcase,
  History,
  ArrowDownRight,
  Clock,
  Wallet,
  PieChart,
  LayoutDashboard,
  Bell,
  CheckCircle2,
  ArrowRight,
  Settings,
  Target,
  Users,
  FileCheck2,
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from 'recharts';
import { useNavigate, Navigate } from 'react-router';
import { getDashboardMockDataForUser } from '../lib/userDashboardMockData';
import { RoleEmptyState } from '../components/common/RoleEmptyState';

function getTrendClass(tone: 'positive' | 'neutral' | 'warning') {
  if (tone === 'positive') return 'bg-green-50 text-green-600 border-none font-bold';
  if (tone === 'warning') return 'bg-amber-50 text-amber-600 border-none font-bold';
  return 'bg-indigo-50 text-indigo-600 border-none font-bold';
}

function getTransactionIcon(type: string) {
  if (type === 'Payout' || type === 'Invoice') return ArrowDownRight;
  if (type === 'Escrow' || type === 'Milestone') return Clock;
  return TrendingUp;
}

function getTransactionTone(type: string) {
  if (type === 'Payout' || type === 'Invoice') return 'bg-green-500/10 text-green-600';
  if (type === 'Escrow' || type === 'Milestone') return 'bg-amber-500/10 text-amber-600';
  return 'bg-purple-500/10 text-purple-600';
}

function getAlertIcon(tone: 'success' | 'warning' | 'info') {
  if (tone === 'success') return CheckCircle2;
  if (tone === 'warning') return Clock;
  return Bell;
}

function getAlertIconClass(tone: 'success' | 'warning' | 'info') {
  if (tone === 'success') return 'text-green-300';
  if (tone === 'warning') return 'text-amber-300';
  return 'text-blue-200';
}

function getFocusToneClass(tone: 'primary' | 'success' | 'warning' | 'neutral') {
  if (tone === 'success') return 'bg-green-50 text-green-700 border-green-100';
  if (tone === 'warning') return 'bg-amber-50 text-amber-700 border-amber-100';
  if (tone === 'primary') return 'bg-indigo-50 text-indigo-700 border-indigo-100';
  return 'bg-slate-50 text-slate-700 border-slate-100';
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'Admin';
  const isClient = user?.role === 'Client';
  const dashboard = getDashboardMockDataForUser(user);
  const roleFocusItems = dashboard.roleFocusItems ?? [];
  const focusIcons = [Target, Users, FileCheck2];
  const statIcons = [DollarSign, Briefcase, PieChart, History];
  const statIconClasses = [
    'bg-green-500/10 text-green-600',
    'bg-indigo-500/10 text-indigo-600',
    'bg-purple-500/10 text-purple-600',
    'bg-amber-500/10 text-amber-600',
  ];

  if (isClient) {
    return <Navigate to="/app/review" replace />;
  }

  return (
    <PageShell className="space-y-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <Badge variant="outline" className="bg-indigo-50/50 text-indigo-600 border-indigo-100 mb-2">
            {dashboard.badge}
          </Badge>
          <h1 className="text-4xl font-black tracking-tight">{dashboard.title}</h1>
          <p className="text-muted-foreground">{dashboard.subtitle}</p>
        </div>
        {isAdmin && (
          <div className="flex gap-3">
            <Button variant="outline" className="gap-2 h-11 px-5 border-border/60" onClick={() => navigate('/app/settings')}>
              <Settings className="w-4 h-4" />
              Manage Settings
            </Button>
          </div>
        )}
      </header>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {dashboard.stats.map((stat, index) => {
          const Icon = statIcons[index] ?? Wallet;
          const iconClass = statIconClasses[index] ?? 'bg-muted text-muted-foreground';
          return (
            <Card key={stat.id} className="p-6 space-y-4 rounded-3xl border-border/40 shadow-sm relative overflow-hidden group">
              <div className="absolute -right-4 -bottom-4 opacity-5 group-hover:scale-110 transition-transform duration-500">
                <Icon className="w-24 h-24" />
              </div>
              <div className="flex justify-between items-start">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <Badge variant="secondary" className={getTrendClass(stat.trendTone)}>
                  {stat.trend}
                </Badge>
              </div>
              <div>
                <p className="text-xs font-black uppercase text-muted-foreground tracking-widest">{stat.label}</p>
                <p className="text-3xl font-black">{stat.value}</p>
              </div>
            </Card>
          );
        })}
      </section>

      {roleFocusItems.length > 0 && (
        <Card className="p-6 rounded-3xl border-border/40 shadow-sm bg-gradient-to-br from-slate-50 to-white">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <Badge variant="outline" className="bg-white/70 border-border/60 mb-3">Role context</Badge>
              <h2 className="text-2xl font-black tracking-tight">{dashboard.roleFocusTitle ?? 'Your operating view'}</h2>
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{dashboard.roleFocusDescription}</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
              {roleFocusItems.map((item, index) => {
                const FocusIcon = focusIcons[index] ?? Target;
                return (
                  <div key={item.id} className={`p-4 rounded-2xl border ${getFocusToneClass(item.tone)}`}>
                    <div className="flex items-center gap-2 mb-3">
                      <FocusIcon className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
                    </div>
                    <p className="text-xl font-black text-foreground">{item.value}</p>
                    <p className="text-xs mt-1 leading-relaxed opacity-80">{item.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 p-8 rounded-3xl border-border/40 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-black tracking-tight">{dashboard.chartTitle}</h3>
              <p className="text-sm text-muted-foreground">{dashboard.chartSubtitle}</p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs font-bold">Last 6 Months</Button>
              <Button variant="ghost" size="sm" className="h-8 rounded-lg text-xs font-bold text-muted-foreground">Yearly</Button>
            </div>
          </div>
          <div className="h-[300px] w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dashboard.earningsData} id={`dashboard-earnings-chart-${user?.id ?? 'guest'}`}>
                <defs>
                  <linearGradient id="dashboardColorAmount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid key="grid" strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  key="xaxis"
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fontWeight: 600, fill: '#64748b' }}
                />
                <YAxis
                  key="yaxis"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fontWeight: 600, fill: '#64748b' }}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  key="tooltip"
                  contentStyle={{ borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  cursor={{ stroke: '#4f46e5', strokeWidth: 2 }}
                />
                <Area
                  key="area"
                  type="monotone"
                  dataKey="amount"
                  stroke="#4f46e5"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#dashboardColorAmount)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-8 rounded-3xl border-border/40 shadow-sm space-y-6">
          <h3 className="text-xl font-black tracking-tight">{dashboard.activePanelTitle}</h3>
          <div className="space-y-4">
            {dashboard.activeDeals.length === 0 ? (
              <RoleEmptyState
                icon={Briefcase}
                title={dashboard.emptyActiveTitle ?? 'No active work yet'}
                description={dashboard.emptyActiveDescription ?? 'Active productions, assignments, and project commitments will appear here once there is scoped work for this role.'}
                className="p-8 bg-background"
              />
            ) : dashboard.activeDeals.map(deal => (
              <div key={deal.id} className="p-4 rounded-2xl border border-border/40 hover:border-indigo-500/30 transition-all space-y-4 group cursor-pointer">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h4 className="font-black text-sm group-hover:text-indigo-600 transition-colors">{deal.title}</h4>
                    <p className="text-xs text-muted-foreground">{deal.role}</p>
                  </div>
                  <Badge className="bg-indigo-50 text-indigo-600 border-none text-[10px]">{deal.budget}</Badge>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                    <span>Progress</span>
                    <span>{deal.progress}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-indigo-500 transition-all duration-1000"
                      style={{ width: `${deal.progress}%` }}
                    />
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground">Next: <span className="text-foreground font-bold">{deal.nextMilestone}</span></p>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className="w-full rounded-xl border-dashed h-12 gap-2 text-muted-foreground hover:text-indigo-600 hover:border-indigo-500/30"
            onClick={() => navigate(dashboard.primaryActionRoute ?? '/app/projects')}
          >
            <LayoutDashboard className="w-4 h-4" />
            {dashboard.primaryActionLabel}
          </Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="p-8 rounded-3xl border-border/40 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-black tracking-tight">{dashboard.transactionPanelTitle}</h3>
            <Button variant="link" className="font-bold text-sm text-indigo-600">Download Report</Button>
          </div>
          <div className="space-y-1">
            {dashboard.recentTransactions.length === 0 ? (
              <RoleEmptyState
                icon={Wallet}
                title={dashboard.emptyTransactionsTitle ?? 'No financial activity yet'}
                description={dashboard.emptyTransactionsDescription ?? 'Payouts, escrow releases, milestone approvals, and participation earnings will appear here once activity starts.'}
                className="p-8 bg-muted/20"
              />
            ) : dashboard.recentTransactions.map(tx => {
              const TxIcon = getTransactionIcon(tx.type);
              return (
                <div key={tx.id} className="flex items-center justify-between p-4 rounded-2xl hover:bg-muted/30 transition-colors gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${getTransactionTone(tx.type)}`}>
                      <TxIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{tx.project}</p>
                      <p className="text-xs text-muted-foreground">{tx.type} • {tx.date}</p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="font-black text-sm">{tx.amount > 0 ? `$${tx.amount.toLocaleString()}` : 'Update'}</p>
                    <p className={`text-[10px] font-black uppercase tracking-widest ${tx.status === 'Completed' ? 'text-green-600' : 'text-amber-600'}`}>
                      {tx.status}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-8 rounded-3xl border-border/40 shadow-sm space-y-6 bg-gradient-to-br from-indigo-600 to-purple-700 text-white border-none relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl" />
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <h3 className="text-xl font-black tracking-tight">{dashboard.alertPanelTitle}</h3>
          </div>
          <div className="space-y-4 relative z-10">
            {dashboard.alerts.length === 0 ? (
              <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20">
                <p className="text-sm font-bold">No active alerts</p>
                <p className="text-xs text-white/70 mt-1">Important role-specific updates will appear here.</p>
              </div>
            ) : dashboard.alerts.map(alert => {
              const AlertIcon = getAlertIcon(alert.tone);
              return (
                <div key={alert.id} className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertIcon className={`w-4 h-4 ${getAlertIconClass(alert.tone)}`} />
                    <p className="text-sm font-bold">{alert.title}</p>
                  </div>
                  <p className="text-xs text-white/70">{alert.description}</p>
                  <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest pt-2">{alert.age}</p>
                </div>
              );
            })}
          </div>
          <Button className="w-full bg-white text-indigo-700 hover:bg-slate-100 font-bold h-12 rounded-xl mt-4" onClick={() => navigate('/app/activity')}>
            Review All Activity
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </Card>
      </div>
    </PageShell>
  );
}

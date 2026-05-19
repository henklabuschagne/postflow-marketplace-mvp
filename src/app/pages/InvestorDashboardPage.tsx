import { PageShell } from '../components/layouts/PageShell';
import { useState } from 'react';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  TrendingUp, 
  DollarSign, 
  BarChart3, 
  PieChart as PieChartIcon, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  Calendar,
  Layers,
  Zap,
  Download,
  Filter,
  Search,
  Building2,
  ChevronRight,
  Globe2,
  Sparkles,
  RefreshCcw,
  Plus,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as RechartsTooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend as RechartsLegend
} from 'recharts';
import {
  CommercialRiskNotesCard,
  CommercialWaterfallExplainer,
  InvestorAssumptionsCard,
  InvestorOverviewExplainer,
  InvestorTalentBridgeCard,
} from '../components/commercial/CommercialClarityCards';
import {
  formatCommercialHistoryDate,
  getDistributionRuns,
  getInvestorCommitments,
  getPortfolioReports,
  recordDistributionRun,
  recordPortfolioReport,
  saveInvestorCommitment,
} from '../lib/commercialActionHistoryService';

const ROI_DATA = [
  { month: 'Jan', revenue: 45000, projected: 40000 },
  { month: 'Feb', revenue: 52000, projected: 48000 },
  { month: 'Mar', revenue: 61000, projected: 55000 },
  { month: 'Apr', revenue: 75000, projected: 65000 },
  { month: 'May', revenue: 82000, projected: 78000 },
  { month: 'Jun', revenue: 95000, projected: 90000 },
];

const RECOUPMENT_DATA = [
  { name: 'Funding Recouped', value: 65, color: '#4f46e5' },
  { name: 'Remaining Principal', value: 35, color: '#e2e8f0' },
];

const PROJECTS_PORTFOLIO = [
  { 
    id: 'p1', 
    title: 'Neon Shadows', 
    fundingCommitment: '$250,000', 
    recoupmentPosition: '15%', 
    status: 'Post-Production', 
    roi: '+12.5%', 
    trend: 'up',
    recoupmentStage: 'Tier 1 (Principal)'
  },
  { 
    id: 'p2', 
    title: 'Silent Valley', 
    fundingCommitment: '$120,000', 
    recoupmentPosition: '25%', 
    status: 'Released', 
    roi: '+42.8%', 
    trend: 'up',
    recoupmentStage: 'Tier 3 (Profit Participation)'
  },
  { 
    id: 'p3', 
    title: 'Midnight Heist', 
    fundingCommitment: '$500,000', 
    recoupmentPosition: '10%', 
    status: 'Development', 
    roi: '--', 
    trend: 'neutral',
    recoupmentStage: 'Pre-Recoupment'
  },
];

const ROI_PROJECTION_DATA = [
  { month: 'Jul', conservative: 72000, base: 88000, upside: 105000 },
  { month: 'Aug', conservative: 76000, base: 96000, upside: 121000 },
  { month: 'Sep', conservative: 81000, base: 108000, upside: 138000 },
  { month: 'Oct', conservative: 85000, base: 116000, upside: 156000 },
  { month: 'Nov', conservative: 91000, base: 128000, upside: 172000 },
  { month: 'Dec', conservative: 98000, base: 142000, upside: 190000 },
];

const ROI_SCENARIOS = [
  { id: 'conservative', label: 'Conservative Case', value: '18.4%', description: 'Streaming-only sales with delayed international licensing.', tone: 'warning' },
  { id: 'base', label: 'Base Case', value: '31.7%', description: 'Current sales velocity plus two confirmed territory windows.', tone: 'positive' },
  { id: 'upside', label: 'Upside Case', value: '48.9%', description: 'Accelerated VOD, airline, and secondary-platform licensing.', tone: 'positive' },
];

const RECOUPMENT_WATERFALL = [
  { id: 'principal', tier: 'Tier 1', label: 'Principal Return', amount: '$565,500', status: '65% recovered' },
  { id: 'premium', tier: 'Tier 2', label: 'Preferred Return', amount: '$96,400', status: 'Forecast Q3 2026' },
  { id: 'profit', tier: 'Tier 3', label: 'Profit Participation', amount: '$212,900', status: 'Forecast Q4 2026' },
];

export function InvestorDashboardPage() {
  const [selectedProject, setSelectedProject] = useState(PROJECTS_PORTFOLIO[0]);
  const [showPortfolioReport, setShowPortfolioReport] = useState(false);
  const [showNewInvestment, setShowNewInvestment] = useState(false);
  const [showAuditTrail, setShowAuditTrail] = useState<string | null>(null);
  const [investmentHistory, setInvestmentHistory] = useState(() => getInvestorCommitments());
  const [portfolioReports, setPortfolioReports] = useState(() => getPortfolioReports());
  const [distributionRuns, setDistributionRuns] = useState(() => getDistributionRuns());

  const saveMockInvestment = () => {
    const commitment = saveInvestorCommitment({
      projectTitle: selectedProject.title,
      amount: '$100,000',
      recoupmentPosition: 'Tier 1 principal return',
      status: 'draft',
    });
    setInvestmentHistory((current) => [commitment, ...current]);
    setShowNewInvestment(false);
    toast.success('Mock investment draft saved and added to history.');
  };

  const recordMockReport = () => {
    const report = recordPortfolioReport({
      title: 'Portfolio report',
      coverage: '12 productions',
      scenario: 'Base case',
    });
    setPortfolioReports((current) => [report, ...current]);
    toast.success('Mock portfolio report generated and added to history.');
  };

  const queueDistributionRun = () => {
    const run = recordDistributionRun({
      projectTitle: selectedProject.title,
      amount: '$124,500.42',
      status: 'queued',
    });
    setDistributionRuns((current) => [run, ...current]);
    toast.success('Mock distribution run queued and added to history.');
  };

  return (
    <PageShell>
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Production Funding & Recoupment Hub</h1>
          <p className="text-muted-foreground mt-1 text-sm font-medium">Track funding commitments, recoupment position, ROI scenarios, and how talent participation fits into the same revenue waterfall.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="gap-2 h-10 shadow-sm border-indigo-500/20" onClick={() => setShowPortfolioReport(true)}>
            <Download className="w-4 h-4 text-indigo-600" />
            Portfolio Report
          </Button>
          <Button className="gap-2 h-10 shadow-lg shadow-primary/20 bg-indigo-600 hover:bg-indigo-700" onClick={() => setShowNewInvestment(true)}>
            <Plus className="w-4 h-4" />
            New Investment
          </Button>
        </div>
      </div>

      <InvestorOverviewExplainer />

      <Tabs defaultValue="overview" className="space-y-8">
        <TabsList className="bg-muted/50 p-1 border">
          <TabsTrigger value="overview" className="gap-2">
            <Layers className="w-4 h-4" />
            Portfolio Overview
          </TabsTrigger>
          <TabsTrigger value="royalties" className="gap-2">
            <Zap className="w-4 h-4" />
            Smart Royalties
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            ROI Projections
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-8 focus-visible:outline-none">
          <InvestorTalentBridgeCard />

          {/* Portfolio Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { id: 'deployed', label: 'Total Funding Deployed', value: '$870,000', icon: DollarSign, trend: '+5.2%', trendUp: true },
              { id: 'value', label: 'Current Portfolio Value', value: '$1,120,500', icon: TrendingUp, trend: '+28.7%', trendUp: true },
              { id: 'recouped', label: 'Total Recouped', value: '$420,000', icon: ShieldCheck, trend: '48% of Principal', trendUp: true },
              { id: 'active', label: 'Active Productions', value: '12', icon: Layers, trend: '3 Released', trendUp: true },
            ].map((stat) => (
              <Card key={stat.id} className="p-5 border-none shadow-sm bg-card hover:shadow-md transition-shadow group">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <Badge variant="secondary" className={`text-[10px] font-bold ${stat.trendUp ? 'text-green-600' : 'text-red-600'}`}>
                    {stat.trend}
                  </Badge>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-muted-foreground uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-black">{stat.value}</p>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue Performance */}
            <Card className="lg:col-span-2 p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary" />
                  <h3 className="font-bold text-lg">Portfolio Revenue Growth</h3>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline" className="h-6">Actual</Badge>
                  <Badge variant="secondary" className="h-6 opacity-50">Projected</Badge>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={ROI_DATA} id="investor-roi-chart">
                    <defs>
                      <linearGradient id="investorColorRev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid key="grid" strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      key="xaxis"
                      dataKey="month" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} 
                    />
                    <YAxis 
                      key="yaxis"
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                      tickFormatter={(val) => `$${val/1000}k`}
                    />
                    <RechartsTooltip 
                      key="tooltip"
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))' }}
                    />
                    <Area 
                      key="area-rev"
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#4f46e5" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#investorColorRev)" 
                    />
                    <Area 
                      key="area-proj"
                      type="monotone" 
                      dataKey="projected" 
                      stroke="#4f46e5" 
                      strokeWidth={2}
                      strokeDasharray="5 5"
                      fill="transparent" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Principal Recoupment Status */}
            <Card className="p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-green-600" />
                  <h3 className="font-bold text-lg">Principal Recovery</h3>
                </div>
                <Badge className="bg-green-100 text-green-700 border-none font-bold">ON TRACK</Badge>
              </div>
              <div className="h-[250px] w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart id="investor-recoupment-pie">
                    <Pie
                      data={RECOUPMENT_DATA}
                      cx="50%"
                      cy="50%"
                      innerRadius={70}
                      outerRadius={90}
                      paddingAngle={8}
                      dataKey="value"
                      nameKey="name"
                    >
                      {RECOUPMENT_DATA.map((entry) => (
                        <Cell key={`cell-${entry.name.replace(/\s+/g, '-')}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip key="tooltip" />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-black text-primary">65%</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">Recovered</span>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary" />
                    Recouped Funding
                  </span>
                  <span className="font-bold">$565,500</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-slate-200" />
                    Remaining Principal
                  </span>
                  <span className="font-bold">$304,500</span>
                </div>
              </div>
            </Card>
          </div>

          {/* Portfolio Projects Table */}
          <Card className="overflow-hidden border-none shadow-sm">
            <div className="p-6 border-b bg-muted/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-lg">Project Distribution & ROI</h3>
              </div>
              <div className="flex gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Filter by title..." className="pl-9 h-9 w-[200px]" />
                </div>
                <Button variant="outline" size="icon" className="h-9 w-9">
                  <Filter className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b">
                  <tr className="text-left">
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Production Title</th>
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Funding Terms</th>
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Status</th>
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Current ROI</th>
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Recoupment Tier</th>
                    <th className="p-4 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {PROJECTS_PORTFOLIO.map((proj) => (
                    <tr key={proj.id} className="hover:bg-muted/30 transition-colors group">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                            <Globe2 className="w-5 h-5 text-indigo-600" />
                          </div>
                          <span className="font-bold">{proj.title}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="font-mono font-bold text-indigo-600">{proj.fundingCommitment}</p>
                          <p className="text-[10px] text-muted-foreground">Position: {proj.recoupmentPosition}</p>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="secondary" className="bg-slate-100 text-slate-700 border-none font-bold text-[10px]">
                          {proj.status.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 font-bold">
                          {proj.roi !== '--' && (
                            proj.trend === 'up' ? <ArrowUpRight className="w-4 h-4 text-green-600" /> : <ArrowDownRight className="w-4 h-4 text-red-600" />
                          )}
                          <span className={proj.roi === '--' ? 'text-muted-foreground' : 'text-green-600'}>
                            {proj.roi}
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Zap className="w-3.5 h-3.5 text-amber-500" />
                          <span className="text-xs text-muted-foreground">{proj.recoupmentStage}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Button variant="ghost" size="sm" className="h-8 gap-1.5 hover:bg-indigo-50 hover:text-indigo-600 transition-colors" onClick={() => setShowAuditTrail(proj.title)}>
                          View Audit
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4 border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold">Generated Portfolio Reports</h3>
                  <p className="text-xs text-muted-foreground">Reports generated in mock mode are persisted locally for MVP review.</p>
                </div>
                <Badge variant="outline">{portfolioReports.length} reports</Badge>
              </div>
              {portfolioReports.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-background/70 p-4 text-sm text-muted-foreground">No generated reports yet. Use Portfolio Report to create one.</div>
              ) : (
                <div className="space-y-2">
                  {portfolioReports.slice(0, 5).map((report) => (
                    <div key={report.id} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                      <div>
                        <p className="text-sm font-semibold">{report.title}</p>
                        <p className="text-xs text-muted-foreground">{report.coverage} · {report.scenario}</p>
                      </div>
                      <span className="text-[10px] text-muted-foreground">{formatCommercialHistoryDate(report.createdAt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="p-6 space-y-4 border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold">Investment Draft History</h3>
                  <p className="text-xs text-muted-foreground">New Investment creates visible browser-local funding drafts.</p>
                </div>
                <Badge variant="outline">{investmentHistory.length} drafts</Badge>
              </div>
              {investmentHistory.length === 0 ? (
                <div className="rounded-lg border border-dashed bg-background/70 p-4 text-sm text-muted-foreground">No mock investment drafts yet. Create one from New Investment.</div>
              ) : (
                <div className="space-y-2">
                  {investmentHistory.slice(0, 5).map((investment) => (
                    <div key={investment.id} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                      <div>
                        <p className="text-sm font-semibold">{investment.projectTitle}</p>
                        <p className="text-xs text-muted-foreground">{investment.amount} · {investment.recoupmentPosition}</p>
                      </div>
                      <div className="text-right">
                        <Badge variant="secondary" className="capitalize">{investment.status}</Badge>
                        <p className="mt-1 text-[10px] text-muted-foreground">{formatCommercialHistoryDate(investment.createdAt)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="royalties" className="space-y-6 focus-visible:outline-none">
          <CommercialWaterfallExplainer />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="p-6 space-y-4 border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-indigo-900">Total Royalty Pool</h3>
                <Sparkles className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="space-y-1">
                <p className="text-3xl font-black text-indigo-950">$124,500.42</p>
                <p className="text-xs text-indigo-800 font-medium flex items-center gap-1">
                  <RefreshCcw className="w-3 h-3 animate-spin-slow" />
                  Updating in real-time
                </p>
              </div>
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold" onClick={queueDistributionRun}>Distribute Now</Button>
            </Card>

            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { id: 'licensing', source: 'Global Licensing', amount: '$85,200', count: '12 deals', icon: Globe2 },
                { id: 'vod', source: 'VOD / Streaming', amount: '$31,450', count: '45.2k streams', icon: Zap },
                { id: 'merch', source: 'Merchandise', amount: '$4,850', count: '124 units', icon: Layers },
                { id: 'theatrical', source: 'Theatrical Residuals', amount: '$2,995', count: '3 territories', icon: Building2 },
              ].map((src) => (
                <Card key={src.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-muted">
                      <src.icon className="w-4 h-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-xs font-bold">{src.source}</p>
                      <p className="text-[10px] text-muted-foreground">{src.count}</p>
                    </div>
                  </div>
                  <p className="font-mono font-bold text-sm">{src.amount}</p>
                </Card>
              ))}
            </div>
          </div>

          <Card className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">Recent Royalty Distributions</h3>
              <Button variant="outline" size="sm" className="h-8 gap-1.5">
                <Download className="w-3.5 h-3.5" />
                Ledger Export
              </Button>
            </div>
            <div className="space-y-4">
              {[
                { id: 'tx-1', date: '2026-04-19', amount: '$42,500', hash: '0x8f2...e41', participants: 124, status: 'Completed' },
                { id: 'tx-2', date: '2026-04-12', amount: '$38,200', hash: '0x3c1...f92', participants: 124, status: 'Completed' },
                { id: 'tx-3', date: '2026-04-05', amount: '$41,900', hash: '0xa49...d12', participants: 118, status: 'Completed' },
              ].map((tx) => (
                <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border bg-card hover:border-primary/50 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-green-50 flex items-center justify-center">
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-sm">Batch Payout #{tx.id}</p>
                        <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none text-[8px] font-black">{tx.status}</Badge>
                      </div>
                      <p className="text-[10px] text-muted-foreground">{tx.date} • {tx.participants} recipients</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold">{tx.amount}</p>
                    <p className="text-[10px] font-mono text-muted-foreground">{tx.hash}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4 border-indigo-500/20 bg-indigo-500/5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold">Queued Distribution Runs</h3>
                <p className="text-xs text-muted-foreground">Distribute Now creates a visible mock distribution record before any real payment engine exists.</p>
              </div>
              <Badge variant="outline">{distributionRuns.length} queued</Badge>
            </div>
            {distributionRuns.length === 0 ? (
              <div className="rounded-lg border border-dashed bg-background/70 p-4 text-sm text-muted-foreground">No queued distribution runs yet. Use Distribute Now to create a mock run.</div>
            ) : (
              <div className="space-y-2">
                {distributionRuns.slice(0, 6).map((run) => (
                  <div key={run.id} className="flex items-center justify-between gap-3 rounded-lg border bg-background p-3">
                    <div>
                      <p className="text-sm font-semibold">{run.projectTitle}</p>
                      <p className="text-xs text-muted-foreground">{run.amount} · {formatCommercialHistoryDate(run.createdAt)}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">{run.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6 focus-visible:outline-none">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROI_SCENARIOS.map((scenario) => (
              <Card key={scenario.id} className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="font-bold">{scenario.label}</Badge>
                  <TrendingUp className={`w-5 h-5 ${scenario.tone === 'positive' ? 'text-green-600' : 'text-amber-600'}`} />
                </div>
                <p className="text-3xl font-black">{scenario.value}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{scenario.description}</p>
              </Card>
            ))}
          </div>

          <InvestorAssumptionsCard />

          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="font-bold text-lg">Six-Month ROI Projection</h3>
                <p className="text-sm text-muted-foreground">Projected investor return range based on current recoupment velocity, licensing windows, and delivery stage.</p>
              </div>
              <Badge className="bg-indigo-100 text-indigo-700 border-none font-bold w-fit">Mock forecast model</Badge>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ROI_PROJECTION_DATA} id="investor-roi-projection-chart">
                  <CartesianGrid key="grid" strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis key="xaxis" dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                  <YAxis key="yaxis" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(val) => `$${val/1000}k`} />
                  <RechartsTooltip key="tooltip" contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))' }} />
                  <Area key="conservative" type="monotone" dataKey="conservative" stroke="#f59e0b" strokeWidth={2} fill="#f59e0b" fillOpacity={0.08} name="Conservative" />
                  <Area key="base" type="monotone" dataKey="base" stroke="#4f46e5" strokeWidth={3} fill="#4f46e5" fillOpacity={0.12} name="Base" />
                  <Area key="upside" type="monotone" dataKey="upside" stroke="#16a34a" strokeWidth={2} fill="#16a34a" fillOpacity={0.08} name="Upside" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6 space-y-4">
              <h3 className="font-bold text-lg">Recoupment Waterfall Forecast</h3>
              <div className="space-y-3">
                {RECOUPMENT_WATERFALL.map((tier) => (
                  <div key={tier.id} className="flex items-center justify-between gap-4 p-4 rounded-xl border bg-card">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-black text-xs">{tier.tier}</div>
                      <div>
                        <p className="font-bold text-sm">{tier.label}</p>
                        <p className="text-xs text-muted-foreground">{tier.status}</p>
                      </div>
                    </div>
                    <p className="font-mono font-black text-sm">{tier.amount}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6 space-y-4 border-indigo-500/20 bg-indigo-500/5">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-lg">Forecast Assumptions</h3>
              </div>
              <div className="space-y-3 text-sm">
                <div className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" /><span>Base case assumes two signed licensing windows and current VOD conversion.</span></div>
                <div className="flex items-start gap-2"><CheckCircle2 className="w-4 h-4 text-green-600 mt-0.5" /><span>Upside case includes airline and secondary platform packages.</span></div>
                <div className="flex items-start gap-2"><AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5" /><span>Conservative case delays international receipts by one quarter.</span></div>
              </div>
            </Card>
          </div>

          <CommercialRiskNotesCard />
        </TabsContent>
      </Tabs>

      <Dialog open={showPortfolioReport} onOpenChange={setShowPortfolioReport}>
        <DialogContent className="sm:max-w-[680px]">
          <DialogHeader>
            <DialogTitle>Portfolio Report</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Generate a mock investor report with funding commitments, recoupment status, ROI scenarios, and participation-pool impact.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              <Card className="p-4">
                <p className="text-xs font-bold uppercase text-muted-foreground">Coverage</p>
                <p className="text-lg font-black">12 productions</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-bold uppercase text-muted-foreground">Recouped</p>
                <p className="text-lg font-black">$420k</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-bold uppercase text-muted-foreground">Scenario</p>
                <p className="text-lg font-black">Base case</p>
              </Card>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowPortfolioReport(false)}>Close</Button>
              <Button onClick={recordMockReport}>Generate Mock Report</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showNewInvestment} onOpenChange={setShowNewInvestment}>
        <DialogContent className="sm:max-w-[680px]">
          <DialogHeader>
            <DialogTitle>New Investment Commitment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Create a mock funding commitment for the selected production. This is stored locally for MVP demonstration only.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="Production title" defaultValue={selectedProject.title} />
              <Input placeholder="Commitment amount" defaultValue="$100,000" />
              <Input placeholder="Recoupment position" defaultValue="Tier 1 principal return" />
              <Input placeholder="Preferred return" defaultValue="Negotiated in Deal Room" />
            </div>
            <textarea className="min-h-[90px] w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-1 focus:ring-primary" defaultValue="Funding terms remain subject to Deal Room review, risk notes, participation-pool impact, and signed commercial approvals." />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNewInvestment(false)}>Cancel</Button>
              <Button onClick={saveMockInvestment}>Save Mock Commitment</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!showAuditTrail} onOpenChange={(open) => !open && setShowAuditTrail(null)}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Funding Audit Trail</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Mock audit events for {showAuditTrail}. This gives the MVP a visible action path without connecting a real ledger yet.</p>
            {[
              'Funding terms reviewed',
              'Risk note acknowledged',
              'Recoupment scenario updated',
              'Participation impact reviewed'
            ].map((item, index) => (
              <div key={item} className="flex items-start gap-3 rounded-lg border p-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600" />
                <div>
                  <p className="text-sm font-semibold">{item}</p>
                  <p className="text-xs text-muted-foreground">Mock event #{index + 1} · retained for MVP audit preview</p>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}

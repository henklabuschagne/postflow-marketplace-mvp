import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { TrendingUp, TrendingDown, DollarSign, Users, Activity, Target } from 'lucide-react';

const mrrData = [
  { month: 'Aug', mrr: 48000, arr: 576000, newMRR: 8200, churnMRR: 1400 },
  { month: 'Sep', mrr: 54000, arr: 648000, newMRR: 9100, churnMRR: 2100 },
  { month: 'Oct', mrr: 61000, arr: 732000, newMRR: 10500, churnMRR: 1800 },
  { month: 'Nov', mrr: 67500, arr: 810000, newMRR: 9200, churnMRR: 2700 },
  { month: 'Dec', mrr: 74000, arr: 888000, newMRR: 11000, churnMRR: 1500 },
  { month: 'Jan', mrr: 82000, arr: 984000, newMRR: 12500, churnMRR: 3400 },
  { month: 'Feb', mrr: 89500, arr: 1074000, newMRR: 13200, churnMRR: 2100 },
  { month: 'Mar', mrr: 98000, arr: 1176000, newMRR: 14800, churnMRR: 1900 },
  { month: 'Apr', mrr: 107500, arr: 1290000, newMRR: 15700, churnMRR: 2800 },
  { month: 'May', mrr: 118000, arr: 1416000, newMRR: 16900, churnMRR: 2100 },
];

const projectedData = [
  { month: 'Jun', mrr: 129000, arr: 1548000, projected: true },
  { month: 'Jul', mrr: 141000, arr: 1692000, projected: true },
  { month: 'Aug', mrr: 154000, arr: 1848000, projected: true },
  { month: 'Sep', mrr: 168000, arr: 2016000, projected: true },
  { month: 'Oct', mrr: 183000, arr: 2196000, projected: true },
  { month: 'Nov', mrr: 200000, arr: 2400000, projected: true },
  { month: 'Dec', mrr: 218000, arr: 2616000, projected: true },
];

const combinedData = [
  ...mrrData.map(d => ({ ...d, projected: false })),
  ...projectedData,
];

const userGrowthData = [
  { month: 'Aug', orgs: 34, seats: 412, activeSeats: 390 },
  { month: 'Sep', orgs: 41, seats: 504, activeSeats: 476 },
  { month: 'Oct', orgs: 49, seats: 598, activeSeats: 560 },
  { month: 'Nov', orgs: 55, seats: 672, activeSeats: 619 },
  { month: 'Dec', orgs: 63, seats: 771, activeSeats: 714 },
  { month: 'Jan', orgs: 72, seats: 891, activeSeats: 822 },
  { month: 'Feb', orgs: 80, seats: 986, activeSeats: 905 },
  { month: 'Mar', orgs: 91, seats: 1124, activeSeats: 1031 },
  { month: 'Apr', orgs: 103, seats: 1278, activeSeats: 1176 },
  { month: 'May', orgs: 117, seats: 1453, activeSeats: 1344 },
];

const tierData = [
  { tier: 'Starter', orgs: 48, mrr: 14400, avgSeat: 7 },
  { tier: 'Pro', orgs: 42, mrr: 63000, avgSeat: 15 },
  { tier: 'Studio', orgs: 21, mrr: 31500, avgSeat: 31 },
  { tier: 'Enterprise', orgs: 6, mrr: 9100, avgSeat: 88 },
];

const roiScenarios = [
  { label: 'Conservative (15% MoM)', y1: 1416000, y2: 5820000, y3: 12400000, color: 'text-muted-foreground' },
  { label: 'Base (22% MoM)', y1: 1790000, y2: 8640000, y3: 21200000, color: 'text-indigo-500' },
  { label: 'Aggressive (31% MoM)', y1: 2310000, y2: 13800000, y3: 38700000, color: 'text-emerald-500' },
];

const fmt = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;

interface KPICardProps {
  label: string;
  value: string;
  delta: string;
  positive: boolean;
  icon: React.ReactNode;
  sub?: string;
}

function KPICard({ label, value, delta, positive, icon, sub }: KPICardProps) {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-widest text-muted-foreground">{label}</span>
        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-500">
          {icon}
        </div>
      </div>
      <div>
        <p className="text-2xl font-black">{value}</p>
        {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
      </div>
      <div className={`flex items-center gap-1 text-xs font-semibold ${positive ? 'text-emerald-500' : 'text-red-500'}`}>
        {positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        {delta} vs last month
      </div>
    </Card>
  );
}

export function ROIProjectionsPage() {
  return (
    <div className="space-y-8 w-full">
      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KPICard label="MRR" value="$118K" delta="+9.8%" positive icon={<DollarSign className="w-4 h-4" />} sub="May 2026" />
        <KPICard label="ARR" value="$1.42M" delta="+9.8%" positive icon={<TrendingUp className="w-4 h-4" />} sub="Annualised" />
        <KPICard label="Orgs" value="117" delta="+13.6%" positive icon={<Users className="w-4 h-4" />} sub="Active accounts" />
        <KPICard label="Active Seats" value="1,344" delta="+14.3%" positive icon={<Activity className="w-4 h-4" />} sub="of 1,453 total" />
        <KPICard label="Avg LTV" value="$8,400" delta="+6.1%" positive icon={<Target className="w-4 h-4" />} sub="Per org" />
        <KPICard label="Churn Rate" value="1.78%" delta="-0.3pp" positive icon={<TrendingDown className="w-4 h-4" />} sub="Monthly" />
      </div>

      {/* MRR + Projection */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="font-black text-lg">MRR Growth & 7-Month Projection</h3>
            <p className="text-sm text-muted-foreground">Historical actuals + base-case forecast at 22% MoM</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded bg-indigo-500 inline-block" /> Actual</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-1 rounded bg-indigo-300 inline-block border border-dashed border-indigo-400" /> Projected</span>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={combinedData} margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tickFormatter={v => fmt(v)} tick={{ fontSize: 11 }} width={64} />
            <Tooltip formatter={(v: number) => fmt(v)} />
            <Area
              type="monotone"
              dataKey="mrr"
              stroke="#6366f1"
              strokeWidth={2}
              fill="url(#mrrGrad)"
              strokeDasharray={(d: any) => (d?.projected ? '5 4' : undefined)}
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* New MRR vs Churn + User Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <div>
            <h3 className="font-black">New MRR vs Churned MRR</h3>
            <p className="text-sm text-muted-foreground">Net expansion per month</p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={mrrData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={v => fmt(v)} tick={{ fontSize: 11 }} width={60} />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="newMRR" name="New MRR" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="churnMRR" name="Churn MRR" fill="#f43f5e" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-6 space-y-4">
          <div>
            <h3 className="font-black">Seat Growth</h3>
            <p className="text-sm text-muted-foreground">Total vs active seats over time</p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={userGrowthData} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} width={44} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="seats" name="Total Seats" stroke="#6366f1" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="activeSeats" name="Active Seats" stroke="#a5b4fc" strokeWidth={2} dot={false} strokeDasharray="4 3" />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Tier breakdown + ROI Scenarios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-6 space-y-4">
          <div>
            <h3 className="font-black">Revenue by Tier</h3>
            <p className="text-sm text-muted-foreground">MRR contribution per plan</p>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={tierData} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tickFormatter={v => fmt(v)} tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="tier" tick={{ fontSize: 11 }} width={72} />
              <Tooltip formatter={(v: number) => fmt(v)} />
              <Bar dataKey="mrr" name="MRR" fill="#6366f1" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-4 gap-2 pt-1">
            {tierData.map(t => (
              <div key={t.tier} className="text-center">
                <p className="text-xs text-muted-foreground">{t.tier}</p>
                <p className="font-black text-sm">{t.orgs}</p>
                <p className="text-xs text-muted-foreground">orgs</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div>
            <h3 className="font-black">ARR Scenarios</h3>
            <p className="text-sm text-muted-foreground">3-year projection under growth assumptions</p>
          </div>
          <div className="space-y-3 pt-2">
            {roiScenarios.map(s => (
              <div key={s.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className={`font-semibold ${s.color}`}>{s.label}</span>
                  <Badge variant="outline" className="text-xs">{fmt(s.y3)} by Y3</Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs text-muted-foreground">
                  <div className="bg-muted rounded p-2 text-center">
                    <p className="font-black text-foreground">{fmt(s.y1)}</p>
                    <p>Year 1</p>
                  </div>
                  <div className="bg-muted rounded p-2 text-center">
                    <p className="font-black text-foreground">{fmt(s.y2)}</p>
                    <p>Year 2</p>
                  </div>
                  <div className="bg-muted rounded p-2 text-center">
                    <p className="font-black text-foreground">{fmt(s.y3)}</p>
                    <p>Year 3</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* CAC / LTV table */}
      <Card className="p-6 space-y-4">
        <h3 className="font-black">Unit Economics by Tier</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-muted-foreground text-xs uppercase tracking-wider">
                <th className="text-left py-2 pr-4 font-black">Tier</th>
                <th className="text-right py-2 px-4 font-black">CAC</th>
                <th className="text-right py-2 px-4 font-black">Avg MRR/Org</th>
                <th className="text-right py-2 px-4 font-black">Gross Margin</th>
                <th className="text-right py-2 px-4 font-black">LTV</th>
                <th className="text-right py-2 pl-4 font-black">LTV:CAC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[
                { tier: 'Starter', cac: 180, mrr: 300, gm: '72%', ltv: 6480, ratio: '36x' },
                { tier: 'Pro', cac: 420, mrr: 1500, gm: '76%', ltv: 34200, ratio: '81x' },
                { tier: 'Studio', cac: 980, mrr: 4200, gm: '79%', ltv: 99540, ratio: '102x' },
                { tier: 'Enterprise', cac: 3200, mrr: 12000, gm: '82%', ltv: 295680, ratio: '92x' },
              ].map(row => (
                <tr key={row.tier} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 pr-4 font-semibold">{row.tier}</td>
                  <td className="py-3 px-4 text-right">${row.cac}</td>
                  <td className="py-3 px-4 text-right">{fmt(row.mrr)}</td>
                  <td className="py-3 px-4 text-right text-emerald-500 font-semibold">{row.gm}</td>
                  <td className="py-3 px-4 text-right font-semibold">{fmt(row.ltv)}</td>
                  <td className="py-3 pl-4 text-right font-black text-indigo-500">{row.ratio}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

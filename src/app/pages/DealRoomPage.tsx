
import React, { useState, useMemo } from 'react';
import { MOCK_OFFERS, MOCK_COMMERCIAL_PROJECTS } from '../lib/commercialMockData';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Slider } from '../components/ui/slider';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { toast } from 'sonner';
import { 
  Handshake, 
  FileText, 
  Settings2, 
  DollarSign, 
  ArrowRightLeft, 
  ChevronRight,
  Plus,
  AlertCircle,
  ShieldCheck,
  History,
  Lock,
  MessageSquare,
  BarChart3,
  Send,
  User,
  Calculator,
  TrendingUp,
  Download,
  Calendar,
  CheckCircle2,
  Clock,
  Layers,
  Zap,
  ShieldAlert,
  X,
  CreditCard,
  FileBadge,
  Globe2,
  LockKeyhole,
  Link,
  Target,
  ArrowUpRight,
  Users
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip as RechartsTooltip, 
  Legend as RechartsLegend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import {
  CommercialRiskNotesCard,
  CommercialWaterfallExplainer,
  DealRoomPurposeCard,
  DealRoomReadinessCard,
  DealRoomSectionGrid,
  InvestorTalentBridgeCard,
} from '../components/commercial/CommercialClarityCards';
import { MarketplaceApplicationPipeline } from '../components/commercial/MarketplaceApplicationFlow';
import {
  formatCommercialHistoryDate,
  getDealRoomOffers,
  getDealRoomStatements,
  recordDealRoomStatement,
  saveDealRoomOffer,
} from '../lib/commercialActionHistoryService';

export function DealRoomPage() {
  const [activeOffer] = useState(MOCK_OFFERS[0]);
  const [messageText, setMessageText] = useState('');
  const [simulatedGross, setSimulatedGross] = useState(250000);
  const [isNegotiating, setIsNegotiating] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showStatementHistory, setShowStatementHistory] = useState(false);
  const [showNewOffer, setShowNewOffer] = useState(false);
  const [issuedOffers, setIssuedOffers] = useState(() => getDealRoomOffers());
  const [statementHistory, setStatementHistory] = useState(() => getDealRoomStatements());
  const project = MOCK_COMMERCIAL_PROJECTS.find(p => p.id === activeOffer.projectId);

  // Simulation Calculations
  const simulationResults = useMemo(() => {
    const platformFee = simulatedGross * 0.01;
    const taxes = simulatedGross * 0.025;
    const recoupment = 45000;
    const netReceipts = Math.max(0, simulatedGross - platformFee - taxes - recoupment);
    const talentShare = netReceipts * 0.05; // 5% Net Points

    return {
      platformFee,
      taxes,
      recoupment,
      netReceipts,
      talentShare
    };
  }, [simulatedGross]);

  const budgetData = [
    { name: 'Investor Pool', value: 45, color: '#6366f1' },
    { name: 'Production Fee', value: 15, color: '#8b5cf6' },
    { name: 'Crew Participation', value: 25, color: '#ec4899' },
    { name: 'Cast Participation', value: 10, color: '#f43f5e' },
    { name: 'Unallocated', value: 5, color: '#94a3b8' },
  ];

  const simulationChartData = [
    { label: 'Platform Fee', value: simulationResults.platformFee },
    { label: 'Taxes', value: simulationResults.taxes },
    { label: 'Recoupment', value: simulationResults.recoupment },
    { label: 'Net Receipts', value: simulationResults.netReceipts },
  ];

  const mockMessages = [
    { id: 1, sender: 'Producer', text: "Hi Sarah, we've reviewed your reel and would love to discuss the sound design for Neon Shadows.", time: 'April 18, 14:00' },
    { id: 2, sender: 'Sarah Jenkins', text: "Thanks for reaching out! The project looks incredible. I have a few questions about the waterfall structure.", time: 'April 18, 14:15' },
    { id: 3, sender: 'Producer', text: "Absolutely. I've shared the active waterfall in the 'Waterfall' tab for full transparency.", time: 'April 18, 14:30' },
  ];

  const issueMockOffer = () => {
    const offer = saveDealRoomOffer({
      projectTitle: project?.title || 'Selected production',
      talentName: 'Sarah Jenkins',
      role: 'Sound Designer',
      cashFee: '$4,000',
      participationPoints: '50 points',
      status: 'draft',
    });
    setIssuedOffers((current) => [offer, ...current]);
    setShowNewOffer(false);
    toast.success('Mock offer drafted and added to Deal Room history.');
  };

  const recordStatementExport = (title = project?.title || 'Deal Room Statement') => {
    const statement = recordDealRoomStatement({
      title,
      projectTitle: project?.title || 'Deal Room',
      type: 'export',
    });
    setStatementHistory((current) => [statement, ...current]);
    toast.success('Mock statement report added to Statement History.');
  };

  return (
    <div className="p-6 space-y-8 w-full">
      {/* ... Header ... */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Handshake className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Deal Room</h1>
            <p className="text-sm text-muted-foreground">Commercial terms, talent offers, participation points, funding, contracts, and distribution context.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowStatementHistory(true)}>Statement History</Button>
          <Button className="gap-2" onClick={() => setShowNewOffer(true)}>
            <Plus className="w-4 h-4" />
            Issue New Offer
          </Button>
        </div>
      </div>

      <DealRoomPurposeCard />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* ... Sidebar ... */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-muted-foreground px-2 uppercase tracking-wider">Active Deals</h3>
          <div className="space-y-1">
            <button className="w-full flex items-center gap-3 p-3 rounded-lg bg-primary/10 text-primary border border-primary/20 text-left">
              <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center font-bold text-xs">NS</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">Neon Shadows</p>
                <p className="text-[10px] opacity-80">Sound Designer Offer</p>
              </div>
              <Badge className="bg-amber-500/20 text-amber-600 border-none text-[10px] h-5 px-1.5">Pending</Badge>
            </button>
            <button className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted text-left transition-colors group">
              <div className="w-8 h-8 rounded bg-muted-foreground/20 flex items-center justify-center font-bold text-xs">SV</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">Silent Valley</p>
                <p className="text-[10px] text-muted-foreground">Editor Contract</p>
              </div>
              <Badge className="bg-green-500/20 text-green-600 border-none text-[10px] h-5 px-1.5">Active</Badge>
            </button>
            {issuedOffers.slice(0, 3).map((offer) => (
              <button key={offer.id} className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted text-left transition-colors group border border-dashed">
                <div className="w-8 h-8 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">MO</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{offer.projectTitle}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{offer.role} · {formatCommercialHistoryDate(offer.createdAt)}</p>
                </div>
                <Badge variant="outline" className="text-[10px] h-5 px-1.5 capitalize">{offer.status}</Badge>
              </button>
            ))}
          </div>
        </div>

        {/* Main Workspace */}
        <div className="lg:col-span-3 space-y-6">
          <Tabs defaultValue="terms" className="w-full">
            <TabsList className="bg-muted/50 p-1 rounded-xl w-full justify-start overflow-x-auto overflow-y-hidden scrollbar-hide">
              <TabsTrigger value="terms" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <ShieldCheck className="w-4 h-4" />
                Terms Map
              </TabsTrigger>
              <TabsTrigger value="offer" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <FileText className="w-4 h-4" />
                Offer
              </TabsTrigger>
              <TabsTrigger value="messages" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <MessageSquare className="w-4 h-4" />
                Messages
              </TabsTrigger>
              <TabsTrigger value="waterfall" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <ArrowRightLeft className="w-4 h-4" />
                Waterfall
              </TabsTrigger>
              <TabsTrigger value="budget" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <BarChart3 className="w-4 h-4" />
                Budget
              </TabsTrigger>
              <TabsTrigger value="payouts" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <DollarSign className="w-4 h-4" />
                Payouts
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-2 rounded-lg data-[state=active]:bg-background data-[state=active]:shadow-sm">
                <Settings2 className="w-4 h-4" />
                Audit
              </TabsTrigger>
            </TabsList>

            <TabsContent value="terms" className="pt-6 space-y-6 focus-visible:outline-none">
              <DealRoomSectionGrid />
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <InvestorTalentBridgeCard />
                <DealRoomReadinessCard />
              </div>
              <CommercialWaterfallExplainer compact />
              <CommercialRiskNotesCard />
            </TabsContent>

            <TabsContent value="offer" className="pt-6 space-y-6 focus-visible:outline-none">
              <MarketplaceApplicationPipeline compact />
              <Card className="p-5 space-y-4 border-indigo-500/20 bg-indigo-500/5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold">Mock Offer History</h3>
                    <p className="text-xs text-muted-foreground">Offers created in this Deal Room are stored in browser mock state and remain visible after refresh.</p>
                  </div>
                  <Badge variant="outline">{issuedOffers.length} created</Badge>
                </div>
                {issuedOffers.length === 0 ? (
                  <div className="rounded-lg border border-dashed bg-background/60 p-4 text-sm text-muted-foreground">No mock offers created yet. Use Issue New Offer to add one to this history.</div>
                ) : (
                  <div className="space-y-2">
                    {issuedOffers.slice(0, 5).map((offer) => (
                      <div key={offer.id} className="flex items-center justify-between gap-4 rounded-lg border bg-background p-3">
                        <div>
                          <p className="text-sm font-semibold">{offer.talentName} · {offer.role}</p>
                          <p className="text-xs text-muted-foreground">{offer.projectTitle} · {offer.cashFee} · {offer.participationPoints}</p>
                        </div>
                        <div className="text-right">
                          <Badge className="capitalize" variant="secondary">{offer.status}</Badge>
                          <p className="mt-1 text-[10px] text-muted-foreground">{formatCommercialHistoryDate(offer.createdAt)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
              <Card className="p-6 space-y-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <h2 className="text-xl font-bold">Offer: Sound Designer</h2>
                    <p className="text-sm text-muted-foreground">Project: <span className="text-foreground font-medium">{project?.title}</span></p>
                  </div>
                  <Badge variant="outline" className={`${isNegotiating ? 'text-blue-500 border-blue-500/20 bg-blue-500/5' : 'text-amber-500 border-amber-500/20 bg-amber-500/5'} px-3 py-1`}>
                    {isNegotiating ? 'Counter-Offer Draft' : 'Waiting for Talent'}
                  </Badge>
                </div>

                {isNegotiating ? (
                  <div className="space-y-4 animate-in fade-in slide-in-from-top-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground">New Point Allocation (%)</label>
                        <Input type="number" defaultValue="6.0" className="font-mono" />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-muted-foreground">Basis</label>
                        <Input defaultValue="Net Receipts" disabled className="bg-muted/50" />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase text-muted-foreground">Terms Revision</label>
                      <textarea 
                        className="w-full min-h-[100px] p-3 rounded-lg border bg-background text-sm focus:ring-1 focus:ring-primary outline-none" 
                        placeholder="Explain the rationale for the counter-offer..." 
                      />
                    </div>
                    <div className="flex gap-2">
                      <Button className="flex-1" onClick={() => setIsNegotiating(false)}>Send Counter-Offer</Button>
                      <Button variant="outline" className="flex-1" onClick={() => setIsNegotiating(false)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-xl border bg-muted/30 space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Compensation</p>
                        <p className="text-lg font-bold">Revenue Share</p>
                      </div>
                      <div className="p-4 rounded-xl border bg-muted/30 space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Share Basis</p>
                        <p className="text-lg font-bold">5.0% Net</p>
                      </div>
                      <div className="p-4 rounded-xl border bg-muted/30 space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Vesting</p>
                        <p className="text-lg font-bold">Post-Release</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold flex items-center gap-2">
                          <FileText className="w-4 h-4 text-primary" />
                          Agreement Details
                        </h4>
                        <span className="text-[10px] text-muted-foreground uppercase flex items-center gap-1">
                          <Lock className="w-3 h-3" />
                          Encrypted with ZK-Proof
                        </span>
                      </div>
                      <div className="p-4 rounded-xl border bg-card text-sm space-y-4 leading-relaxed whitespace-pre-line shadow-inner min-h-[150px]">
                        {activeOffer.terms}
                        {`
                        \n1. Role involves full sound design and mix for the theatrical version.
                        2. Credits will be locked prior to release.
                        3. Participation is subject to PostFlow platform fees (1%) and distributor recoupment rules defined in the project waterfall.
                        `}
                      </div>
                    </div>

                    {/* Signature Log */}
                    <div className="space-y-4 pt-4 border-t">
                      <h4 className="text-sm font-semibold flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-green-600" />
                        Signature & Audit Log
                      </h4>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 rounded-lg border bg-muted/20">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-xs text-indigo-700">JS</div>
                            <div>
                              <p className="text-xs font-bold">John Smith (Producer)</p>
                              <p className="text-[10px] text-muted-foreground">Signed on April 18, 2026 • 14:32 UTC</p>
                            </div>
                          </div>
                          <Badge className="bg-green-100 text-green-700 border-none text-[10px] px-2">Verified</Badge>
                        </div>
                        <div className="flex items-center justify-between p-3 rounded-lg border border-dashed opacity-70">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center font-bold text-xs text-muted-foreground">SJ</div>
                            <div>
                              <p className="text-xs font-bold text-muted-foreground">Sarah Jenkins (Talent)</p>
                              <p className="text-[10px] text-muted-foreground italic">Awaiting secure signature...</p>
                            </div>
                          </div>
                          <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => toast.success('Mock signing reminder sent.')}>Remind</Button>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-2">
                      <Button variant="outline" className="flex-1 font-semibold" onClick={() => setIsNegotiating(true)}>Negotiate Terms</Button>
                      <Button className="flex-1 font-semibold" onClick={() => toast.success('Mock offer shared for review.')}>Share for Review</Button>
                    </div>
                  </>
                )}
              </Card>
            </TabsContent>

            <TabsContent value="messages" className="pt-6 space-y-4 focus-visible:outline-none">
              <Card className="flex flex-col h-[500px] overflow-hidden">
                <div className="p-4 border-b flex items-center justify-between bg-muted/20">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center font-bold text-xs text-indigo-700">SJ</div>
                    <div>
                      <p className="text-sm font-bold">Sarah Jenkins</p>
                      <p className="text-[10px] text-green-600 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600 animate-pulse" />
                        Online
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon">
                    <Settings2 className="w-4 h-4" />
                  </Button>
                </div>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide">
                  {mockMessages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender === 'Producer' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl p-3 text-sm ${
                        msg.sender === 'Producer' 
                          ? 'bg-primary text-primary-foreground rounded-tr-none' 
                          : 'bg-muted rounded-tl-none'
                      }`}>
                        <div className="flex items-center justify-between gap-4 mb-1">
                          <span className="font-bold text-[10px] opacity-80">{msg.sender}</span>
                          <span className="text-[10px] opacity-60">{msg.time}</span>
                        </div>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t bg-background">
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setMessageText(''); }}>
                    <Input 
                      placeholder="Type your message..." 
                      className="flex-1" 
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                    />
                    <Button type="submit" size="icon" className="shrink-0">
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="budget" className="pt-6 space-y-6 focus-visible:outline-none">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card className="p-6 space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold">Participation Distribution</h3>
                    <Badge variant="outline" className="text-[10px] font-mono">LOCKED</Badge>
                  </div>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart id="dealroom-budget-pie">
                        <Pie
                          data={budgetData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                          nameKey="name"
                        >
                          {budgetData.map((entry) => (
                            <Cell key={`cell-${entry.name.replace(/\s+/g, '-')}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <RechartsTooltip 
                          key="tooltip"
                          contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                          itemStyle={{ color: 'hsl(var(--foreground))' }}
                        />
                        <RechartsLegend key="legend" verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </Card>

                <Card className="p-6 space-y-6">
                  <h3 className="font-bold">Project Liability Summary</h3>
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-muted/30 border space-y-1">
                      <p className="text-[10px] text-muted-foreground uppercase font-bold">Total Committed Net Points</p>
                      <p className="text-2xl font-black text-primary">35.0%</p>
                      <div className="w-full h-1.5 bg-muted rounded-full mt-2 overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all duration-1000" style={{ width: '35%' }} />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-3 rounded-xl border bg-card space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Vested (ZK-Verified)</p>
                        <p className="text-lg font-bold">12.5%</p>
                      </div>
                      <div className="p-3 rounded-xl border bg-card space-y-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">In Negotiation</p>
                        <p className="text-lg font-bold">22.5%</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>

              {/* Interactive Line-Item Budgeting */}
              <Card className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-primary" />
                    <h3 className="font-bold text-lg">Milestone-Linked Line Items</h3>
                  </div>
                  <Button size="sm" className="h-8 gap-1.5">
                    <Plus className="w-3.5 h-3.5" />
                    Add Expense
                  </Button>
                </div>

                <div className="space-y-4">
                  {[
                    { id: 'exp-1', name: 'ADR Recording Session', category: 'Sound', amount: '$4,500', milestone: 'Initial Setup', status: 'Linked' },
                    { id: 'exp-2', name: 'Houdini License (Month 1)', category: 'VFX', amount: '$1,200', milestone: 'Director Review', status: 'Linked' },
                    { id: 'exp-3', name: 'Mastering & DCP', category: 'Deliverables', amount: '$8,000', milestone: 'Final Sound Mix', status: 'Pending Link' },
                  ].map((expense) => (
                    <div key={expense.id} className="flex items-center justify-between p-4 rounded-xl border bg-card hover:border-primary/50 transition-all group">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center">
                          <DollarSign className="w-5 h-5 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="font-bold text-sm">{expense.name}</p>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="text-[9px] h-4 uppercase">{expense.category}</Badge>
                            <span className="text-[10px] text-muted-foreground">• {expense.amount}</span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-[10px] text-muted-foreground uppercase font-black mb-1">Escrow Milestone</p>
                          <div className="flex items-center gap-1.5 justify-end">
                            <Link className="w-3 h-3 text-indigo-500" />
                            <span className="text-xs font-semibold text-indigo-600">{expense.milestone}</span>
                          </div>
                        </div>
                        <div className={`w-2 h-2 rounded-full ${expense.status === 'Linked' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]' : 'bg-amber-500 animate-pulse'}`} />
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Settings2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100 flex items-start gap-3">
                  <Target className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-indigo-900">Automatic Milestone Allocation</p>
                    <p className="text-[11px] text-indigo-800 leading-relaxed">
                      All line items marked as "Linked" will automatically be deducted from the respective Escrow Milestone upon release. 
                      Remaining funds ($12,300) are reserved for contingency.
                    </p>
                  </div>
                </div>
              </Card>

              {/* New: Whole Crew Commitment Table */}
              <Card className="p-6 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-primary" />
                    <h3 className="font-bold text-lg">Platform-Wide Participation Log</h3>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    Ledger Export
                  </Button>
                </div>
                
                <div className="rounded-xl border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-muted/50 border-b">
                      <tr className="text-left">
                        <th className="p-3 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Department</th>
                        <th className="p-3 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Allocation</th>
                        <th className="p-3 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Status</th>
                        <th className="p-3 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Recoupment Tier</th>
                        <th className="p-3 font-bold text-[10px] uppercase tracking-wider text-muted-foreground">Hash</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {[
                        { id: 'dir', dept: 'Directing', points: '10.0%', status: 'Vested', tier: 'Pari-Passu', hash: '0x8f...e1' },
                        { id: 'edit', dept: 'Editorial', points: '5.0%', status: 'Vested', tier: 'Second Money', hash: '0x3c...f2' },
                        { id: 'sound', dept: 'Sound Design', points: '5.0%', status: 'Negotiation', tier: 'Deferment', hash: 'Pending' },
                        { id: 'cast', dept: 'Cast Pool', points: '15.0%', status: 'Vested', tier: 'Pari-Passu', hash: '0xa4...d9' },
                      ].map((item) => (
                        <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                          <td className="p-3 font-medium">{item.dept}</td>
                          <td className="p-3 font-mono font-bold text-indigo-600">{item.points}</td>
                          <td className="p-3">
                            <Badge variant="outline" className={item.status === 'Vested' ? 'text-green-600 bg-green-50' : 'text-amber-600 bg-amber-50'}>
                              {item.status}
                            </Badge>
                          </td>
                          <td className="p-3 text-xs text-muted-foreground">{item.tier}</td>
                          <td className="p-3 font-mono text-[10px] text-muted-foreground">{item.hash}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="waterfall" className="pt-6 space-y-6 focus-visible:outline-none">
              <CommercialWaterfallExplainer />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="md:col-span-2 space-y-6">
                  <Card className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-primary" />
                        <h3 className="font-bold">Project Waterfall Structure</h3>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" className="h-8 gap-1">
                          <Download className="w-3 h-3" />
                          Export CSV
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="h-8 gap-1.5 border-primary/50 text-primary hover:bg-primary/5"
                          onClick={() => setShowTemplates(true)}
                        >
                          <Zap className="w-3 h-3" />
                          Smart Templates
                        </Button>
                        <Button size="sm" variant="outline" className="h-8 gap-1">
                          <Plus className="w-3 h-3" />
                          Add Rule
                        </Button>
                      </div>
                    </div>

                    {showTemplates && (
                      <div className="p-4 rounded-xl border bg-primary/5 border-primary/20 space-y-4 animate-in fade-in slide-in-from-top-4">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold flex items-center gap-2">
                            <Layers className="w-4 h-4 text-primary" />
                            Select Waterfall Template
                          </h4>
                          <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowTemplates(false)}>
                            <X className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { name: 'Standard Indie', desc: 'Balanced recoupment', tiers: 3 },
                            { name: 'Back-Heavy', desc: 'Higher net points', tiers: 4 },
                            { name: 'Investor-First', desc: 'Rapid principal return', tiers: 2 },
                          ].map((t, i) => (
                            <button key={i} className="p-3 rounded-lg border bg-card hover:border-primary transition-all text-left space-y-1 group">
                              <p className="text-xs font-bold group-hover:text-primary">{t.name}</p>
                              <p className="text-[10px] text-muted-foreground">{t.desc}</p>
                              <Badge variant="secondary" className="text-[8px] h-4">{t.tiers} Tiers</Badge>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Conflict Resolution Notice */}
                    <div className="p-4 rounded-xl border-amber-500/20 bg-amber-500/5 flex gap-4 items-start">
                      <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-amber-900">Participation Conflict Detected</p>
                          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none text-[8px] font-black uppercase">Conflict</Badge>
                        </div>
                        <p className="text-xs text-amber-800 leading-relaxed">
                          Tier 3 "Participant Pool" overlaps with Investor Recoupment rules. The system has automatically resolved this by prioritizing the <strong>Investor-First</strong> logic as per the master agreement.
                        </p>
                        <div className="pt-2 flex gap-2">
                          <Button variant="outline" size="sm" className="h-7 text-[10px] bg-white border-amber-200 hover:bg-amber-50">Review Priority Map</Button>
                          <Button variant="outline" size="sm" className="h-7 text-[10px] bg-white border-amber-200 hover:bg-amber-50">Manual Override</Button>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <WaterfallStep 
                        number={1} 
                        label="Gross Receipts" 
                        description="All revenue from streaming, licensing, and sales" 
                        value={`$${simulatedGross.toLocaleString()}`} 
                        isActive
                      />
                      <WaterfallStep 
                        number={2} 
                        label="External Deductions" 
                        description="Processor fees, taxes (2.5%), and platform fee (1%)" 
                        value={`-$${(simulationResults.platformFee + simulationResults.taxes).toLocaleString()}`} 
                      />
                      <WaterfallStep 
                        number={3} 
                        label="Recoupment" 
                        description="Investor principal + 15% premium" 
                        value={`-$${simulationResults.recoupment.toLocaleString()}`} 
                      />
                      <WaterfallStep 
                        number={4} 
                        label="Participant Pool (Net)" 
                        description="Remaining amount distributed to participants" 
                        value={`$${simulationResults.netReceipts.toLocaleString()}`} 
                        isActive
                      />
                    </div>
                  </Card>

                  <Card className="p-6 border-indigo-500/20 bg-indigo-500/5">
                    <div className="flex gap-4">
                      <Calculator className="w-6 h-6 text-indigo-600 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-indigo-900">Scenario Builder</p>
                        <p className="text-sm text-indigo-800 leading-relaxed">
                          Adjust the simulated gross receipts to see how payouts scale across the waterfall. This model uses current contract terms (5% Net).
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="p-6 space-y-6">
                    <h4 className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
                      Simulation Control
                      <Badge variant="outline" className="text-[10px] font-mono">LIVE</Badge>
                    </h4>
                    
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <div className="flex justify-between items-end">
                          <label className="text-[10px] text-muted-foreground uppercase font-bold">Estimated Gross</label>
                          <span className="text-lg font-black text-primary">${simulatedGross.toLocaleString()}</span>
                        </div>
                        <Slider 
                          value={[simulatedGross]} 
                          max={1000000} 
                          step={10000} 
                          onValueChange={(vals) => setSimulatedGross(vals[0])}
                          className="py-4"
                        />
                        <div className="flex justify-between text-[10px] text-muted-foreground">
                          <span>$0</span>
                          <span>$1M</span>
                        </div>
                      </div>

                      <div className="h-px bg-border" />
                      
                      <div className="space-y-3">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Platform Fee (1%)</span>
                          <span>${simulationResults.platformFee.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Taxes & Fees</span>
                          <span>${simulationResults.taxes.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Investor Recoupment</span>
                          <span>${simulationResults.recoupment.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-sm font-black border-t pt-3 mt-3">
                          <span className="flex items-center gap-2">
                            <User className="w-3 h-3 text-green-600" />
                            Talent Payout (5%)
                          </span>
                          <span className="text-green-600">${simulationResults.talentShare.toLocaleString()}</span>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Card className="p-4 bg-muted/20 border-dashed">
                    <p className="text-[10px] text-muted-foreground text-center">
                      All simulations are based on the zero-knowledge verified project ledger.
                    </p>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="payouts" className="pt-6 space-y-6 focus-visible:outline-none">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  {/* Batch Payout Controller */}
                  <Card className="p-6 border-primary/20 bg-primary/5 shadow-sm overflow-hidden relative">
                    <div className="absolute top-0 right-0 p-3 opacity-10">
                      <CreditCard className="w-24 h-24 rotate-12" />
                    </div>
                    <div className="flex items-center justify-between mb-6">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Zap className="w-5 h-5 text-primary" />
                          <h3 className="font-bold text-lg">Bulk Payment Batching</h3>
                        </div>
                        <p className="text-xs text-muted-foreground">Process all approved milestone releases in a single ZK-verified transaction.</p>
                      </div>
                      <Badge className="bg-primary/20 text-primary border-none font-bold">4 PENDING</Badge>
                    </div>

                    <div className="bg-background/60 backdrop-blur-sm rounded-xl border p-4 space-y-4">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          <span className="font-medium text-muted-foreground">Batch #ZK-0420-B</span>
                        </div>
                        <span className="font-mono font-black text-lg">$62,500.00</span>
                      </div>
                      <div className="space-y-2">
                        {[
                          { name: 'Sarah Jenkins (Sound)', amount: '$15,000', reason: 'Milestone 2' },
                          { name: 'Marcus Wong (VFX)', amount: '$22,500', reason: 'Vested Payout' },
                          { name: 'Elena Rossi (Color)', amount: '$12,500', reason: 'Final Delivery' },
                          { name: 'Studio One (Rental)', amount: '$12,500', reason: 'Net Points' },
                        ].map((p, i) => (
                          <div key={i} className="flex justify-between items-center text-xs p-2 rounded-lg bg-muted/30">
                            <div className="flex items-center gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/30" />
                              <span className="font-semibold">{p.name}</span>
                              <span className="text-[10px] text-muted-foreground opacity-60">({p.reason})</span>
                            </div>
                            <span className="font-mono">{p.amount}</span>
                          </div>
                        ))}
                      </div>
                      <Button className="w-full h-11 font-black gap-2 shadow-lg shadow-primary/20">
                        Authorize Bulk Release
                        <LockKeyhole className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>

                  <Card className="p-6 space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-green-600" />
                        <h3 className="font-bold text-lg">Active Escrow Milestones</h3>
                      </div>
                      <Badge className="bg-green-100 text-green-700 border-none">Secure Vault Active</Badge>
                    </div>

                    <div className="space-y-4">
                      {[
                        { name: 'Initial Setup & Temp-Track', amount: '$15,000', status: 'Released', date: '2026-04-10', hash: '0x12a...f90' },
                        { name: 'Director Review (First Pass)', amount: '$15,000', status: 'Pending Approval', date: 'Expected 2026-04-25', hash: 'LOCKED' },
                        { name: 'Final Sound Mix Delivery', amount: '$20,000', status: 'Locked', date: 'Expected 2026-05-15', hash: 'LOCKED' },
                      ].map((m, i) => (
                        <div key={i} className="flex items-center gap-4 p-4 rounded-xl border bg-card hover:bg-muted/10 transition-colors">
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            m.status === 'Released' ? 'bg-green-100 text-green-600' : 
                            m.status === 'Pending Approval' ? 'bg-amber-100 text-amber-600 animate-pulse' : 
                            'bg-muted text-muted-foreground'
                          }`}>
                            {m.status === 'Released' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm truncate">{m.name}</p>
                            <p className="text-[10px] text-muted-foreground">{m.date}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono font-bold">{m.amount}</p>
                            <p className={`text-[10px] font-bold ${
                              m.status === 'Released' ? 'text-green-600' : 
                              m.status === 'Pending Approval' ? 'text-amber-600' : 
                              'text-muted-foreground'
                            }`}>{m.status}</p>
                          </div>
                          {m.status === 'Pending Approval' && (
                            <Button size="sm" className="h-8">Approve Release</Button>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>

                  <Card className="p-6 border-indigo-500/20 bg-indigo-500/5">
                    <div className="flex gap-4">
                      <ShieldAlert className="w-6 h-6 text-indigo-600 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-indigo-900">Zero-Knowledge Escrow Notice</p>
                        <p className="text-sm text-indigo-800 leading-relaxed">
                          All funds are locked in a multi-sig vault. Releases are triggered automatically upon ZK-proof verification of milestone delivery in the Project Workspace.
                        </p>
                      </div>
                    </div>
                  </Card>
                </div>

                <div className="space-y-6">
                  <Card className="p-6 space-y-6">
                    <h3 className="font-bold text-sm uppercase tracking-widest text-muted-foreground">Payout Summary</h3>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <p className="text-[10px] font-bold text-muted-foreground">TOTAL CONTRACT VALUE</p>
                        <p className="text-3xl font-black">$50,000</p>
                      </div>
                      <div className="h-px bg-border" />
                      <div className="space-y-3">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Already Released</span>
                          <span className="font-bold">$15,000</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Held in Escrow</span>
                          <span className="font-bold">$35,000</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Platform Fee (1%)</span>
                          <span className="text-destructive">-$500</span>
                        </div>
                      </div>
                    </div>
                  </Card>

                  <Button variant="outline" className="w-full h-12 gap-2 border-dashed">
                    <Plus className="w-4 h-4" />
                    Add Bonus Milestone
                  </Button>

                  {/* Tax & Compliance Widget */}
                  <Card className="p-6 space-y-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FileBadge className="w-5 h-5 text-amber-600" />
                      <h3 className="font-bold text-sm uppercase tracking-widest text-muted-foreground">Compliance Hub</h3>
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-xl border bg-card">
                        <div className="flex items-center gap-2">
                          <Globe2 className="w-4 h-4 text-blue-500" />
                          <span className="text-xs font-semibold">Tax Residency</span>
                        </div>
                        <Badge className="bg-green-100 text-green-700 border-none text-[9px] font-bold">VERIFIED</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl border bg-card">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-slate-500" />
                          <span className="text-xs font-semibold">W-8BEN / W-9</span>
                        </div>
                        <Badge className="bg-green-100 text-green-700 border-none text-[9px] font-bold">ON FILE</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-xl border bg-card">
                        <div className="flex items-center gap-2">
                          <History className="w-4 h-4 text-purple-500" />
                          <span className="text-xs font-semibold">Withholding Tax</span>
                        </div>
                        <span className="text-xs font-mono font-bold">15.0%</span>
                      </div>
                    </div>
                    <p className="text-[10px] text-muted-foreground leading-relaxed italic">
                      Tax withholding is calculated automatically based on zero-knowledge residency proofs provided by participants.
                    </p>
                  </Card>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="settings" className="pt-6 focus-visible:outline-none">
              <Card className="p-6 space-y-6">
                <div className="flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  <h3 className="font-bold">Deal Audit Trail</h3>
                </div>
                <div className="space-y-4">
                  {[
                    { event: 'Offer Created', user: 'John Smith', time: '2026-04-18 14:30', hash: '0x7f2...a12' },
                    { event: 'Terms Negotiated', user: 'Sarah Jenkins', time: '2026-04-18 14:15', hash: '0x3a1...f89' },
                    { event: 'Draft Shared', user: 'John Smith', time: '2026-04-18 14:00', hash: '0x9c4...e56' }
                  ].map((log, i) => (
                    <div key={i} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between">
                          <p className="text-sm font-bold">{log.event}</p>
                          <span className="text-[10px] font-mono text-muted-foreground">{log.hash}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">By {log.user} at {log.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>
          </Tabs>
        </div>


      <Dialog open={showStatementHistory} onOpenChange={setShowStatementHistory}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Statement History</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Mock statement history for Deal Room revenue, recoupment, and participation activity. Exports are persisted in browser mock state.</p>
            {[
              'April Participation Statement',
              'Q1 Recoupment Statement',
              'Offer Audit Extract'
            ].map((statement) => (
              <div key={statement} className="flex items-center justify-between rounded-lg border p-3">
                <div>
                  <p className="text-sm font-semibold">{statement}</p>
                  <p className="text-xs text-muted-foreground">Seeded statement · Available for MVP review</p>
                </div>
                <Button variant="outline" size="sm" onClick={() => recordStatementExport(statement)}>
                  <Download className="mr-2 h-3.5 w-3.5" />
                  Export
                </Button>
              </div>
            ))}
            <div className="border-t pt-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold">Generated mock history</h4>
                <Badge variant="outline">{statementHistory.length} records</Badge>
              </div>
              {statementHistory.length === 0 ? (
                <div className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">No generated statements yet. Export one of the seeded statements above to create a history record.</div>
              ) : (
                statementHistory.slice(0, 8).map((statement) => (
                  <div key={statement.id} className="flex items-center justify-between rounded-lg border bg-muted/20 p-3">
                    <div>
                      <p className="text-sm font-semibold">{statement.title}</p>
                      <p className="text-xs text-muted-foreground">{statement.projectTitle} · {formatCommercialHistoryDate(statement.createdAt)}</p>
                    </div>
                    <Badge variant="secondary" className="capitalize">{statement.type}</Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={showNewOffer} onOpenChange={setShowNewOffer}>
        <DialogContent className="sm:max-w-[620px]">
          <DialogHeader>
            <DialogTitle>Issue New Offer</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">Create a mock talent offer from the application pipeline or start a manual Deal Room offer. This does not change the project engine.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="Talent name" defaultValue="Sarah Jenkins" />
              <Input placeholder="Role" defaultValue="Sound Designer" />
              <Input placeholder="Cash fee" defaultValue="$4,000" />
              <Input placeholder="Participation points" defaultValue="50 points" />
            </div>
            <textarea className="min-h-[90px] w-full rounded-lg border bg-background p-3 text-sm outline-none focus:ring-1 focus:ring-primary" defaultValue="Hybrid offer: fixed fee plus participation points subject to milestone approval and project recoupment rules." />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowNewOffer(false)}>Cancel</Button>
              <Button onClick={issueMockOffer}>Create Mock Offer</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
    </div>
  );
}

function WaterfallStep({ 
  number, 
  label, 
  description, 
  value, 
  isInput = false,
  isActive = false 
}: { 
  number: number; 
  label: string; 
  description: string; 
  value: string;
  isInput?: boolean;
  isActive?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
      isActive ? 'border-primary bg-primary/5 ring-1 ring-primary/20' : 'bg-muted/10'
    }`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
        isActive ? 'bg-primary text-white' : 'bg-muted text-muted-foreground'
      }`}>
        {number}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold truncate">{label}</p>
        <p className="text-[10px] text-muted-foreground truncate">{description}</p>
      </div>
      <div className="text-right">
        <p className={`text-sm font-mono font-bold ${isActive ? 'text-primary' : ''}`}>{value}</p>
        {isInput && <ChevronRight className="w-3 h-3 ml-auto mt-1 text-muted-foreground" />}
      </div>
    </div>
  );
}

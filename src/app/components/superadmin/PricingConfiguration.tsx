import { useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import {
  DollarSign,
  Save,
  History,
  AlertCircle,
  TrendingUp,
  Database,
  Activity,
  Archive,
  Pause,
} from 'lucide-react';
import type { PricingConfig } from '../../types/billing.types';
import { toast } from 'sonner';

export function PricingConfiguration() {
  const [pricingConfig, setPricingConfig] = useState<PricingConfig>({
    id: 'pricing-1',
    activeProjectPrice: 149,
    pausedProjectPrice: 49,
    archivedProjectPrice: 29,
    storagePerGBPrice: 0.15,
    includedStorageGB: 50,
    currency: 'USD',
    lastUpdated: '2026-03-01',
    updatedBy: 'Super Admin',
  });

  const [editedConfig, setEditedConfig] = useState<PricingConfig>({ ...pricingConfig });
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = () => {
    setPricingConfig(editedConfig);
    setIsEditing(false);
    toast.success('Pricing configuration updated successfully');
  };

  const handleCancel = () => {
    setEditedConfig({ ...pricingConfig });
    setIsEditing(false);
  };

  const hasChanges = JSON.stringify(editedConfig) !== JSON.stringify(pricingConfig);

  // Calculate revenue impact
  const calculateImpact = () => {
    // Mock data - in real app, fetch from database
    const mockStats = {
      activeProjects: 156,
      pausedProjects: 34,
      archivedProjects: 89,
      totalStorageGB: 45600,
      includedStorageGB: 156 * 50, // activeProjects × included
    };

    const currentRevenue = 
      (pricingConfig.activeProjectPrice * mockStats.activeProjects) +
      (pricingConfig.pausedProjectPrice * mockStats.pausedProjects) +
      (pricingConfig.archivedProjectPrice * mockStats.archivedProjects) +
      (Math.max(0, mockStats.totalStorageGB - mockStats.includedStorageGB) * pricingConfig.storagePerGBPrice);

    const newRevenue = 
      (editedConfig.activeProjectPrice * mockStats.activeProjects) +
      (editedConfig.pausedProjectPrice * mockStats.pausedProjects) +
      (editedConfig.archivedProjectPrice * mockStats.archivedProjects) +
      (Math.max(0, mockStats.totalStorageGB - mockStats.includedStorageGB) * editedConfig.storagePerGBPrice);

    const difference = newRevenue - currentRevenue;
    const percentChange = ((difference / currentRevenue) * 100).toFixed(2);

    return {
      currentRevenue,
      newRevenue,
      difference,
      percentChange,
    };
  };

  const impact = calculateImpact();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="w-6 h-6" />
            Platform Pricing Configuration
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Configure subscription pricing for all organizations
          </p>
        </div>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            Edit Pricing
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!hasChanges}>
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      {/* Current Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Project State Pricing */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Project State Pricing
          </h3>

          <div className="space-y-4">
            {/* Active Projects */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="active-price" className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500" />
                  Active Projects
                </Label>
                <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
                  Primary Revenue
                </Badge>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="active-price"
                  type="number"
                  value={editedConfig.activeProjectPrice}
                  onChange={(e) => setEditedConfig({ ...editedConfig, activeProjectPrice: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  className="pl-7"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">/month</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Full access, unlimited users, 50GB included storage
              </p>
            </div>

            {/* Paused Projects */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="paused-price" className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500" />
                  Paused Projects
                </Label>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="paused-price"
                  type="number"
                  value={editedConfig.pausedProjectPrice}
                  onChange={(e) => setEditedConfig({ ...editedConfig, pausedProjectPrice: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  className="pl-7"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">/month</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Read-only access, files preserved, can reactivate
              </p>
            </div>

            {/* Archived Projects */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="archived-price" className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-gray-500" />
                  Archived Projects (with internal storage)
                </Label>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="archived-price"
                  type="number"
                  value={editedConfig.archivedProjectPrice}
                  onChange={(e) => setEditedConfig({ ...editedConfig, archivedProjectPrice: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  className="pl-7"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">/month</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Read-only, download only. External storage only = $0
              </p>
            </div>
          </div>
        </Card>

        {/* Storage Pricing */}
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Database className="w-5 h-5" />
            Storage Pricing
          </h3>

          <div className="space-y-4">
            {/* Included Storage */}
            <div className="space-y-2">
              <Label htmlFor="included-storage">Included Storage (Active Projects)</Label>
              <div className="relative">
                <Input
                  id="included-storage"
                  type="number"
                  value={editedConfig.includedStorageGB}
                  onChange={(e) => setEditedConfig({ ...editedConfig, includedStorageGB: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">GB</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Free storage included with each active project
              </p>
            </div>

            {/* Storage Rate */}
            <div className="space-y-2">
              <Label htmlFor="storage-rate">Additional Storage Rate</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <Input
                  id="storage-rate"
                  type="number"
                  step="0.01"
                  value={editedConfig.storagePerGBPrice}
                  onChange={(e) => setEditedConfig({ ...editedConfig, storagePerGBPrice: parseFloat(e.target.value) })}
                  disabled={!isEditing}
                  className="pl-7"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">/GB/month</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Charged for storage exceeding included amount
              </p>
            </div>

            {/* Pricing Examples */}
            <div className="mt-6 p-4 bg-muted/30 rounded-lg space-y-2">
              <p className="text-sm font-semibold">Pricing Examples:</p>
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex justify-between">
                  <span>100GB (50GB over limit)</span>
                  <span className="font-medium">${(50 * editedConfig.storagePerGBPrice).toFixed(2)}/month</span>
                </div>
                <div className="flex justify-between">
                  <span>500GB (450GB over limit)</span>
                  <span className="font-medium">${(450 * editedConfig.storagePerGBPrice).toFixed(2)}/month</span>
                </div>
                <div className="flex justify-between">
                  <span>2TB (1.95TB over limit)</span>
                  <span className="font-medium">${(1950 * editedConfig.storagePerGBPrice).toFixed(2)}/month</span>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue Impact Analysis */}
      {isEditing && hasChanges && (
        <Card className="p-6 border-2 border-yellow-500/20 bg-yellow-500/5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-100">
                Revenue Impact Analysis
              </h3>
              <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                Based on current platform usage (156 active, 34 paused, 89 archived projects, 45.6TB storage)
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-muted-foreground">Current MRR</p>
                  <p className="text-xl font-bold">${impact.currentRevenue.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-muted-foreground">New MRR</p>
                  <p className="text-xl font-bold">${impact.newRevenue.toLocaleString()}</p>
                </div>
                <div className="p-3 bg-white dark:bg-gray-900 rounded-lg">
                  <p className="text-xs text-muted-foreground">Difference</p>
                  <p className={`text-xl font-bold flex items-center gap-1 ${
                    impact.difference >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {impact.difference >= 0 ? '+' : ''}${impact.difference.toLocaleString()}
                    <span className="text-sm">({impact.percentChange}%)</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Pricing History */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <History className="w-5 h-5" />
          Pricing History
        </h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
            <div>
              <p className="font-medium">Current Pricing</p>
              <p className="text-sm text-muted-foreground">
                Last updated: {new Date(pricingConfig.lastUpdated).toLocaleDateString()} by {pricingConfig.updatedBy}
              </p>
            </div>
            <Badge>Active</Badge>
          </div>

          {/* Mock historical entries */}
          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg opacity-60">
            <div>
              <p className="font-medium">Previous: Active $129, Paused $39, Archived $25</p>
              <p className="text-sm text-muted-foreground">
                Feb 1, 2026 - Mar 1, 2026
              </p>
            </div>
            <Badge variant="outline">Expired</Badge>
          </div>

          <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg opacity-60">
            <div>
              <p className="font-medium">Launch: Active $99, Paused $29, Archived $19</p>
              <p className="text-sm text-muted-foreground">
                Jan 1, 2026 - Feb 1, 2026
              </p>
            </div>
            <Badge variant="outline">Expired</Badge>
          </div>
        </div>
      </Card>

      {/* Guidelines */}
      <Card className="p-6 bg-blue-500/5 border-blue-500/20">
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2 text-blue-600">
          <TrendingUp className="w-5 h-5" />
          Pricing Guidelines
        </h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li className="flex gap-2">
            <span className="text-blue-600">•</span>
            <span><strong>Active pricing</strong> should be 3-5x your infrastructure costs (~$40-50/project)</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">•</span>
            <span><strong>Paused pricing</strong> should cover basic storage and support costs</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">•</span>
            <span><strong>Archived pricing</strong> should cover cold storage costs (if using internal storage)</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">•</span>
            <span><strong>Storage pricing</strong> should be 3-5x your actual storage costs (~$0.023/GB on AWS S3)</span>
          </li>
          <li className="flex gap-2">
            <span className="text-blue-600">•</span>
            <span><strong>Price increases</strong> affect new projects immediately, existing projects on next billing cycle</span>
          </li>
        </ul>
      </Card>
    </div>
  );
}
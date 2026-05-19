import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Package, Download, CheckCircle2, Clock, Info } from 'lucide-react';

interface DeliveryTabProps {
  workflowStatus?: {
    status: string;
    assignedTo: string[];
    progress: number;
    notes: string;
  };
}

export function DeliveryTab({ workflowStatus }: DeliveryTabProps) {
  const deliverables = [
    { name: 'Master File (4K ProRes)', size: '12.4 GB', status: 'pending', required: true },
    { name: 'HD Proxy (1080p H.264)', size: '2.1 GB', status: 'pending', required: true },
    { name: 'Subtitle Files (All Languages)', size: '2.4 MB', status: 'pending', required: true },
    { name: 'Audio Stems (5.1)', size: '8.2 GB', status: 'pending', required: true },
    { name: 'DCP Package (Theater)', size: '145 GB', status: 'pending', required: false },
    { name: 'IMF Package', size: '18.5 GB', status: 'pending', required: false },
    { name: 'Trailer (HD)', size: '420 MB', status: 'pending', required: false },
  ];

  const deliveryTargets = [
    { platform: 'Streaming (OTT)', format: 'IMF', status: 'pending' },
    { platform: 'Theatrical (DCI)', format: 'DCP', status: 'pending' },
    { platform: 'Digital Distribution', format: 'ProRes', status: 'pending' },
    { platform: 'Blu-ray', format: 'MPEG-2', status: 'pending' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
            <Package className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <h2 className="text-2xl font-bold">Delivery Management</h2>
            <p className="text-muted-foreground text-sm">Final export and distribution</p>
          </div>
        </div>
        {workflowStatus && (
          <Badge variant="secondary" className="px-3 py-1">Pending QC</Badge>
        )}
      </div>

      <Card className="p-6 bg-blue-500/10 border-blue-500/20">
        <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
          <Info className="w-4 h-4" />
          Awaiting QC Approval
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Delivery packages will be generated after final QC sign-off
        </p>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-4">Deliverables Checklist</h3>
        <div className="space-y-2">
          {deliverables.map((item, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
              <div className="flex items-center gap-3">
                {item.status === 'ready' ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600" />
                ) : (
                  <Clock className="w-5 h-5 text-gray-400" />
                )}
                <div>
                  <div className="font-medium text-sm">
                    {item.name}
                    {item.required && <span className="text-red-500 ml-1">*</span>}
                  </div>
                  <div className="text-xs text-muted-foreground">{item.size}</div>
                </div>
              </div>
              <Badge variant="outline" className="text-xs">
                {item.status}
              </Badge>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">* Required deliverables</p>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-4">Delivery Targets</h3>
        <div className="space-y-2">
          {deliveryTargets.map((target, i) => (
            <div key={i} className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
              <div>
                <div className="font-medium text-sm">{target.platform}</div>
                <div className="text-xs text-muted-foreground">{target.format} format</div>
              </div>
              <Badge variant="outline" className="text-xs">{target.status}</Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-4">Delivery Schedule</h3>
        <div className="space-y-2">
          <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
            <span className="text-sm">Master Delivery Due</span>
            <span className="text-sm font-medium">01/27/2026</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
            <span className="text-sm">Client Review Window</span>
            <span className="text-sm font-medium">3 days</span>
          </div>
          <div className="flex items-center justify-between p-3 bg-secondary/50 rounded-lg">
            <span className="text-sm">Final Approval Deadline</span>
            <span className="text-sm font-medium">01/30/2026</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
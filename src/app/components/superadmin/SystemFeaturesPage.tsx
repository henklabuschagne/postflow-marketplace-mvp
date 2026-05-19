import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Zap, ToggleLeft, ToggleRight } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '../../hooks/useAppStore';

export function SystemFeaturesPage() {
  const { featureFlags: features, actions } = useAppStore('featureFlags');

  const handleToggle = async (id: string) => {
    const result = await actions.toggleFeatureFlag(id);
    if (result.success) {
      const flag = result.data;
      toast.success(`${flag.name} ${flag.enabled ? 'enabled' : 'disabled'}`);
    } else {
      toast.error('Failed to toggle feature flag');
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Zap className="w-6 h-6" />
            System Features
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Enable or disable platform features
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {features.map((feature) => (
          <Card key={feature.id} className="p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold">{feature.name}</h3>
                  <Badge variant="secondary">{feature.category}</Badge>
                </div>
                <p className="text-sm text-muted-foreground">{feature.description}</p>
              </div>
              <Button
                variant={feature.enabled ? 'default' : 'outline'}
                className="flex items-center gap-2"
                onClick={() => handleToggle(feature.id)}
              >
                {feature.enabled ? (
                  <>
                    <ToggleRight className="w-5 h-5" />
                    Enabled
                  </>
                ) : (
                  <>
                    <ToggleLeft className="w-5 h-5" />
                    Disabled
                  </>
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
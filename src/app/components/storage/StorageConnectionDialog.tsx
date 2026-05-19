import { useState, useEffect } from 'react';
import { 
  Cloud,
  Check,
  X,
  Loader2,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { toast } from 'sonner';
import * as storageApi from '../../lib/api/storage';
import { isApiSuccess } from '../../lib/api/types';

interface StorageConnectionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConnected?: (provider: storageApi.StorageProvider) => void;
}

type ProviderType = 'frame_io' | 'dropbox' | 'google_drive';

interface ProviderConfig {
  id: ProviderType;
  name: string;
  description: string;
  icon: string;
  color: string;
  requiresOAuth: boolean;
}

const PROVIDERS: ProviderConfig[] = [
  {
    id: 'frame_io',
    name: 'Frame.io',
    description: 'Industry-standard review and collaboration platform',
    icon: '🎬',
    color: 'from-blue-500 to-cyan-500',
    requiresOAuth: true,
  },
  {
    id: 'dropbox',
    name: 'Dropbox',
    description: 'Cloud storage and file sharing',
    icon: '📦',
    color: 'from-blue-600 to-blue-400',
    requiresOAuth: true,
  },
  {
    id: 'google_drive',
    name: 'Google Drive',
    description: 'Google cloud storage',
    icon: '📂',
    color: 'from-green-500 to-yellow-500',
    requiresOAuth: true,
  },
];

export function StorageConnectionDialog({ isOpen, onClose, onConnected }: StorageConnectionDialogProps) {
  const [selectedProvider, setSelectedProvider] = useState<ProviderType | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountEmail, setAccountEmail] = useState('');
  const [existingProviders, setExistingProviders] = useState<storageApi.StorageProvider[]>([]);

  // Load existing provider connections when dialog opens
  useEffect(() => {
    if (isOpen) {
      loadExistingProviders();
    }
  }, [isOpen]);

  async function loadExistingProviders() {
    setIsLoading(true);
    try {
      const result = await storageApi.getProviders();
      if (isApiSuccess(result)) {
        setExistingProviders(result.data);
      }
    } catch (err) {
      console.error('Failed to load storage providers:', err);
    } finally {
      setIsLoading(false);
    }
  }

  const isProviderConnected = (providerType: ProviderType) => {
    return existingProviders.some(p => p.type === providerType && p.isConnected);
  };

  const handleConnect = async () => {
    if (!selectedProvider) return;
    
    setIsConnecting(true);
    
    try {
      const providerConfig = PROVIDERS.find(p => p.id === selectedProvider);
      const displayName = accountName || `${providerConfig?.name} Account`;

      const result = await storageApi.createProvider({
        name: displayName,
        type: selectedProvider,
        credentials: {
          email: accountEmail || `user@${selectedProvider}`,
        },
      });

      if (isApiSuccess(result)) {
        toast.success(`Connected to ${providerConfig?.name}!`, {
          description: `Syncing files from ${accountEmail || selectedProvider}`,
        });

        // Refresh the provider list
        await loadExistingProviders();

        if (onConnected) {
          onConnected(result.data);
        }

        handleClose();
      } else {
        toast.error('Connection failed', {
          description: result.error?.message || 'Unknown error',
        });
      }
    } catch (error) {
      toast.error('Connection failed', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleClose = () => {
    setSelectedProvider(null);
    setAccountName('');
    setAccountEmail('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Cloud className="w-5 h-5" />
            Connect Storage Provider
          </DialogTitle>
          <DialogDescription>
            Link your external storage to manage and version control your media assets
          </DialogDescription>
        </DialogHeader>

        {!selectedProvider ? (
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                <span className="ml-2 text-sm text-muted-foreground">Loading providers...</span>
              </div>
            ) : (
              <div className="grid gap-4">
                {PROVIDERS.map(provider => {
                  const isConnected = isProviderConnected(provider.id);
                  
                  return (
                    <Card 
                      key={provider.id}
                      className={`p-4 cursor-pointer transition-all hover:shadow-md ${
                        isConnected ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : ''
                      }`}
                      onClick={() => !isConnected && setSelectedProvider(provider.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-4 flex-1">
                          <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${provider.color} flex items-center justify-center text-2xl`}>
                            {provider.icon}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-semibold">{provider.name}</h3>
                              {isConnected && (
                                <Badge variant="outline" className="gap-1 border-green-500 text-green-700">
                                  <Check className="w-3 h-3" />
                                  Connected
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {provider.description}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant={isConnected ? "outline" : "default"}
                          size="sm"
                          disabled={isConnected}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProvider(provider.id);
                          }}
                        >
                          {isConnected ? 'Connected' : 'Connect'}
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}

            <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                    Secure Connection
                  </p>
                  <p className="text-blue-800 dark:text-blue-200">
                    PostFlow uses industry-standard OAuth 2.0 for secure authentication. 
                    We never store your passwords and you can revoke access at any time.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Provider Header */}
            <div className="flex items-center justify-between p-4 bg-accent/50 rounded-lg">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${
                  PROVIDERS.find(p => p.id === selectedProvider)?.color
                } flex items-center justify-center text-xl`}>
                  {PROVIDERS.find(p => p.id === selectedProvider)?.icon}
                </div>
                <div>
                  <h3 className="font-semibold">
                    {PROVIDERS.find(p => p.id === selectedProvider)?.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    Connecting your account
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSelectedProvider(null)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>

            {/* OAuth Connection Form */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="accountName">Account Name</Label>
                <Input
                  id="accountName"
                  placeholder="My Production Account"
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="accountEmail">Email</Label>
                <Input
                  id="accountEmail"
                  type="email"
                  placeholder={`user@${selectedProvider?.replace('_', '')}`}
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                />
              </div>

              <Card className="p-4 bg-amber-50 dark:bg-amber-950/30 border-amber-200">
                <div className="flex gap-3">
                  <ExternalLink className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-amber-900 dark:text-amber-100 mb-1">
                      Production Note
                    </p>
                    <p className="text-amber-800 dark:text-amber-200">
                      In production, clicking "Authorize" will redirect you to {PROVIDERS.find(p => p.id === selectedProvider)?.name}'s 
                      authorization page. For this demo, enter any account details.
                    </p>
                  </div>
                </div>
              </Card>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setSelectedProvider(null)}
                className="flex-1"
                disabled={isConnecting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConnect}
                className="flex-1 gap-2"
                disabled={isConnecting || !accountEmail}
              >
                {isConnecting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Authorize & Connect
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

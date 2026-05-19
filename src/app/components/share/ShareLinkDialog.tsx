import { useState, useEffect } from 'react';
import { 
  Link as LinkIcon, 
  Copy, 
  Check,
  Eye,
  MessageSquare,
  Download,
  Calendar,
  Lock,
  Mail,
  AlertCircle,
  ExternalLink,
  QrCode,
  Settings,
  Activity,
  Users,
  X,
  Shield,
  Clock,
  Droplet,
} from 'lucide-react';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Checkbox } from '../ui/checkbox';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { toast } from 'sonner@2.0.3';
import { useAuth } from '../../contexts/AuthContext';
import { useAppStore } from '../../hooks/useAppStore';
import type { ShareLink, ShareLinkPermissions, ShareLinkAnalytics } from '../../types/shareLink.types';

interface ShareLinkDialogProps {
  isOpen: boolean;
  onClose: () => void;
  versionId: string;
  versionName: string;
  projectId: string;
  projectName: string;
}

type ExpirationOption = 'never' | '24h' | '7d' | '30d' | 'custom';

export function ShareLinkDialog({ 
  isOpen, 
  onClose, 
  versionId,
  versionName,
  projectId,
  projectName,
}: ShareLinkDialogProps) {
  const { user } = useAuth();
  const { reads, actions } = useAppStore('shareLinks');
  const [activeTab, setActiveTab] = useState<'create' | 'manage'>('create');
  const [existingLinks, setExistingLinks] = useState<ShareLink[]>([]);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);
  const [showQRCode, setShowQRCode] = useState<string | null>(null);
  
  // Create link form state
  const [permissions, setPermissions] = useState<ShareLinkPermissions>({
    canView: true,
    canComment: false,
    canDownload: false,
  });
  const [expiration, setExpiration] = useState<ExpirationOption>('never');
  const [customExpirationDate, setCustomExpirationDate] = useState('');
  const [password, setPassword] = useState('');
  const [requireEmail, setRequireEmail] = useState(false);
  const [allowedEmails, setAllowedEmails] = useState('');
  const [allowedDomains, setAllowedDomains] = useState('');
  const [notifyOnView, setNotifyOnView] = useState(false);
  const [watermark, setWatermark] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [createdLink, setCreatedLink] = useState<ShareLink | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadExistingLinks();
    }
  }, [isOpen, versionId]);

  const loadExistingLinks = () => {
    const links = reads.getShareLinksForVersion(versionId);
    setExistingLinks(links);
  };

  const getExpirationHours = (): number | undefined => {
    switch (expiration) {
      case '24h': return 24;
      case '7d': return 24 * 7;
      case '30d': return 24 * 30;
      case 'custom':
        if (customExpirationDate) {
          const customDate = new Date(customExpirationDate);
          const now = new Date();
          return Math.ceil((customDate.getTime() - now.getTime()) / (1000 * 60 * 60));
        }
        return undefined;
      default: return undefined;
    }
  };

  const handleCreateLink = async () => {
    if (!user) return;
    
    setIsCreating(true);
    
    try {
      const expiresIn = getExpirationHours();
      const emailList = allowedEmails
        .split(',')
        .map(e => e.trim())
        .filter(e => e.length > 0);
      
      const result = await actions.createShareLink(
        {
          versionId,
          permissions,
          expiresIn,
          password: password || undefined,
          requireEmail,
          allowedEmails: emailList.length > 0 ? emailList : undefined,
          allowedDomains: allowedDomains ? allowedDomains.split(',').map(d => d.trim()) : undefined,
          notifyOnView,
          watermark,
        },
        user.name
      );
      
      if (result.success) {
        setCreatedLink(result.data);
        loadExistingLinks();
        
        toast.success('Share link created!', {
          description: 'Link is ready to share',
        });
        
        // Switch to manage tab to show the new link
        setTimeout(() => {
          setActiveTab('manage');
        }, 1000);
      } else {
        toast.error('Failed to create link', {
          description: !result.success && result.error ? result.error.message : 'Unknown error',
        });
      }
    } catch (error) {
      toast.error('Failed to create link', {
        description: error instanceof Error ? error.message : 'Unknown error',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleCopyLink = async (link: ShareLink) => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopiedLinkId(link.id);
      toast.success('Link copied to clipboard!');
      setTimeout(() => {
        setCopiedLinkId(null);
      }, 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  };

  const handleRevokeLink = async (linkId: string) => {
    const result = await actions.revokeShareLink(linkId);
    
    if (result.success) {
      loadExistingLinks();
      toast.success('Link revoked successfully');
    } else {
      toast.error('Failed to revoke link');
    }
  };

  const handleShowQRCode = (linkId: string) => {
    setShowQRCode(showQRCode === linkId ? null : linkId);
  };

  const resetForm = () => {
    setPermissions({ canView: true, canComment: false, canDownload: false });
    setExpiration('never');
    setCustomExpirationDate('');
    setPassword('');
    setRequireEmail(false);
    setAllowedEmails('');
    setAllowedDomains('');
    setNotifyOnView(false);
    setWatermark(true);
    setCreatedLink(null);
  };

  const hasSecurityOptions = password || requireEmail || allowedEmails || allowedDomains || watermark;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        resetForm();
        onClose();
      }
    }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <LinkIcon className="w-5 h-5" />
            Share {versionName}
          </DialogTitle>
          <DialogDescription>
            Create a secure link to share this version with clients, collaborators, or stakeholders
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="create" className="gap-2">
              <LinkIcon className="w-4 h-4" />
              Create Link
            </TabsTrigger>
            <TabsTrigger value="manage" className="gap-2">
              <Settings className="w-4 h-4" />
              Manage Links ({existingLinks.length})
            </TabsTrigger>
          </TabsList>

          <ScrollArea className="flex-1 mt-4">
            {/* Create Link Tab */}
            <TabsContent value="create" className="space-y-6 mt-0 pr-4">
              {/* Permissions Section */}
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold mb-1">Permissions</h3>
                  <p className="text-sm text-muted-foreground">Control what people can do with this link</p>
                </div>

                <Card className="divide-y">
                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                        <Eye className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="font-medium">View</div>
                        <div className="text-sm text-muted-foreground">Watch the video and see timeline</div>
                      </div>
                    </div>
                    <Checkbox 
                      checked={permissions.canView} 
                      onCheckedChange={(checked) => 
                        setPermissions(prev => ({ ...prev, canView: checked as boolean }))
                      }
                      disabled
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                        <MessageSquare className="w-5 h-5 text-green-600" />
                      </div>
                      <div>
                        <div className="font-medium">Comment</div>
                        <div className="text-sm text-muted-foreground">Add comments and feedback with timecodes</div>
                      </div>
                    </div>
                    <Checkbox 
                      checked={permissions.canComment} 
                      onCheckedChange={(checked) => 
                        setPermissions(prev => ({ ...prev, canComment: checked as boolean }))
                      }
                    />
                  </div>

                  <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                        <Download className="w-5 h-5 text-purple-600" />
                      </div>
                      <div>
                        <div className="font-medium">Download</div>
                        <div className="text-sm text-muted-foreground">Download the video file</div>
                      </div>
                    </div>
                    <Checkbox 
                      checked={permissions.canDownload} 
                      onCheckedChange={(checked) => 
                        setPermissions(prev => ({ ...prev, canDownload: checked as boolean }))
                      }
                    />
                  </div>
                </Card>
              </div>

              <Separator />

              {/* Expiration Section */}
              <div className="space-y-4">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">Link Expiration</h3>
                    <p className="text-sm text-muted-foreground">Set when this link should stop working</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'never' as ExpirationOption, label: 'Never expires' },
                    { value: '24h' as ExpirationOption, label: '24 hours' },
                    { value: '7d' as ExpirationOption, label: '7 days' },
                    { value: '30d' as ExpirationOption, label: '30 days' },
                  ].map(option => (
                    <Button
                      key={option.value}
                      variant={expiration === option.value ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setExpiration(option.value)}
                      className="justify-start"
                    >
                      {option.label}
                    </Button>
                  ))}
                </div>

                <Button
                  variant={expiration === 'custom' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setExpiration('custom')}
                  className="w-full justify-start"
                >
                  <Clock className="w-4 h-4 mr-2" />
                  Custom date
                </Button>

                {expiration === 'custom' && (
                  <Input
                    type="datetime-local"
                    value={customExpirationDate}
                    onChange={(e) => setCustomExpirationDate(e.target.value)}
                    min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
                  />
                )}
              </div>

              <Separator />

              {/* Security Section */}
              <div className="space-y-4">
                <div className="flex items-start gap-2">
                  <Shield className="w-4 h-4 text-muted-foreground mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold mb-1">Security Options</h3>
                    <p className="text-sm text-muted-foreground">Add extra protection to your shared link</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="password" className="cursor-pointer">Require password</Label>
                    </div>
                    <Checkbox 
                      id="password"
                      checked={!!password} 
                      onCheckedChange={(checked) => {
                        if (!checked) setPassword('');
                      }}
                    />
                  </div>

                  {(password !== '' || password === '') && password !== undefined && (
                    <Input
                      type="password"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  )}

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="requireEmail" className="cursor-pointer">Require email to view</Label>
                    </div>
                    <Checkbox 
                      id="requireEmail"
                      checked={requireEmail} 
                      onCheckedChange={(checked) => setRequireEmail(checked as boolean)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="allowedEmails" className="cursor-pointer">Restrict to specific emails</Label>
                    </div>
                    <Checkbox 
                      id="allowedEmailsCheck"
                      checked={!!allowedEmails} 
                      onCheckedChange={(checked) => {
                        if (!checked) setAllowedEmails('');
                      }}
                    />
                  </div>

                  {allowedEmails !== '' && (
                    <Input
                      id="allowedEmails"
                      placeholder="email@example.com, another@example.com"
                      value={allowedEmails}
                      onChange={(e) => setAllowedEmails(e.target.value)}
                    />
                  )}

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Shield className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="allowedDomains" className="cursor-pointer">Restrict to email domains</Label>
                    </div>
                    <Checkbox 
                      id="allowedDomainsCheck"
                      checked={!!allowedDomains} 
                      onCheckedChange={(checked) => {
                        if (!checked) setAllowedDomains('');
                      }}
                    />
                  </div>

                  {allowedDomains !== '' && (
                    <Input
                      id="allowedDomains"
                      placeholder="studio.com, agency.co"
                      value={allowedDomains}
                      onChange={(e) => setAllowedDomains(e.target.value)}
                    />
                  )}

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Droplet className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="watermark" className="cursor-pointer">Add watermark</Label>
                    </div>
                    <Checkbox 
                      id="watermark"
                      checked={watermark} 
                      onCheckedChange={(checked) => setWatermark(checked as boolean)}
                    />
                  </div>

                  <div className="flex items-center justify-between p-3 rounded-lg bg-accent/30">
                    <div className="flex items-center gap-2">
                      <Activity className="w-4 h-4 text-muted-foreground" />
                      <Label htmlFor="notify" className="cursor-pointer">Notify me when viewed</Label>
                    </div>
                    <Checkbox 
                      id="notify"
                      checked={notifyOnView} 
                      onCheckedChange={(checked) => setNotifyOnView(checked as boolean)}
                    />
                  </div>
                </div>
              </div>

              {/* Summary */}
              {(permissions.canComment || permissions.canDownload || hasSecurityOptions) && (
                <Card className="p-4 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800">
                  <div className="flex gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 text-sm">
                      <div className="font-semibold text-blue-900 dark:text-blue-100 mb-2">
                        Link Summary
                      </div>
                      <ul className="space-y-1 text-blue-800 dark:text-blue-200">
                        {permissions.canComment && <li>• People can add comments with timecodes</li>}
                        {permissions.canDownload && <li>• People can download the video file</li>}
                        {password && <li>• Protected with password</li>}
                        {requireEmail && <li>• Requires email to access</li>}
                        {allowedEmails && <li>• Restricted to specific email addresses</li>}
                        {allowedDomains && <li>• Restricted to specific email domains</li>}
                        {watermark && <li>• Video will show watermark</li>}
                        {notifyOnView && <li>• You'll receive notifications when viewed</li>}
                        {expiration !== 'never' && <li>• Link expires automatically</li>}
                      </ul>
                    </div>
                  </div>
                </Card>
              )}

              {/* Create Button */}
              <Button 
                onClick={handleCreateLink}
                disabled={isCreating || !permissions.canView}
                className="w-full gap-2"
                size="lg"
              >
                {isCreating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Creating link...
                  </>
                ) : (
                  <>
                    <LinkIcon className="w-4 h-4" />
                    Create Share Link
                  </>
                )}
              </Button>
            </TabsContent>

            {/* Manage Links Tab */}
            <TabsContent value="manage" className="space-y-4 mt-0 pr-4">
              {existingLinks.length === 0 ? (
                <Card className="p-8 text-center">
                  <LinkIcon className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                  <h3 className="font-semibold mb-1">No shared links yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create your first share link to collaborate with others
                  </p>
                  <Button onClick={() => setActiveTab('create')} size="sm">
                    Create Link
                  </Button>
                </Card>
              ) : (
                existingLinks.map(link => {
                  const isCopied = copiedLinkId === link.id;
                  const isExpired = link.expiresAt && new Date() > link.expiresAt;
                  const analytics = reads.getShareLinkAnalytics(link.id);
                  
                  return (
                    <Card key={link.id} className={`p-4 ${isExpired ? 'opacity-60' : ''}`}>
                      <div className="space-y-4">
                        {/* Header */}
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="font-semibold">{link.versionName}</h4>
                              {isExpired && (
                                <Badge variant="destructive" className="text-xs">Expired</Badge>
                              )}
                              {!link.isActive && (
                                <Badge variant="secondary" className="text-xs">Revoked</Badge>
                              )}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              Created {format(link.createdAt, 'MMM dd, yyyy')} by {link.createdBy}
                            </div>
                          </div>
                        </div>

                        {/* Permissions */}
                        <div className="flex flex-wrap gap-2">
                          {link.permissions.canView && (
                            <Badge variant="outline" className="gap-1">
                              <Eye className="w-3 h-3" />
                              View
                            </Badge>
                          )}
                          {link.permissions.canComment && (
                            <Badge variant="outline" className="gap-1">
                              <MessageSquare className="w-3 h-3" />
                              Comment
                            </Badge>
                          )}
                          {link.permissions.canDownload && (
                            <Badge variant="outline" className="gap-1">
                              <Download className="w-3 h-3" />
                              Download
                            </Badge>
                          )}
                          {link.password && (
                            <Badge variant="outline" className="gap-1">
                              <Lock className="w-3 h-3" />
                              Password
                            </Badge>
                          )}
                          {link.watermark && (
                            <Badge variant="outline" className="gap-1">
                              <Droplet className="w-3 h-3" />
                              Watermark
                            </Badge>
                          )}
                        </div>

                        {/* Analytics */}
                        <div className="grid grid-cols-3 gap-4 p-3 rounded-lg bg-accent/50">
                          <div className="text-center">
                            <div className="text-lg font-bold">{analytics.viewCount}</div>
                            <div className="text-xs text-muted-foreground">Views</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold">{analytics.commentCount}</div>
                            <div className="text-xs text-muted-foreground">Comments</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-bold">{analytics.uniqueViewers}</div>
                            <div className="text-xs text-muted-foreground">Viewers</div>
                          </div>
                        </div>

                        {/* Expiration info */}
                        {link.expiresAt && (
                          <div className="text-sm text-muted-foreground flex items-center gap-2">
                            <Clock className="w-4 h-4" />
                            {isExpired 
                              ? `Expired ${format(link.expiresAt, 'MMM dd, yyyy')}`
                              : `Expires ${format(link.expiresAt, 'MMM dd, yyyy')}`
                            }
                          </div>
                        )}

                        {/* URL Display */}
                        <div className="flex items-center gap-2 p-2 rounded-lg bg-accent/50 font-mono text-sm">
                          <LinkIcon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                          <div className="flex-1 truncate">{link.shortUrl || link.url}</div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleCopyLink(link)}
                            className="flex-1 gap-2"
                            disabled={!link.isActive || isExpired}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-4 h-4" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="w-4 h-4" />
                                Copy Link
                              </>
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleShowQRCode(link.id)}
                            disabled={!link.isActive || isExpired}
                          >
                            <QrCode className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(link.url, '_blank')}
                            disabled={!link.isActive || isExpired}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRevokeLink(link.id)}
                            disabled={!link.isActive}
                          >
                            <X className="w-4 h-4" />
                          </Button>
                        </div>

                        {/* QR Code */}
                        {showQRCode === link.id && (
                          <div className="p-4 bg-white dark:bg-slate-900 rounded-lg text-center">
                            <img 
                              src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(link.url)}`} 
                              alt="QR Code" 
                              className="w-48 h-48 mx-auto mb-2"
                            />
                            <p className="text-sm text-muted-foreground">Scan to open link</p>
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })
              )}
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
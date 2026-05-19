import React, { useState } from 'react';
import { Bell, BellOff, BellRing, Users, User, Shield, LogOut, Trash2 } from 'lucide-react';
import { Chat, NotificationPreference } from '../../types/messaging.types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui/dialog';
import { Button } from '../ui/button';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

interface ChatSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chat: Chat;
  currentUserId: string;
  onUpdate: (chat: Chat) => void;
  onLeave: () => void;
}

export function ChatSettingsDialog({ 
  open, 
  onOpenChange, 
  chat, 
  currentUserId,
  onUpdate,
  onLeave
}: ChatSettingsDialogProps) {
  const currentUserMember = chat.members.find(m => m.userId === currentUserId);
  const [notificationPref, setNotificationPref] = useState<NotificationPreference>(
    currentUserMember?.notificationPreference || 'all'
  );
  const [isMuted, setIsMuted] = useState(currentUserMember?.isMuted || false);

  const handleSaveNotifications = () => {
    const updatedChat: Chat = {
      ...chat,
      members: chat.members.map(m => 
        m.userId === currentUserId
          ? { ...m, notificationPreference: notificationPref, isMuted }
          : m
      ),
    };
    onUpdate(updatedChat);
    onOpenChange(false);
  };

  const isAdmin = currentUserMember?.role === 'admin';
  const otherMembers = chat.members.filter(m => m.userId !== currentUserId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Chat Settings</DialogTitle>
          <DialogDescription>{chat.name}</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Chat Info */}
          <div>
            <h3 className="text-sm font-medium mb-3">Chat Information</h3>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Type</span>
                <Badge variant="outline">
                  {chat.type === 'direct' ? 'Direct Message' : 'Group Chat'}
                </Badge>
              </div>
              {chat.description && (
                <div>
                  <span className="text-muted-foreground block mb-1">Description</span>
                  <p className="text-foreground">{chat.description}</p>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Members</span>
                <span className="font-medium">{chat.members.length}</span>
              </div>
            </div>
          </div>

          <Separator />

          {/* Notification Settings */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Bell className="w-4 h-4" />
              <h3 className="text-sm font-medium">Notification Preferences</h3>
            </div>
            
            <div className="space-y-4">
              {/* Mute Toggle */}
              <div className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div className="flex items-center gap-3">
                  {isMuted ? (
                    <BellOff className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <Bell className="w-5 h-5 text-primary" />
                  )}
                  <div>
                    <p className="font-medium">Mute Chat</p>
                    <p className="text-xs text-muted-foreground">
                      Stop receiving all notifications from this chat
                    </p>
                  </div>
                </div>
                <Button
                  variant={isMuted ? "default" : "outline"}
                  size="sm"
                  onClick={() => setIsMuted(!isMuted)}
                >
                  {isMuted ? 'Unmute' : 'Mute'}
                </Button>
              </div>

              {/* Notification Level */}
              {!isMuted && (
                <div className="space-y-3">
                  <Label>When should you be notified?</Label>
                  <RadioGroup value={notificationPref} onValueChange={(v) => setNotificationPref(v as NotificationPreference)}>
                    <div className="flex items-start gap-3 p-3 border border-border rounded-lg hover:bg-accent transition-colors cursor-pointer">
                      <RadioGroupItem value="all" id="notif-all" className="mt-0.5" />
                      <div className="flex-1">
                        <Label htmlFor="notif-all" className="cursor-pointer font-medium">
                          All Messages
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Get notified for every message in this chat
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 border border-border rounded-lg hover:bg-accent transition-colors cursor-pointer">
                      <RadioGroupItem value="mentions" id="notif-mentions" className="mt-0.5" />
                      <div className="flex-1">
                        <Label htmlFor="notif-mentions" className="cursor-pointer font-medium">
                          Mentions Only
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Only get notified when someone mentions you with @name
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3 border border-border rounded-lg hover:bg-accent transition-colors cursor-pointer">
                      <RadioGroupItem value="none" id="notif-none" className="mt-0.5" />
                      <div className="flex-1">
                        <Label htmlFor="notif-none" className="cursor-pointer font-medium">
                          Nothing
                        </Label>
                        <p className="text-xs text-muted-foreground mt-1">
                          Don't get any notifications (chat remains unmuted in the list)
                        </p>
                      </div>
                    </div>
                  </RadioGroup>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Members List */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Users className="w-4 h-4" />
              <h3 className="text-sm font-medium">Members ({chat.members.length})</h3>
            </div>
            
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {chat.members.map(member => (
                <div key={member.userId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent">
                  <div className="w-8 h-8 rounded-full overflow-hidden bg-accent flex items-center justify-center flex-shrink-0">
                    {member.userAvatar ? (
                      <img src={member.userAvatar} alt={member.userName} className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-muted-foreground" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">
                      {member.userName}
                      {member.userId === currentUserId && (
                        <span className="text-muted-foreground ml-1">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{member.userRole}</p>
                  </div>
                  {member.role === 'admin' && (
                    <Badge variant="outline" className="text-xs">
                      <Shield className="w-3 h-3 mr-1" />
                      Admin
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Danger Zone */}
          <div>
            <h3 className="text-sm font-medium text-destructive mb-3">Danger Zone</h3>
            <Button 
              variant="outline" 
              className="w-full justify-start text-destructive border-destructive hover:bg-destructive hover:text-destructive-foreground"
              onClick={() => {
                onLeave();
                onOpenChange(false);
              }}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Leave Chat
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 pt-4 border-t border-border">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSaveNotifications}>
            Save Settings
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

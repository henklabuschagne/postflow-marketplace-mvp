import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { Button } from './ui/button';
import { User, Mail, Shield, Building2, Image as ImageIcon, Save } from 'lucide-react';

interface ProfileSettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ProfileSettings({ isOpen, onClose }: ProfileSettingsProps) {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [avatar, setAvatar] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user || !isOpen) return;
    setName(user.name || '');
    setAvatar(user.avatar || '');
  }, [user, isOpen]);

  if (!user) return null;

  const hasChanges = name.trim() !== user.name || avatar.trim() !== (user.avatar || '');

  const handleSave = async () => {
    if (!hasChanges) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        avatar: avatar.trim(),
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
            Profile Settings
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="flex items-center gap-4">
            {avatar ? (
              <img
                src={avatar}
                alt={name || user.name}
                className="w-16 h-16 rounded-full border-2 border-border object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white flex items-center justify-center text-xl font-semibold">
                {(name || user.name).charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-lg font-semibold truncate">{name || user.name}</h3>
              <Badge variant="secondary">{user.role}</Badge>
              <p className="text-xs text-muted-foreground mt-1">
                Mock profile changes are saved in this browser only.
              </p>
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="profile-name" className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Display name
              </Label>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="profile-avatar" className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4" />
                Avatar URL
              </Label>
              <Input
                id="profile-avatar"
                value={avatar}
                onChange={(event) => setAvatar(event.target.value)}
                placeholder="https://..."
                disabled={isSaving}
              />
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-muted-foreground">
                <Mail className="w-4 h-4" />
                Email
              </Label>
              <Input value={user.email} readOnly className="bg-muted" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-muted-foreground">
                  <Shield className="w-4 h-4" />
                  Role
                </Label>
                <Input value={user.role} readOnly className="bg-muted" />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-muted-foreground">
                  <Building2 className="w-4 h-4" />
                  Organization
                </Label>
                <Input value={user.organizationId} readOnly className="bg-muted" />
              </div>
            </div>
          </div>

          <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">
            Email, role, and organization are fixed in mock mode so demo login and RBAC remain predictable.
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose} disabled={isSaving}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={isSaving || !name.trim()} className="gap-2">
              <Save className="w-4 h-4" />
              {isSaving ? 'Saving...' : 'Save profile'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

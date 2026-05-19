import { ReactNode, useState, useRef, useEffect } from 'react';
import { LogOut, User, ChevronDown, Search, Command, Menu } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { NotificationBell } from '../notifications/NotificationBell';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { allOrganizations } from '../../lib/multiOrgMockData';
import { ProfileSettings } from '../ProfileSettings';
import { usePermissions } from '../../hooks/usePermissions';

interface TopBarProps {
  title?: ReactNode;
  selectedOrgId?: string;
  onOrgChange?: (orgId: string) => void;
  showOrgSelector?: boolean;
  onOpenSearch?: () => void;
  currentView?: string;
  onViewChange?: (view: string) => void;
  showMainMenu?: boolean;
}

export function TopBar({ 
  title, 
  selectedOrgId, 
  onOrgChange, 
  showOrgSelector = true,
  onOpenSearch,
  currentView,
  onViewChange,
  showMainMenu = false,
}: TopBarProps) {
  const { user, logout } = useAuth();
  const { permissions, role } = usePermissions();
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu on outside click
  useEffect(() => {
    if (!userMenuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [userMenuOpen]);

  if (!user) return null;

  return (
    <div className="h-16 border-b border-border bg-card flex items-center justify-between px-6 sticky top-0 z-[100] shadow-sm">
      {/* Left side - Title or Logo */}
      <div className="flex items-center gap-4">
        {title ? (
          <div className="flex items-center gap-2">{title}</div>
        ) : (
          <>
            <div className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              PostFlow
            </div>
            <div className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${
              user.role === 'SuperAdmin' 
                ? 'text-purple-600 bg-purple-500/10 border-purple-500/20' 
                : 'text-muted-foreground bg-primary/10 border-primary/20'
            }`}>
              {user.role === 'SuperAdmin' ? '⚡ ' + user.role : user.role}
            </div>
          </>
        )}
      </div>

      {/* Right side - Controls */}
      <div className="flex items-center gap-3 relative z-[110] pointer-events-auto">
        {/* Main Navigation Menu (Burger Menu) */}
        {showMainMenu && onViewChange && role !== 'Client' && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="pointer-events-auto">
                <Menu className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 max-h-[80vh] overflow-y-auto">
              <DropdownMenuLabel>Navigation</DropdownMenuLabel>
              <DropdownMenuSeparator />
              
              {permissions.canAccessDashboard && (
                <DropdownMenuItem onClick={() => onViewChange('projects')}>
                  📁 Projects
                </DropdownMenuItem>
              )}
              
              {permissions.canAccessNotifications && (
                <DropdownMenuItem onClick={() => onViewChange('notifications')}>
                  🔔 Notifications
                </DropdownMenuItem>
              )}
              
              {permissions.canAccessActivity && (
                <DropdownMenuItem onClick={() => onViewChange('activity')}>
                  📊 Activity Feed
                </DropdownMenuItem>
              )}
              
              {permissions.canViewStorage && (
                <DropdownMenuItem onClick={() => onViewChange('storage')}>
                  💾 Storage
                </DropdownMenuItem>
              )}
              
              {permissions.canApproveContent && (
                <DropdownMenuItem onClick={() => onViewChange('approvals')}>
                  ✅ Approvals
                </DropdownMenuItem>
              )}
              
              {permissions.canAccessTeamManagement && (
                <DropdownMenuItem onClick={() => onViewChange('team')}>
                  👥 Teams
                </DropdownMenuItem>
              )}
              
              {permissions.canAccessSettings && (
                <DropdownMenuItem onClick={() => onViewChange('settings')}>
                  ⚙️ Settings
                </DropdownMenuItem>
              )}

              {permissions.canManageBilling && (
                <DropdownMenuItem onClick={() => onViewChange('billing')}>
                  <div className="flex items-center justify-between w-full">
                    <span>💳 Billing</span>
                    <Badge variant="outline" className="ml-2 text-xs">Pro</Badge>
                  </div>
                </DropdownMenuItem>
              )}
              
              {permissions.canViewAnalytics && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onViewChange('analytics')}>
                    📊 Analytics
                  </DropdownMenuItem>
                </>
              )}
              
              {permissions.canAccessPlatformSettings && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="text-xs font-semibold text-purple-600">
                    PLATFORM ADMIN
                  </DropdownMenuLabel>
                </>
              )}
              
              {permissions.canAccessPlatformSettings && (
                <DropdownMenuItem onClick={() => onViewChange('platform-analytics')}>
                  📊 Platform Analytics
                </DropdownMenuItem>
              )}

              {permissions.canAccessPlatformSettings && (
                <DropdownMenuItem onClick={() => onViewChange('pricing-configuration')}>
                  💰 Pricing
                </DropdownMenuItem>
              )}

              {permissions.canAccessPlatformSettings && (
                <DropdownMenuItem onClick={() => onViewChange('platform-settings')}>
                  ⚙️ Platform Settings
                </DropdownMenuItem>
              )}

              {permissions.canManageSystemFeatures && (
                <DropdownMenuItem onClick={() => onViewChange('system-features')}>
                  🎛️ System Features
                </DropdownMenuItem>
              )}

              {permissions.canViewOrganization && (
                <DropdownMenuItem onClick={() => onViewChange('organizations')}>
                  🏢 Organizations
                </DropdownMenuItem>
              )}

              {permissions.canManageAllUsers && (
                <DropdownMenuItem onClick={() => onViewChange('all-users')}>
                  👥 All Users
                </DropdownMenuItem>
              )}

              {permissions.canViewAuditLogs && (
                <DropdownMenuItem onClick={() => onViewChange('audit-logs')}>
                  📋 Audit Logs
                </DropdownMenuItem>
              )}

              {permissions.canViewSystemLogs && (
                <DropdownMenuItem onClick={() => onViewChange('system-logs')}>
                  📝 System Logs
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Search Button */}
        {onOpenSearch && (
          <Button variant="ghost" size="sm" onClick={onOpenSearch}>
            <Search className="w-4 h-4" />
          </Button>
        )}

        {/* Notification Bell */}
        <NotificationBell />

        {/* User Profile — hand-rolled dropdown to avoid Radix Portal crash */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            className="h-9 w-9 rounded-full flex items-center justify-center hover:ring-2 hover:ring-ring/40 transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => setUserMenuOpen(prev => !prev)}
          >
            {user.avatar && user.avatar.startsWith('http') ? (
              <img 
                src={user.avatar} 
                alt={user.name}
                className="w-9 h-9 rounded-full object-cover"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white flex items-center justify-center text-sm font-semibold shadow-md">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </button>

          {userMenuOpen && (
            <>
              <div className="fixed inset-0 z-[199]" onClick={() => setUserMenuOpen(false)} />
              <div className="absolute right-0 top-12 w-56 rounded-md border bg-popover p-1 text-popover-foreground shadow-md z-[200] animate-in fade-in-0 zoom-in-95 slide-in-from-top-2">
                <div className="px-2 py-1.5 flex items-center gap-3">
                  {user.avatar && user.avatar.startsWith('http') ? (
                    <img 
                      src={user.avatar} 
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 text-white flex items-center justify-center text-sm font-semibold shadow-md">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold">{user.name}</span>
                    <span className="text-xs text-muted-foreground font-normal">{user.email}</span>
                  </div>
                </div>
                <div className="-mx-1 my-1 h-px bg-muted" />
                <button
                  className="relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setIsProfileSettingsOpen(true);
                  }}
                >
                  <User className="w-4 h-4 mr-2" />
                  Profile Settings
                </button>
                <div className="-mx-1 my-1 h-px bg-muted" />
                <button
                  className="relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-red-600"
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Profile Settings Modal */}
      <ProfileSettings 
        isOpen={isProfileSettingsOpen} 
        onClose={() => setIsProfileSettingsOpen(false)} 
      />
    </div>
  );
}

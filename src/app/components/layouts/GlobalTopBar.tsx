import { useState, useRef, useEffect, type ElementType } from 'react';
import { ChevronRight, LogOut, User, Settings, Briefcase, LayoutDashboard, Users, ShieldCheck, TrendingUp, Bell, Activity, CheckCircle2, MonitorPlay } from 'lucide-react';
import { Button } from '../ui/button';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationBell } from '../notifications/NotificationBell';
import { ProfileSettings } from '../ProfileSettings';
import { Link, useLocation, useNavigate } from 'react-router';
import { cn } from '../../lib/utils';
import {
  isClientReviewRole,
  isPlatformRole,
  isReadOnlyRole,
  isTalentRole,
  isTenantAdminRole,
  isProjectManagerRole,
} from '../../lib/roleRouting';

export interface GlobalTopBarProps {
  selectedOrgId?: string;
  onOrgChange?: (orgId: string) => void;
  breadcrumbs?: Array<{ label: string; onClick?: () => void }>;
  showBackToProjects?: boolean;
  onBackToProjects?: () => void;
  currentView?: string;
  onViewChange?: (view: string) => void;
  onNavigateToNotifications?: () => void;
  onNavigateToDeliverable?: (projectId: string, deliverableId: string) => void;
  onNavigateToProject?: (projectId: string) => void;
}

export function GlobalTopBar({
  breadcrumbs = [],
  showBackToProjects = false,
  onBackToProjects,
  onViewChange,
  onNavigateToNotifications,
  onNavigateToDeliverable,
  onNavigateToProject,
}: GlobalTopBarProps) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [isProfileSettingsOpen, setIsProfileSettingsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const role = user?.role;
  const isSuperAdmin = isPlatformRole(role);
  const isAdmin = isTenantAdminRole(role);
  const isProducer = isProjectManagerRole(role);
  const isTalent = isTalentRole(role);
  const isViewer = isReadOnlyRole(role);
  const isClient = isClientReviewRole(role);
  const isInvestor = role === 'Investor';

  const navItems: Array<{ name: string; href: string; icon: ElementType }> = [];
  const extraItems: Array<{ name: string; href: string; icon: ElementType }> = [];

  if (isSuperAdmin) {
    navItems.push({ name: 'Platform', href: '/app/platform', icon: Settings });
  } else if (isClient) {
    navItems.push({ name: 'Review', href: '/app/review', icon: MonitorPlay });
    extraItems.push({ name: 'Notifications', href: '/app/notifications', icon: Bell });
    extraItems.push({ name: 'Settings', href: '/app/settings', icon: Settings });
  } else {
    if (isAdmin || isProducer || isTalent) {
      navItems.push({ name: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard });
    }

    navItems.push({ name: isTalent || isViewer ? 'My Projects' : 'Projects', href: '/app/projects', icon: Briefcase });

    if (isAdmin || isProducer) {
      navItems.push({ name: 'Team', href: '/app/teams', icon: Users });
    }

    if (isAdmin || isProducer || isTalent || isViewer) {
      navItems.push({ name: 'Approvals', href: '/app/approvals', icon: CheckCircle2 });
      navItems.push({ name: 'Activity', href: '/app/activity', icon: Activity });
      extraItems.push({ name: 'Notifications', href: '/app/notifications', icon: Bell });
      extraItems.push({ name: 'Settings', href: '/app/settings', icon: Settings });
    }

    if (isAdmin || isProducer) {
      extraItems.push({ name: 'Deals', href: '/app/deal-room', icon: ShieldCheck });
    }

    if (isAdmin || isInvestor) {
      extraItems.push({ name: 'Investments', href: '/app/investor-dashboard', icon: TrendingUp });
    }
  }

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
    <div className="h-16 min-h-16 w-full max-w-full min-w-0 flex-shrink-0 border-b border-border bg-card/80 backdrop-blur-md flex items-center justify-between gap-3 px-3 sm:px-6 sticky top-0 z-50 overflow-visible">
      {/* Left: Logo & Nav Items */}
      <div className="flex items-center gap-4 lg:gap-8 min-w-0 flex-1">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center transition-transform group-hover:scale-105 shadow-sm">
            <span className="text-white text-sm font-bold">P</span>
          </div>
          <span className="text-xl font-bold tracking-tight hidden lg:block bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">PostFlow</span>
        </Link>
        
        <nav className="hidden md:flex items-center gap-1 min-w-0 overflow-x-auto scrollbar-none">
          {navItems.map((item) => (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                location.pathname === item.href
                  ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.name}
            </Link>
          ))}
          {extraItems.length > 0 && (
            <div className="flex items-center gap-1 ml-1 pl-1 border-l">
              {extraItems.map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                    location.pathname === item.href
                      ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  )}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              ))}
            </div>
          )}
        </nav>
      </div>

      {/* Right: Notifications + User Menu */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Breadcrumbs (if present) */}
        {(breadcrumbs.length > 0 || showBackToProjects) && (
          <div className="hidden xl:flex items-center gap-1 text-sm text-muted-foreground mr-4 border-r pr-4">
            {showBackToProjects && onBackToProjects && (
              <Button
                variant="ghost"
                size="sm"
                onClick={onBackToProjects}
                className="gap-1.5 h-7 px-2 text-muted-foreground hover:text-foreground font-bold"
              >
                Projects
              </Button>
            )}

            {breadcrumbs.map((crumb, index) => (
              <div key={index} className="flex items-center gap-1">
                {(index > 0 || showBackToProjects) && <ChevronRight className="w-3.5 h-3.5" />}
                {crumb.onClick ? (
                  <button
                    onClick={crumb.onClick}
                    className="hover:text-foreground transition-colors px-1 font-bold"
                  >
                    {crumb.label}
                  </button>
                ) : (
                  <span className="text-foreground px-1 font-black">{crumb.label}</span>
                )}
              </div>
            ))}
          </div>
        )}
        {/* Notification Bell */}
        <NotificationBell
          onViewAllNotifications={onNavigateToNotifications}
          onNavigateToDeliverable={onNavigateToDeliverable}
          onNavigateToProject={onNavigateToProject}
        />

        {/* User Menu — hand-rolled dropdown */}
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
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center text-sm shadow-sm" style={{ fontWeight: 600 }}>
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
          </button>

          {userMenuOpen && (
            <>
              {/* Invisible backdrop to catch outside clicks on mobile */}
              <div className="fixed inset-0 z-[199]" onClick={() => setUserMenuOpen(false)} />

              {/* Menu card */}
              <div className="absolute right-0 top-12 w-56 rounded-md border bg-popover p-1 text-popover-foreground shadow-md z-[200] animate-in fade-in-0 zoom-in-95 slide-in-from-top-2">
                <div className="px-2 py-1.5">
                  <p className="text-sm" style={{ fontWeight: 500 }}>{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <div className="-mx-1 my-1 h-px bg-muted" />
                <button
                  className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground"
                  onClick={() => {
                    setUserMenuOpen(false);
                    setIsProfileSettingsOpen(true);
                  }}
                >
                  <User className="w-4 h-4 mr-2" />
                  Profile Settings
                </button>
                {!isSuperAdmin && (
                  <button
                    className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground"
                    onClick={() => {
                      setUserMenuOpen(false);
                      if (onViewChange) {
                        onViewChange('settings');
                      } else {
                        navigate('/app/settings');
                      }
                    }}
                  >
                    <Settings className="w-4 h-4 mr-2" />
                    Preferences
                  </button>
                )}
                <div className="-mx-1 my-1 h-px bg-muted" />
                <button
                  className="relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors hover:bg-accent hover:text-accent-foreground text-red-600"
                  onClick={async () => {
                    setUserMenuOpen(false);
                    await logout();
                    navigate('/login', { replace: true });
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Sign Out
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

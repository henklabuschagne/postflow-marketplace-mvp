
import React from 'react';
import { Link, useLocation } from 'react-router';
import { 
  LayoutDashboard, 
  Briefcase, 
  TrendingUp, 
  Users, 
  Settings, 
  Bell, 
  FileText,
  ShieldCheck,
  Search,
  MessageSquare,
  Activity,
  PieChart
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { cn } from '../../lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator
} from '../ui/sidebar';

export function MainSidebar() {
  const { user } = useAuth();
  const location = useLocation();

  const isSuperAdmin = user?.role === 'SuperAdmin';
  const isAdmin = user?.role === 'Admin';
  const isInvestor = user?.role === 'Investor' || isAdmin;

  const menuItems = isSuperAdmin
    ? [{ name: 'Platform', href: '/app/platform', icon: Settings }]
    : [
        { name: 'Dashboard', href: '/app/dashboard', icon: LayoutDashboard },
        { name: 'My Projects', href: '/app/projects', icon: Briefcase },
        { name: 'Talent Network', href: '/talent', icon: Users, isPublic: true },
        { name: 'Marketplace', href: '/marketplace', icon: Search, isPublic: true },
      ];

  const adminItems = [
    { name: 'Deal Room', href: '/app/deal-room', icon: ShieldCheck },
    { name: 'Investor Hub', href: '/app/investor-dashboard', icon: TrendingUp },
    { name: 'Settings', href: '/app/settings', icon: Settings },
  ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 flex items-center px-4 border-b border-border/40">
        <Link to={isSuperAdmin ? '/app/platform' : '/app/dashboard'} className="flex items-center gap-2 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shrink-0">
            <span className="text-white text-sm font-bold">P</span>
          </div>
          <span className="font-bold text-lg group-data-[collapsible=icon]:hidden">PostFlow</span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.name}>
                <SidebarMenuButton
                  asChild
                  isActive={location.pathname === item.href}
                  tooltip={item.name}
                >
                  <Link to={item.href}>
                    <item.icon />
                    <span>{item.name}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>

        {!isSuperAdmin && (isAdmin || isInvestor) && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel>Professional Tools</SidebarGroupLabel>
              <SidebarMenu>
                {adminItems.map((item) => (
                  <SidebarMenuItem key={item.name}>
                    <SidebarMenuButton
                      asChild
                      isActive={location.pathname === item.href}
                      tooltip={item.name}
                    >
                      <Link to={item.href}>
                        <item.icon />
                        <span>{item.name}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </>
        )}

        <SidebarSeparator />
        <SidebarGroup>
          <SidebarGroupLabel>Activity</SidebarGroupLabel>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Notifications">
                <Link to="/app/notifications">
                  <Bell />
                  <span>Notifications</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip="Recent Activity">
                <Link to="/app/activity">
                  <Activity />
                  <span>Audit Logs</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-border/40 group-data-[collapsible=icon]:p-2">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center shrink-0 text-white text-xs font-bold">
            {user?.name?.charAt(0)}
          </div>
          <div className="flex-1 min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="text-sm font-bold truncate">{user?.name}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.role}</p>
          </div>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

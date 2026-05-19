import { createBrowserRouter, Navigate } from "react-router";
import { useAuth } from "./contexts/AuthContext";
import { PublicLayout } from "./components/layouts/PublicLayout";
import { ProtectedLayout } from "./components/layouts/ProtectedLayout";
import { RoleRoute } from "./components/auth/RoleRoute";
import { LandingPage } from "./pages/LandingPage";
import { DashboardPage } from "./pages/DashboardPage";
import { MarketplacePage } from "./pages/MarketplacePage";
import { DiscoveryPage } from "./pages/DiscoveryPage";
import { TalentNetworkPage } from "./pages/TalentNetworkPage";
import { TalentProfilePage } from "./pages/TalentProfilePage";
import { DealRoomPage } from "./pages/DealRoomPage";
import { InvestorDashboardPage } from "./pages/InvestorDashboardPage";
import { DeliverablesPage } from "./pages/DeliverablesPage";
import { DeliverableDetailPage } from "./pages/DeliverableDetailPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TeamsPage } from "./pages/TeamsPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { ApprovalsPage } from "./pages/ApprovalsPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { ActivityPage } from "./pages/ActivityPage";
import { AdminPage } from "./pages/AdminPage";
import { ProjectsPage } from "./pages/ProjectsPage";
import { ClientReviewPage } from "./pages/ClientReviewPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { LoginForm } from "./components/auth/LoginForm";
import { SignUpForm } from "./components/auth/SignUpForm";
import {
  ACTIVITY_ROLES,
  APPROVAL_ROLES,
  CLIENT_REVIEW_ROUTE_ROLES,
  COMMERCIAL_ROLES,
  getDefaultAuthenticatedRoute,
  INVESTMENT_ROLES,
  NOTIFICATION_ROLES,
  PLATFORM_ROUTE_ROLES,
  PROJECT_ACCESS_ROLES,
  SETTINGS_ROLES,
  TEAM_MANAGEMENT_ROLES,
  TENANT_DASHBOARD_ROLES,
} from "./lib/roleRouting";

function AppIndexRedirect() {
  const { user } = useAuth();
  return <Navigate to={getDefaultAuthenticatedRoute(user?.role)} replace />;
}

function LegacyAdminRedirect() {
  const { user } = useAuth();
  const target = user?.role === "SuperAdmin" ? "/app/platform" : getDefaultAuthenticatedRoute(user?.role);
  return <Navigate to={target} replace />;
}

export const router = createBrowserRouter([
  // Public Routes
  {
    path: "/",
    Component: PublicLayout,
    children: [
      { index: true, Component: LandingPage },
      { path: "marketplace", Component: MarketplacePage },
      { path: "discovery", Component: DiscoveryPage },
      { path: "talent", Component: TalentNetworkPage },
      { path: "talent/:talentId", Component: TalentProfilePage },
      { path: "login", Component: LoginForm },
      { path: "signup", Component: SignUpForm },
    ],
  },
  // Protected App Routes
  {
    path: "/app",
    Component: ProtectedLayout,
    children: [
      { index: true, Component: AppIndexRedirect },
      {
        path: "platform",
        element: (
          <RoleRoute allowedRoles={PLATFORM_ROUTE_ROLES}>
            <AdminPage />
          </RoleRoute>
        ),
      },
      { path: "admin", Component: LegacyAdminRedirect },
      {
        path: "dashboard",
        element: (
          <RoleRoute allowedRoles={TENANT_DASHBOARD_ROLES}>
            <DashboardPage />
          </RoleRoute>
        ),
      },
      {
        path: "projects",
        element: (
          <RoleRoute allowedRoles={PROJECT_ACCESS_ROLES}>
            <ProjectsPage />
          </RoleRoute>
        ),
      },
      {
        path: "deal-room",
        element: (
          <RoleRoute allowedRoles={COMMERCIAL_ROLES}>
            <DealRoomPage />
          </RoleRoute>
        ),
      },
      {
        path: "investor-dashboard",
        element: (
          <RoleRoute allowedRoles={INVESTMENT_ROLES}>
            <InvestorDashboardPage />
          </RoleRoute>
        ),
      },
      {
        path: "projects/:projectId",
        element: (
          <RoleRoute allowedRoles={PROJECT_ACCESS_ROLES}>
            <DeliverablesPage />
          </RoleRoute>
        ),
      },
      {
        path: "projects/:projectId/deliverables/:deliverableId",
        element: (
          <RoleRoute allowedRoles={PROJECT_ACCESS_ROLES}>
            <DeliverableDetailPage />
          </RoleRoute>
        ),
      },
      {
        path: "settings",
        element: (
          <RoleRoute allowedRoles={SETTINGS_ROLES}>
            <SettingsPage />
          </RoleRoute>
        ),
      },
      {
        path: "teams",
        element: (
          <RoleRoute allowedRoles={TEAM_MANAGEMENT_ROLES}>
            <TeamsPage />
          </RoleRoute>
        ),
      },
      {
        path: "notifications",
        element: (
          <RoleRoute allowedRoles={NOTIFICATION_ROLES}>
            <NotificationsPage />
          </RoleRoute>
        ),
      },
      {
        path: "approvals",
        element: (
          <RoleRoute allowedRoles={APPROVAL_ROLES}>
            <ApprovalsPage />
          </RoleRoute>
        ),
      },
      {
        path: "analytics",
        element: (
          <RoleRoute allowedRoles={COMMERCIAL_ROLES}>
            <AnalyticsPage />
          </RoleRoute>
        ),
      },
      {
        path: "activity",
        element: (
          <RoleRoute allowedRoles={ACTIVITY_ROLES}>
            <ActivityPage />
          </RoleRoute>
        ),
      },
      {
        path: "review",
        element: (
          <RoleRoute allowedRoles={CLIENT_REVIEW_ROUTE_ROLES}>
            <ClientReviewPage />
          </RoleRoute>
        ),
      },
    ],
  },
  { path: "*", Component: NotFoundPage },
]);

/**
 * Central routing policy for PostFlow.
 *
 * Keep route access decisions here so pages, menus, and redirects do not drift.
 * UI menu visibility is not security by itself; every protected route must also
 * use this policy through RoleRoute.
 */

export const PLATFORM_ROLES = ['SuperAdmin'] as const;
export const TENANT_ADMIN_ROLES = ['Admin'] as const;
export const PROJECT_MANAGER_ROLES = ['Producer'] as const;
export const TALENT_ROLES = [
  'Editor',
  'Colorist',
  'VFX Artist',
  'Sound Designer',
  'Music Composer',
] as const;
export const READ_ONLY_ROLES = ['Viewer'] as const;
export const EXTERNAL_REVIEW_ROLES = ['Client'] as const;
export const INVESTOR_ROLES = ['Investor'] as const;

export type RouteRole =
  | typeof PLATFORM_ROLES[number]
  | typeof TENANT_ADMIN_ROLES[number]
  | typeof PROJECT_MANAGER_ROLES[number]
  | typeof TALENT_ROLES[number]
  | typeof READ_ONLY_ROLES[number]
  | typeof EXTERNAL_REVIEW_ROLES[number]
  | typeof INVESTOR_ROLES[number];

export const PROJECT_ACCESS_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
  ...READ_ONLY_ROLES,
];

// Project mutation means creating/editing project-level structures, not completing
// assigned workflow work. Talent can contribute to assigned deliverables through
// workflow permissions, but should not be treated as project owners here.
export const PROJECT_MUTATION_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
];

export const TENANT_DASHBOARD_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
];

export const TEAM_MANAGEMENT_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
];

export const COMMERCIAL_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
];

export const INVESTMENT_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...INVESTOR_ROLES,
];

export const APPROVAL_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
  ...READ_ONLY_ROLES,
];

export const ACTIVITY_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
  ...READ_ONLY_ROLES,
];

export const NOTIFICATION_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
  ...READ_ONLY_ROLES,
  ...EXTERNAL_REVIEW_ROLES,
];

export const SETTINGS_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
  ...TALENT_ROLES,
  ...READ_ONLY_ROLES,
  ...EXTERNAL_REVIEW_ROLES,
];

export const PLATFORM_ROUTE_ROLES: RouteRole[] = [...PLATFORM_ROLES];
export const CLIENT_REVIEW_ROUTE_ROLES: RouteRole[] = [...EXTERNAL_REVIEW_ROLES];

export const PARTICIPATION_FULL_REGISTER_ROLES: RouteRole[] = [
  ...TENANT_ADMIN_ROLES,
  ...PROJECT_MANAGER_ROLES,
];

export const PARTICIPATION_OWN_RECORD_ROLES: RouteRole[] = [
  ...TALENT_ROLES,
];

export const PARTICIPATION_VISIBLE_ROLES: RouteRole[] = [
  ...PARTICIPATION_FULL_REGISTER_ROLES,
  ...PARTICIPATION_OWN_RECORD_ROLES,
];

export function isRoleAllowed(role: string | null | undefined, allowedRoles: readonly string[]): boolean {
  if (!role) return false;
  return allowedRoles.includes(role);
}

export function isPlatformRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, PLATFORM_ROLES);
}

export function isTenantAdminRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, TENANT_ADMIN_ROLES);
}

export function isProjectManagerRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, PROJECT_MANAGER_ROLES);
}

export function isTalentRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, TALENT_ROLES);
}

export function isReadOnlyRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, READ_ONLY_ROLES);
}

export function isClientReviewRole(role: string | null | undefined): boolean {
  return isRoleAllowed(role, EXTERNAL_REVIEW_ROLES);
}

/**
 * Default landing route after login or after a denied route.
 */
export function getDefaultAuthenticatedRoute(role: string | null | undefined): string {
  if (isPlatformRole(role)) return '/app/platform';
  if (isTenantAdminRole(role)) return '/app/dashboard';
  if (isProjectManagerRole(role) || isTalentRole(role) || isReadOnlyRole(role)) return '/app/projects';
  if (isClientReviewRole(role)) return '/app/review';
  if (isRoleAllowed(role, INVESTOR_ROLES)) return '/app/investor-dashboard';
  return '/app/dashboard';
}

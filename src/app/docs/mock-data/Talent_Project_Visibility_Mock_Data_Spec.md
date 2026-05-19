# Talent / Viewer / Client Project Visibility Mock Data Spec

## Purpose

This change keeps RBAC intact while making the demo project list useful for every non-platform, non-tenant-admin role that needs scoped project visibility.

The goal is **not** to let every role see every project. The goal is that each talent, viewer, and client demo persona has at least one assigned mock project, with varied project counts so each role feels realistic during testing.

## Consensus Rules

- SuperAdmin remains platform-only and receives no project memberships.
- Admin and Producer still inherit organization-level project access from RBAC.
- Talent roles only see projects where they are explicitly assigned.
- Viewer only sees explicitly assigned projects in read-only mode.
- Client only receives scoped review/project assignments; normal project routing remains controlled by the client review route.
- Project visibility is enforced through the permissions engine, not by bypassing route guards or weakening `ProjectsDashboard` filters.

## Mock Store Source of Truth

`ProjectsDashboard` reads project records from:

```txt
src/app/lib/projectHierarchyMockData.ts
```

The RBAC engine now resolves project visibility from the same project source instead of the legacy flat mock project list. This prevents role/project ID drift between:

```txt
project-1 / project-2 / project-3
```

and the older legacy IDs:

```txt
proj-001 / proj-002 / etc.
```

## Assignment Matrix

| User | Role | Assigned Mock Projects |
|---|---|---|
| Alex Kim | Editor | Dark Waters, Night Runner |
| Jordan Lee | VFX Artist | Dark Waters, Night Runner |
| Taylor Reed | VFX Artist | Dark Waters |
| Priya Patel | Colorist | Night Runner, Summer Breeze - Visual Album |
| Ethan Garcia | Colorist | Dark Waters, Summer Breeze - Visual Album |
| Marcus Johnson | Sound Designer | Dark Waters, Night Runner |
| Sophie Anderson | Sound Designer | Summer Breeze - Visual Album |
| Isabella Martinez | Music Composer | Summer Breeze - Visual Album |
| Chris Taylor | Editor | Summer Breeze - Visual Album |
| David Brown | Viewer | Night Runner |
| Emma Wilson | Client | Night Runner |
| Ava Moore | Client | Dark Waters |

## Files Changed

```txt
src/app/types/project.types.ts
src/app/lib/projectHierarchyMockData.ts
src/app/lib/permissionsEngine.ts
src/app/lib/mockData.ts
```

## Implementation Notes

`Project.teamMembers` was added as an optional demo membership property. In production, this should be replaced by a dedicated project-membership endpoint or an API-expanded project response.

The legacy `mockData.ts` project list was also populated with missing memberships for consistency with older mock services, but the active app project dashboard now aligns to `projectHierarchyMockData.ts` through the permissions engine.

## Validation Checklist

Login with these demo accounts and confirm the project list is non-empty where expected:

```txt
editor@postflow.com
colorist@postflow.com
vfx@postflow.com
sound@postflow.com
music@postflow.com
viewer@postflow.com
client@studio.com
```

Also confirm:

```txt
superadmin@postflow.com
```

still does not receive project workspace visibility.

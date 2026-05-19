# Import / Export Checklist

This package intentionally changes only:

- `src/app/components/project/CreateProjectDialog.tsx`
- `src/app/components/dashboard/ProjectsDashboard.tsx`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`

Preserved exports in `projectHierarchyMockData.ts`:

- `mockProjects`
- `mockDeliverables`
- `persistProjectSnapshot`
- `addProject`
- `updateProjectInMock`
- `removeProjectFromMock`
- `resetProjectMockPersistence`
- `getDeliverablesByProjectId`
- `getProjectWithDeliverables`
- `getAllProjectsWithDeliverables`
- `addProjectTeamAccessMember`
- `hydratePersistedProjectTeamAccess`

Added exports:

- `persistDeliverableSnapshot`
- `addDeliverableToMock`
- `updateDeliverableInMock`
- `removeDeliverableFromMock`

Files intentionally not touched:

- `src/app/lib/roleRouting.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`

# Import / Export Checklist

## Files changed

- `src/app/lib/demoAuthPersistence.ts`
- `src/app/lib/marketplaceStaffingMockService.ts`

## New exports

From `demoAuthPersistence.ts`:

- `STAFFED_APPLICANT_DEFAULT_PASSWORD`
- `getOrCreateStaffedApplicantUser`

## Existing exports preserved

From `demoAuthPersistence.ts`:

- `DEMO_AUTH_STORAGE_KEYS`
- `DemoProfileUpdate`
- `normalizeDemoEmail`
- `applyProfileOverride`
- `saveProfileOverride`
- `getRegisteredUserByEmail`
- `getAllRegisteredUsers`
- `createRegisteredUser`
- `assertDemoPassword`

From `marketplaceStaffingMockService.ts`:

- `marketplaceStaffingMockService`
- `StaffingStage`
- `StaffingApplication`
- `StaffingActionResult`

## Shared files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`

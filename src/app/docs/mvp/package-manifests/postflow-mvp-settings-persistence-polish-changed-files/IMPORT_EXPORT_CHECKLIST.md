# Import / Export Checklist

## New exports

`src/app/lib/settingsPersistenceService.ts` exports:

- `SETTINGS_PERSISTENCE_KEYS`
- `PersonalSettings`
- `MockSession`
- `IntegrationRecord`
- `StorageConnection`
- `BillingHistoryRecord`
- `BillingSettings`
- `getDefaultPersonalSettings`
- `getPersonalSettings`
- `savePersonalSettings`
- `getMockSessions`
- `revokeMockSession`
- `getIntegrationRecords`
- `toggleIntegrationRecord`
- `getStorageConnections`
- `toggleStorageConnection`
- `getBillingSettings`
- `saveBillingSettings`
- `addBillingHistory`

## Shared files deliberately not modified

- `roleRouting.ts`
- `projectHierarchyMockData.ts`
- `appStore.ts`
- `ProjectLevelLayout.tsx`
- `ProjectParticipationTab.tsx`

## Expected imports added to SettingsPage

`SettingsPage.tsx` imports the new settings persistence service only. No route/project/deliverable modules are changed.

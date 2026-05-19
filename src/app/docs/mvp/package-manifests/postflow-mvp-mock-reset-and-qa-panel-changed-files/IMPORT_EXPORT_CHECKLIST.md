# Import / Export Checklist

## New exports

`src/app/lib/mockMvpStateService.ts`

- `MOCK_MVP_STORAGE_KEYS`
- `getMockMvpStateEntries`
- `getMockMvpStateSummary`
- `clearMockMvpBridgeState`
- `buildMockMvpStateReport`

`src/app/components/admin/MockMvpQaPanel.tsx`

- `MockMvpQaPanel`

## Shared files touched

`src/app/components/layouts/ProtectedLayout.tsx`

Changes are limited to:

- import `MockMvpQaPanel`
- rename local dev/admin visibility variable to `showDevAdminPanels`
- render `MockMvpQaPanel` beside `DevApiPanel` under the same visibility guard

## Shared files intentionally not touched

- `roleRouting.ts`
- `projectHierarchyMockData.ts`
- `appStore.ts`
- `ProjectLevelLayout.tsx`
- `ProjectParticipationTab.tsx`

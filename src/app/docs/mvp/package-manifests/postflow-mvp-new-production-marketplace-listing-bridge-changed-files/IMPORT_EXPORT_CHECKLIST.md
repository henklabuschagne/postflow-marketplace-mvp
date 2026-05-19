# Import / Export Checklist

## Added exports

- `listProductionMarketplaceListings`
- `publishProductionToMarketplace`
- `getWorkspaceProjectIdForMarketplaceListing`
- `getMarketplaceListingForWorkspaceProject`
- `clearProductionMarketplaceListings`

from:

`src/app/lib/newProductionMarketplaceBridgeService.ts`

## Files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`

## Preserved behaviour

- Existing seeded marketplace projects are still returned.
- Existing seeded marketplace applications are still returned.
- Existing static marketplace-to-workspace mappings still work.
- Generated listing mapping is additive only.

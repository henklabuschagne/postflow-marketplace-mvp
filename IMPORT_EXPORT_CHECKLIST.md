# Import / Export Checklist

## Files changed

- `src/app/pages/MarketplacePage.tsx`
- `src/app/pages/DealRoomPage.tsx`
- `src/app/pages/InvestorDashboardPage.tsx`

## Shared files intentionally not changed

- `src/app/lib/roleRouting.ts`
- `src/app/lib/projectHierarchyMockData.ts`
- `src/app/lib/appStore.ts`
- `src/app/components/layouts/ProjectLevelLayout.tsx`
- `src/app/components/participation/ProjectParticipationTab.tsx`

## New imports added

### DealRoomPage

- `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` from `../components/ui/dialog`
- `toast` from `sonner`
- `MarketplaceApplicationPipeline` from `../components/commercial/MarketplaceApplicationFlow`

### InvestorDashboardPage

- `Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle` from `../components/ui/dialog`
- `toast` from `sonner`

## Removed import

### MarketplacePage

- Removed `MarketplaceApplicationPipeline` from public Marketplace imports.

## Syntax check

The changed TSX files were checked with TypeScript `transpileModule` for syntax-level errors.

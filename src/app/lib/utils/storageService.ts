import type {
  StorageAsset,
  StorageConnection,
  StorageProvider,
  AssetTag,
  AssetLinkage,
  UploadProgress,
  LinkAssetRequest,
  BulkTagRequest,
  StorageSearchFilters,
  StorageStats,
} from '../../types/storage.types';
import { 
  mockStorageAssets, 
  mockAssetTags, 
  mockAssetLinkages 
} from '../storageMockData';

/**
 * Storage Service
 * Manages external storage connections, asset linking, and version integration
 */

const STORAGE_CONNECTIONS_KEY = 'postflow_storage_connections';
const STORAGE_ASSETS_KEY = 'postflow_storage_assets';
const ASSET_TAGS_KEY = 'postflow_asset_tags';
const ASSET_LINKAGES_KEY = 'postflow_asset_linkages';

// ============================================================================
// Storage Connections
// ============================================================================

export function getStorageConnections(): StorageConnection[] {
  if (typeof window === 'undefined') return [];
  
  try {
    const data = localStorage.getItem(STORAGE_CONNECTIONS_KEY);
    if (!data) return [];
    
    const connections = JSON.parse(data);
    return connections.map((conn: any) => ({
      ...conn,
      connectedAt: new Date(conn.connectedAt),
      lastSyncedAt: conn.lastSyncedAt ? new Date(conn.lastSyncedAt) : undefined,
    }));
  } catch (error) {
    console.error('Failed to load storage connections:', error);
    return [];
  }
}

export function connectStorageProvider(
  provider: StorageProvider,
  accountName: string,
  accountEmail: string,
  accessToken?: string
): StorageConnection {
  const connection: StorageConnection = {
    id: `conn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    provider,
    accountName,
    accountEmail,
    isConnected: true,
    connectedAt: new Date(),
    accessToken,
  };
  
  const connections = getStorageConnections();
  connections.push(connection);
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_CONNECTIONS_KEY, JSON.stringify(connections));
  }
  
  return connection;
}

export function disconnectStorageProvider(connectionId: string): boolean {
  const connections = getStorageConnections();
  const index = connections.findIndex(c => c.id === connectionId);
  
  if (index === -1) return false;
  
  connections[index].isConnected = false;
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_CONNECTIONS_KEY, JSON.stringify(connections));
  }
  
  return true;
}

// ============================================================================
// Assets
// ============================================================================

export function getStorageAssets(): StorageAsset[] {
  if (typeof window === 'undefined') return mockStorageAssets;
  
  try {
    const data = localStorage.getItem(STORAGE_ASSETS_KEY);
    if (!data) return mockStorageAssets;
    
    const assets = JSON.parse(data);
    return assets.map((asset: any) => ({
      ...asset,
      createdAt: new Date(asset.createdAt),
      modifiedAt: new Date(asset.modifiedAt),
      lastSyncedAt: asset.lastSyncedAt ? new Date(asset.lastSyncedAt) : undefined,
    }));
  } catch (error) {
    console.error('Failed to load storage assets:', error);
    return mockStorageAssets;
  }
}

export function getAssetById(assetId: string): StorageAsset | null {
  const assets = getStorageAssets();
  return assets.find(a => a.id === assetId) || null;
}

export function searchAssets(filters: StorageSearchFilters): StorageAsset[] {
  let assets = getStorageAssets();
  
  // Text search
  if (filters.query) {
    const query = filters.query.toLowerCase();
    assets = assets.filter(a => 
      a.name.toLowerCase().includes(query) ||
      a.path.toLowerCase().includes(query) ||
      a.tags.some(t => t.toLowerCase().includes(query))
    );
  }
  
  // Provider filter
  if (filters.provider && filters.provider.length > 0) {
    assets = assets.filter(a => filters.provider!.includes(a.provider));
  }
  
  // Type filter
  if (filters.type && filters.type.length > 0) {
    assets = assets.filter(a => filters.type!.includes(a.type));
  }
  
  // Tags filter
  if (filters.tags && filters.tags.length > 0) {
    assets = assets.filter(a => 
      filters.tags!.some(tag => a.tags.includes(tag))
    );
  }
  
  // Linked to version
  if (filters.linkedToVersion) {
    assets = assets.filter(a => 
      a.linkedVersions.includes(filters.linkedToVersion!)
    );
  }
  
  // Has linked versions
  if (filters.hasLinkedVersions !== undefined) {
    if (filters.hasLinkedVersions) {
      assets = assets.filter(a => a.linkedVersions.length > 0);
    } else {
      assets = assets.filter(a => a.linkedVersions.length === 0);
    }
  }
  
  // Date range
  if (filters.dateRange) {
    assets = assets.filter(a => 
      a.createdAt >= filters.dateRange!.start &&
      a.createdAt <= filters.dateRange!.end
    );
  }
  
  // Size range
  if (filters.sizeRange) {
    assets = assets.filter(a => 
      a.size >= filters.sizeRange!.min &&
      a.size <= filters.sizeRange!.max
    );
  }
  
  return assets;
}

export function saveAsset(asset: StorageAsset): void {
  const assets = getStorageAssets();
  const index = assets.findIndex(a => a.id === asset.id);
  
  if (index >= 0) {
    assets[index] = asset;
  } else {
    assets.push(asset);
  }
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_ASSETS_KEY, JSON.stringify(assets));
  }
}

// ============================================================================
// Tags
// ============================================================================

export function getAssetTags(): AssetTag[] {
  if (typeof window === 'undefined') return mockAssetTags;
  
  try {
    const data = localStorage.getItem(ASSET_TAGS_KEY);
    if (!data) return mockAssetTags;
    
    const tags = JSON.parse(data);
    return tags.map((tag: any) => ({
      ...tag,
      createdAt: new Date(tag.createdAt),
    }));
  } catch (error) {
    console.error('Failed to load asset tags:', error);
    return mockAssetTags;
  }
}

export function createTag(
  name: string,
  color: string,
  description?: string,
  workflow?: string,
  createdBy: string = 'Current User'
): AssetTag {
  const tag: AssetTag = {
    id: `tag_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    name,
    color,
    description,
    workflow,
    createdBy,
    createdAt: new Date(),
    usageCount: 0,
  };
  
  const tags = getAssetTags();
  tags.push(tag);
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(ASSET_TAGS_KEY, JSON.stringify(tags));
  }
  
  return tag;
}

export function deleteTag(tagId: string): boolean {
  const tags = getAssetTags();
  const index = tags.findIndex(t => t.id === tagId);
  
  if (index === -1) return false;
  
  tags.splice(index, 1);
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(ASSET_TAGS_KEY, JSON.stringify(tags));
  }
  
  return true;
}

export function bulkTagAssets(request: BulkTagRequest): void {
  const assets = getStorageAssets();
  
  request.assetIds.forEach(assetId => {
    const asset = assets.find(a => a.id === assetId);
    if (!asset) return;
    
    if (request.action === 'add') {
      request.tags.forEach(tag => {
        if (!asset.tags.includes(tag)) {
          asset.tags.push(tag);
        }
      });
    } else if (request.action === 'remove') {
      asset.tags = asset.tags.filter(t => !request.tags.includes(t));
    } else if (request.action === 'replace') {
      asset.tags = [...request.tags];
    }
    
    saveAsset(asset);
  });
  
  // Update tag usage counts
  updateTagUsageCounts();
}

function updateTagUsageCounts(): void {
  const tags = getAssetTags();
  const assets = getStorageAssets();
  
  tags.forEach(tag => {
    tag.usageCount = assets.filter(a => a.tags.includes(tag.name)).length;
  });
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(ASSET_TAGS_KEY, JSON.stringify(tags));
  }
}

// ============================================================================
// Asset Linkages
// ============================================================================

export function getAssetLinkages(): AssetLinkage[] {
  if (typeof window === 'undefined') return mockAssetLinkages;
  
  try {
    const data = localStorage.getItem(ASSET_LINKAGES_KEY);
    if (!data) return mockAssetLinkages;
    
    const linkages = JSON.parse(data);
    return linkages.map((link: any) => ({
      ...link,
      linkedAt: new Date(link.linkedAt),
    }));
  } catch (error) {
    console.error('Failed to load asset linkages:', error);
    return mockAssetLinkages;
  }
}

export function linkAssetsToVersion(request: LinkAssetRequest, linkedBy: string): AssetLinkage[] {
  const linkages: AssetLinkage[] = [];
  const assets = getStorageAssets();
  
  request.assetIds.forEach(assetId => {
    const asset = assets.find(a => a.id === assetId);
    if (!asset) return;
    
    // Create linkage
    const linkage: AssetLinkage = {
      id: `link_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      versionId: request.versionId,
      assetId,
      linkType: request.linkType,
      linkedBy,
      linkedAt: new Date(),
      notes: request.notes,
    };
    
    linkages.push(linkage);
    
    // Update asset's linked versions
    if (!asset.linkedVersions.includes(request.versionId)) {
      asset.linkedVersions.push(request.versionId);
    }
    
    // Add tags if provided
    if (request.tags) {
      request.tags.forEach(tag => {
        if (!asset.tags.includes(tag)) {
          asset.tags.push(tag);
        }
      });
    }
    
    saveAsset(asset);
  });
  
  // Save linkages
  const allLinkages = getAssetLinkages();
  allLinkages.push(...linkages);
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(ASSET_LINKAGES_KEY, JSON.stringify(allLinkages));
  }
  
  return linkages;
}

export function unlinkAssetFromVersion(versionId: string, assetId: string): boolean {
  const linkages = getAssetLinkages();
  const index = linkages.findIndex(l => l.versionId === versionId && l.assetId === assetId);
  
  if (index === -1) return false;
  
  linkages.splice(index, 1);
  
  // Update asset's linked versions
  const asset = getAssetById(assetId);
  if (asset) {
    asset.linkedVersions = asset.linkedVersions.filter(v => v !== versionId);
    saveAsset(asset);
  }
  
  if (typeof window !== 'undefined') {
    localStorage.setItem(ASSET_LINKAGES_KEY, JSON.stringify(linkages));
  }
  
  return true;
}

export function getLinkedAssetsForVersion(versionId: string): StorageAsset[] {
  const linkages = getAssetLinkages();
  const versionLinkages = linkages.filter(l => l.versionId === versionId);
  const assets = getStorageAssets();
  
  return versionLinkages
    .map(l => assets.find(a => a.id === l.assetId))
    .filter((a): a is StorageAsset => a !== undefined);
}

export function getLinkedVersionsForAsset(assetId: string): string[] {
  const asset = getAssetById(assetId);
  return asset?.linkedVersions || [];
}

// ============================================================================
// Statistics
// ============================================================================

export function getStorageStats(): StorageStats {
  const assets = getStorageAssets();
  
  const stats: StorageStats = {
    totalAssets: assets.length,
    totalSize: assets.reduce((sum, a) => sum + a.size, 0),
    assetsByType: {},
    assetsByProvider: {
      'frame.io': 0,
      'dropbox': 0,
      'google-drive': 0,
      'local': 0,
    },
    linkedAssets: assets.filter(a => a.linkedVersions.length > 0).length,
    unlinkedAssets: assets.filter(a => a.linkedVersions.length === 0).length,
    recentUploads: assets.filter(a => {
      const dayAgo = new Date();
      dayAgo.setDate(dayAgo.getDate() - 1);
      return a.createdAt > dayAgo;
    }).length,
  };
  
  assets.forEach(asset => {
    // Count by type
    stats.assetsByType[asset.type] = (stats.assetsByType[asset.type] || 0) + 1;
    
    // Count by provider
    stats.assetsByProvider[asset.provider]++;
  });
  
  return stats;
}
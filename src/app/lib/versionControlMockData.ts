import { 
  Asset, 
  AssetVersion, 
  AssetFile, 
  VersionComment, 
  TimelineMarker,
  VersionChange,
  TimelineChangeRegion 
} from '../types/versionControl.types';

/**
 * Mock Data for Version Control System
 * Each deliverable has its own versioning tree.
 */

// ============================================================
// del-1: S1E01 "The Descent" — status: final (most versions)
// ============================================================

const del1Files: AssetFile[] = [
  {
    id: 'file-d1-001',
    name: 'DW_S1E01_TheDescent_v1_assembly.mp4',
    type: 'video',
    size: 6442450944,
    duration: 3720,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e01-v1',
    storageFileId: 'frameio-d1-001',
    uploadedBy: 'user-5',
    uploadedAt: '2024-01-20T10:00:00Z',
  },
  {
    id: 'file-d1-002',
    name: 'DW_S1E01_TheDescent_v2_editors_cut.mp4',
    type: 'video',
    size: 6200000000,
    duration: 3660,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e01-v2',
    storageFileId: 'frameio-d1-002',
    uploadedBy: 'user-5',
    uploadedAt: '2024-01-28T14:30:00Z',
  },
  {
    id: 'file-d1-003',
    name: 'DW_S1E01_TheDescent_audio_mix_v1.wav',
    type: 'audio',
    size: 2147483648,
    duration: 3720,
    sampleRate: 48000,
    codec: 'PCM',
    storageProvider: 'dropbox',
    storageUrl: 'https://dropbox.com/files/dw-s1e01-audio-v1',
    storageFileId: 'dropbox-d1-003',
    uploadedBy: 'user-9',
    uploadedAt: '2024-01-25T16:00:00Z',
  },
  {
    id: 'file-d1-004',
    name: 'DW_S1E01_TheDescent_final_master.mp4',
    type: 'video',
    size: 5900000000,
    duration: 3600,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 4444',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e01-final',
    storageFileId: 'frameio-d1-004',
    uploadedBy: 'user-1',
    uploadedAt: '2024-02-25T11:00:00Z',
  },
  {
    id: 'file-d1-005',
    name: 'DW_S1E01_TheDescent_subtitles_en.srt',
    type: 'subtitles',
    size: 62000,
    storageProvider: 'google-drive',
    storageUrl: 'https://drive.google.com/file/dw-s1e01-subs',
    storageFileId: 'gdrive-d1-005',
    uploadedBy: 'user-12',
    uploadedAt: '2024-02-20T09:00:00Z',
  },
];

const del1Changes: Record<string, VersionChange[]> = {
  'ver-d1-002': [
    { id: 'chg-d1-001', type: 'edit', description: 'Trimmed cold open by 30 seconds for tighter hook', timecode: '00:00:10:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-01-28T14:00:00Z' },
    { id: 'chg-d1-002', type: 'deletion', description: 'Removed redundant exposition scene in act 1', timecode: '00:12:30:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-01-28T15:00:00Z' },
  ],
  'ver-d1-003': [
    { id: 'chg-d1-003', type: 'modification', description: 'Reordered Captain Marlowe\'s flashback for better reveal', timecode: '00:22:00:00', workflow: 'editing', changedBy: 'user-1', changedAt: '2024-02-05T10:30:00Z' },
    { id: 'chg-d1-004', type: 'addition', description: 'Extended deep-water transition with new VFX plate', timecode: '00:35:45:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-02-05T11:00:00Z' },
  ],
  'ver-d1-005': [
    { id: 'chg-d1-005', type: 'modification', description: 'Final color pass on night sequences', timecode: '00:08:00:00', workflow: 'color', changedBy: 'user-8', changedAt: '2024-02-25T09:00:00Z' },
    { id: 'chg-d1-006', type: 'modification', description: 'Audio mastered to -24 LUFS per streaming specs', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-02-25T10:00:00Z' },
  ],
};

const del1Versions: AssetVersion[] = [
  {
    id: 'ver-d1-001',
    assetId: 'asset-d1',
    versionNumber: '1.0',
    name: 'Initial Assembly',
    description: 'First rough assembly of all scenes from dailies',
    branchType: 'editors-cut',
    status: 'archived',
    files: [del1Files[0], del1Files[2]],
    parentVersionId: undefined,
    childVersionIds: ['ver-d1-002'],
    createdBy: 'user-5',
    createdAt: '2024-01-20T10:00:00Z',
    updatedAt: '2024-01-20T18:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-01-20T10:00:00Z', completedAt: '2024-01-20T18:00:00Z' },
    ],
    totalComments: 32,
    resolvedComments: 32,
    totalMarkers: 12,
    changesSummary: 'Initial assembly from all dailies',
  },
  {
    id: 'ver-d1-002',
    assetId: 'asset-d1',
    versionNumber: '2.0',
    name: "Editor's Cut",
    description: 'Refined edit with tighter pacing and restructured cold open',
    branchType: 'editors-cut',
    status: 'approved',
    files: [del1Files[1], del1Files[2]],
    parentVersionId: 'ver-d1-001',
    childVersionIds: ['ver-d1-003', 'ver-d1-004'],
    createdBy: 'user-5',
    createdAt: '2024-01-28T14:30:00Z',
    updatedAt: '2024-01-30T18:00:00Z',
    approvedBy: 'user-2',
    approvedAt: '2024-01-30T10:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-01-28T09:00:00Z', completedAt: '2024-01-28T18:00:00Z' },
      { workflow: 'color', status: 'completed', assignedTo: ['user-8'], startedAt: '2024-01-29T10:00:00Z', completedAt: '2024-01-30T15:00:00Z' },
      { workflow: 'vfx', status: 'completed', assignedTo: ['user-6', 'user-7'], startedAt: '2024-01-29T11:00:00Z', completedAt: '2024-01-30T17:00:00Z' },
    ],
    totalComments: 18,
    resolvedComments: 18,
    totalMarkers: 20,
    changesSummary: 'Trimmed 1 min from runtime, restructured cold open',
    significantChanges: del1Changes['ver-d1-002'],
  },
  {
    id: 'ver-d1-003',
    assetId: 'asset-d1',
    versionNumber: '3.0',
    name: "Producer's Cut",
    description: 'Story adjustments approved by showrunners',
    branchType: 'producers-cut',
    status: 'approved',
    files: [del1Files[1], del1Files[2], del1Files[4]],
    parentVersionId: 'ver-d1-002',
    childVersionIds: ['ver-d1-005'],
    createdBy: 'user-1',
    createdAt: '2024-02-05T11:00:00Z',
    updatedAt: '2024-02-10T16:00:00Z',
    approvedBy: 'user-2',
    approvedAt: '2024-02-10T14:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-05T09:00:00Z', completedAt: '2024-02-05T17:00:00Z' },
      { workflow: 'color', status: 'completed', assignedTo: ['user-8'], startedAt: '2024-02-06T09:00:00Z', completedAt: '2024-02-07T18:00:00Z' },
      { workflow: 'vfx', status: 'completed', assignedTo: ['user-6', 'user-7'], startedAt: '2024-02-06T10:00:00Z', completedAt: '2024-02-08T18:00:00Z' },
      { workflow: 'sound-design', status: 'completed', assignedTo: ['user-9', 'user-10'], startedAt: '2024-02-08T09:00:00Z', completedAt: '2024-02-10T16:00:00Z' },
    ],
    totalComments: 12,
    resolvedComments: 12,
    totalMarkers: 24,
    changesSummary: 'Reordered sequences per showrunner notes, extended VFX',
    significantChanges: del1Changes['ver-d1-003'],
  },
  {
    id: 'ver-d1-004',
    assetId: 'asset-d1',
    versionNumber: '2.1',
    name: "Director's Cut (Alternate)",
    description: 'Alternate edit exploring extended character moments',
    branchType: 'directors-cut',
    status: 'archived',
    files: [del1Files[1], del1Files[2]],
    parentVersionId: 'ver-d1-002',
    childVersionIds: [],
    createdBy: 'user-5',
    createdAt: '2024-02-01T10:00:00Z',
    updatedAt: '2024-02-03T15:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-01T10:00:00Z', completedAt: '2024-02-02T18:00:00Z' },
    ],
    totalComments: 6,
    resolvedComments: 6,
    totalMarkers: 15,
    changesSummary: 'Experimental pacing — longer character beats, archived after review',
  },
  {
    id: 'ver-d1-005',
    assetId: 'asset-d1',
    versionNumber: '4.0',
    name: 'Final Delivery Master',
    description: 'Final deliverable — all workflows completed, QC passed',
    branchType: 'final-cut',
    status: 'approved',
    files: [del1Files[3], del1Files[2], del1Files[4]],
    parentVersionId: 'ver-d1-003',
    childVersionIds: [],
    createdBy: 'user-1',
    createdAt: '2024-02-25T09:00:00Z',
    updatedAt: '2024-02-28T16:00:00Z',
    approvedBy: 'user-2',
    approvedAt: '2024-02-28T14:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], completedAt: '2024-02-22T18:00:00Z' },
      { workflow: 'color', status: 'completed', assignedTo: ['user-8'], completedAt: '2024-02-23T18:00:00Z' },
      { workflow: 'vfx', status: 'completed', assignedTo: ['user-6'], completedAt: '2024-02-24T18:00:00Z' },
      { workflow: 'sound-design', status: 'completed', assignedTo: ['user-9'], completedAt: '2024-02-25T10:00:00Z' },
      { workflow: 'qc', status: 'completed', assignedTo: ['user-4'], startedAt: '2024-02-25T11:00:00Z', completedAt: '2024-02-28T14:00:00Z' },
    ],
    totalComments: 4,
    resolvedComments: 4,
    totalMarkers: 28,
    changesSummary: 'Final color, mastered audio, all VFX final, QC approved',
    significantChanges: del1Changes['ver-d1-005'],
  },
];

// ============================================================
// del-2: S1E02 "Beneath the Surface" — status: review (mid-pipeline)
// ============================================================

const del2Files: AssetFile[] = [
  {
    id: 'file-d2-001',
    name: 'DW_S1E02_BeneathTheSurface_v1_assembly.mp4',
    type: 'video',
    size: 5800000000,
    duration: 3480,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e02-v1',
    storageFileId: 'frameio-d2-001',
    uploadedBy: 'user-5',
    uploadedAt: '2024-01-25T10:00:00Z',
  },
  {
    id: 'file-d2-002',
    name: 'DW_S1E02_BeneathTheSurface_v2_editors.mp4',
    type: 'video',
    size: 5600000000,
    duration: 3420,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e02-v2',
    storageFileId: 'frameio-d2-002',
    uploadedBy: 'user-5',
    uploadedAt: '2024-02-10T14:30:00Z',
  },
  {
    id: 'file-d2-003',
    name: 'DW_S1E02_BeneathTheSurface_audio_draft.wav',
    type: 'audio',
    size: 1900000000,
    duration: 3480,
    sampleRate: 48000,
    codec: 'PCM',
    storageProvider: 'dropbox',
    storageUrl: 'https://dropbox.com/files/dw-s1e02-audio-draft',
    storageFileId: 'dropbox-d2-003',
    uploadedBy: 'user-9',
    uploadedAt: '2024-02-05T16:00:00Z',
  },
];

const del2Changes: Record<string, VersionChange[]> = {
  'ver-d2-002': [
    { id: 'chg-d2-001', type: 'edit', description: 'Tightened cavern reveal sequence', timecode: '00:18:30:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-10T14:00:00Z' },
    { id: 'chg-d2-002', type: 'addition', description: 'Added temp VFX for creature emergence sequence', timecode: '00:32:00:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-02-10T15:30:00Z' },
  ],
  'ver-d2-003': [
    { id: 'chg-d2-003', type: 'modification', description: 'Extended lair exploration scene per producer notes', timecode: '00:25:00:00', workflow: 'editing', changedBy: 'user-1', changedAt: '2024-02-22T10:00:00Z' },
  ],
};

const del2Versions: AssetVersion[] = [
  {
    id: 'ver-d2-001',
    assetId: 'asset-d2',
    versionNumber: '1.0',
    name: 'Initial Assembly',
    description: 'First rough assembly from all dailies',
    branchType: 'editors-cut',
    status: 'archived',
    files: [del2Files[0], del2Files[2]],
    parentVersionId: undefined,
    childVersionIds: ['ver-d2-002'],
    createdBy: 'user-5',
    createdAt: '2024-01-25T10:00:00Z',
    updatedAt: '2024-01-25T18:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-01-25T10:00:00Z', completedAt: '2024-01-25T18:00:00Z' },
    ],
    totalComments: 22,
    resolvedComments: 22,
    totalMarkers: 10,
    changesSummary: 'Initial assembly from dailies',
  },
  {
    id: 'ver-d2-002',
    assetId: 'asset-d2',
    versionNumber: '2.0',
    name: "Editor's Cut",
    description: 'Refined edit with cavern reveal restructured',
    branchType: 'editors-cut',
    status: 'approved',
    files: [del2Files[1], del2Files[2]],
    parentVersionId: 'ver-d2-001',
    childVersionIds: ['ver-d2-003'],
    createdBy: 'user-5',
    createdAt: '2024-02-10T14:30:00Z',
    updatedAt: '2024-02-15T18:00:00Z',
    approvedBy: 'user-2',
    approvedAt: '2024-02-15T10:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-10T09:00:00Z', completedAt: '2024-02-10T18:00:00Z' },
      { workflow: 'color', status: 'completed', assignedTo: ['user-8'], startedAt: '2024-02-12T10:00:00Z', completedAt: '2024-02-14T17:00:00Z' },
      { workflow: 'vfx', status: 'completed', assignedTo: ['user-6', 'user-7'], startedAt: '2024-02-12T11:00:00Z', completedAt: '2024-02-15T17:00:00Z' },
    ],
    totalComments: 14,
    resolvedComments: 11,
    totalMarkers: 18,
    changesSummary: 'Tighter cavern reveal, temp VFX for creature emergence',
    significantChanges: del2Changes['ver-d2-002'],
  },
  {
    id: 'ver-d2-003',
    assetId: 'asset-d2',
    versionNumber: '3.0',
    name: "Producer's Cut",
    description: 'In review — extended cavern sequence, awaiting VFX finals',
    branchType: 'producers-cut',
    status: 'in-review',
    files: [del2Files[1], del2Files[2]],
    parentVersionId: 'ver-d2-002',
    childVersionIds: [],
    createdBy: 'user-1',
    createdAt: '2024-02-22T11:00:00Z',
    updatedAt: '2024-03-02T14:30:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-22T09:00:00Z', completedAt: '2024-02-22T17:00:00Z' },
      { workflow: 'color', status: 'in-progress', assignedTo: ['user-8'], startedAt: '2024-02-25T09:00:00Z' },
      { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6', 'user-7'], startedAt: '2024-02-25T10:00:00Z' },
      { workflow: 'sound-design', status: 'pending', assignedTo: ['user-9', 'user-10'] },
    ],
    totalComments: 9,
    resolvedComments: 3,
    totalMarkers: 22,
    changesSummary: 'Extended cavern exploration per producer notes',
    significantChanges: del2Changes['ver-d2-003'],
  },
];

// ============================================================
// del-3: S1E03 "Riptide" — status: active (early)
// ============================================================

const del3Files: AssetFile[] = [
  {
    id: 'file-d3-001',
    name: 'DW_S1E03_Riptide_v1_assembly.mp4',
    type: 'video',
    size: 7000000000,
    duration: 3900,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e03-v1',
    storageFileId: 'frameio-d3-001',
    uploadedBy: 'user-5',
    uploadedAt: '2024-02-01T10:00:00Z',
  },
  {
    id: 'file-d3-002',
    name: 'DW_S1E03_Riptide_audio_scratch.wav',
    type: 'audio',
    size: 1200000000,
    duration: 3900,
    sampleRate: 48000,
    codec: 'PCM',
    storageProvider: 'dropbox',
    storageUrl: 'https://dropbox.com/files/dw-s1e03-audio-scratch',
    storageFileId: 'dropbox-d3-002',
    uploadedBy: 'user-9',
    uploadedAt: '2024-02-05T10:00:00Z',
  },
];

const del3Changes: Record<string, VersionChange[]> = {
  'ver-d3-002': [
    { id: 'chg-d3-001', type: 'edit', description: 'Restructured act 2 opening — moved deep-water entry earlier', timecode: '00:20:00:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-28T14:00:00Z' },
    { id: 'chg-d3-002', type: 'addition', description: 'Added temp score placeholders for key scenes', timecode: '00:05:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-02-28T16:00:00Z' },
  ],
};

const del3Versions: AssetVersion[] = [
  {
    id: 'ver-d3-001',
    assetId: 'asset-d3',
    versionNumber: '1.0',
    name: 'Initial Assembly',
    description: 'First rough assembly — longest episode, heavy VFX needed',
    branchType: 'editors-cut',
    status: 'archived',
    files: [del3Files[0], del3Files[1]],
    parentVersionId: undefined,
    childVersionIds: ['ver-d3-002'],
    createdBy: 'user-5',
    createdAt: '2024-02-01T10:00:00Z',
    updatedAt: '2024-02-01T18:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-01T10:00:00Z', completedAt: '2024-02-01T18:00:00Z' },
    ],
    totalComments: 15,
    resolvedComments: 15,
    totalMarkers: 8,
    changesSummary: 'Initial assembly — 65 min runtime, needs trimming',
  },
  {
    id: 'ver-d3-002',
    assetId: 'asset-d3',
    versionNumber: '2.0',
    name: "Editor's Cut (WIP)",
    description: 'Work in progress — act 2 restructured, VFX placeholders',
    branchType: 'editors-cut',
    status: 'draft',
    files: [del3Files[0], del3Files[1]],
    parentVersionId: 'ver-d3-001',
    childVersionIds: [],
    createdBy: 'user-5',
    createdAt: '2024-02-28T14:00:00Z',
    updatedAt: '2024-03-03T09:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'in-progress', assignedTo: ['user-5'], startedAt: '2024-02-28T09:00:00Z' },
      { workflow: 'vfx', status: 'pending', assignedTo: ['user-6', 'user-7'] },
    ],
    totalComments: 7,
    resolvedComments: 2,
    totalMarkers: 14,
    changesSummary: 'Act 2 restructured, temp score added',
    significantChanges: del3Changes['ver-d3-002'],
  },
];

// ============================================================
// del-4: S1E04 "The Abyss" — status: active (assembly stage)
// ============================================================

const del4Files: AssetFile[] = [
  {
    id: 'file-d4-001',
    name: 'DW_S1E04_TheAbyss_v1_assembly.mp4',
    type: 'video',
    size: 7500000000,
    duration: 4020,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e04-v1',
    storageFileId: 'frameio-d4-001',
    uploadedBy: 'user-7',
    uploadedAt: '2024-02-20T10:00:00Z',
  },
  {
    id: 'file-d4-002',
    name: 'DW_S1E04_TheAbyss_v2_rough.mp4',
    type: 'video',
    size: 7200000000,
    duration: 3840,
    resolution: '3840x2160',
    frameRate: 24,
    codec: 'ProRes 422 HQ',
    storageProvider: 'frame-io',
    storageUrl: 'https://frameio.com/assets/dw-s1e04-v2',
    storageFileId: 'frameio-d4-002',
    uploadedBy: 'user-5',
    uploadedAt: '2024-03-05T14:00:00Z',
  },
  {
    id: 'file-d4-003',
    name: 'DW_S1E04_TheAbyss_audio_scratch.wav',
    type: 'audio',
    size: 1400000000,
    duration: 4020,
    sampleRate: 48000,
    codec: 'PCM',
    storageProvider: 'dropbox',
    storageUrl: 'https://dropbox.com/files/dw-s1e04-audio-scratch',
    storageFileId: 'dropbox-d4-003',
    uploadedBy: 'user-9',
    uploadedAt: '2024-02-25T12:00:00Z',
  },
  {
    id: 'file-d4-004',
    name: 'DW_S1E04_TheAbyss_audio_v2.wav',
    type: 'audio',
    size: 1350000000,
    duration: 3840,
    sampleRate: 48000,
    codec: 'PCM',
    storageProvider: 'dropbox',
    storageUrl: 'https://dropbox.com/files/dw-s1e04-audio-v2',
    storageFileId: 'dropbox-d4-004',
    uploadedBy: 'user-9',
    uploadedAt: '2024-03-06T10:00:00Z',
  },
];

const del4Changes: Record<string, VersionChange[]> = {
  'ver-d4-002': [
    { id: 'chg-d4-001', type: 'edit', description: 'Trimmed cold open — removed slow underwater pan establishing shot', timecode: '00:00:30:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-03-05T13:00:00Z' },
    { id: 'chg-d4-002', type: 'deletion', description: 'Cut redundant submarine interior dialogue — exposition already covered in ep 3', timecode: '00:15:20:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-03-05T14:30:00Z' },
    { id: 'chg-d4-003', type: 'addition', description: 'Added temp VFX plates for bioluminescent cave reveal', timecode: '00:28:00:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-06T11:00:00Z' },
    { id: 'chg-d4-004', type: 'modification', description: 'Restructured act 3 — moved creature encounter earlier for pacing', timecode: '00:42:00:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-03-06T15:00:00Z' },
  ],
};

const del4Versions: AssetVersion[] = [
  {
    id: 'ver-d4-001',
    assetId: 'asset-d4',
    versionNumber: '1.0',
    name: 'Initial Assembly',
    description: 'First rough assembly — longest episode at 67 min, heavy underwater sequences',
    branchType: 'editors-cut',
    status: 'archived',
    files: [del4Files[0], del4Files[2]],
    parentVersionId: undefined,
    childVersionIds: ['ver-d4-002'],
    createdBy: 'user-7',
    createdAt: '2024-02-20T10:00:00Z',
    updatedAt: '2024-02-20T18:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'completed', assignedTo: ['user-7'], startedAt: '2024-02-20T10:00:00Z', completedAt: '2024-02-20T18:00:00Z' },
    ],
    totalComments: 18,
    resolvedComments: 14,
    totalMarkers: 6,
    changesSummary: 'Initial assembly from dailies — 67 min runtime, B-cam footage still incomplete',
  },
  {
    id: 'ver-d4-002',
    assetId: 'asset-d4',
    versionNumber: '2.0',
    name: 'Rough Cut (WIP)',
    description: 'Work in progress — trimmed 3 min, act 3 restructured, temp VFX added',
    branchType: 'editors-cut',
    status: 'draft',
    files: [del4Files[1], del4Files[3]],
    parentVersionId: 'ver-d4-001',
    childVersionIds: [],
    createdBy: 'user-5',
    createdAt: '2024-03-05T14:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    workflowStages: [
      { workflow: 'editing', status: 'in-progress', assignedTo: ['user-5'], startedAt: '2024-03-05T09:00:00Z' },
      { workflow: 'vfx', status: 'pending', assignedTo: ['user-6', 'user-7'] },
      { workflow: 'sound-design', status: 'pending', assignedTo: ['user-9'] },
    ],
    totalComments: 11,
    resolvedComments: 3,
    totalMarkers: 10,
    changesSummary: 'Trimmed 3 min, restructured act 3, temp VFX for bioluminescent cave',
    significantChanges: del4Changes['ver-d4-002'],
  },
];


// ============================================================
// del-5: Theatrical Cut — Night Runner theatrical master
// ============================================================

const del5Files: AssetFile[] = [
  { id: 'file-d5-001', name: 'NR_TheatricalCut_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_theatricalcut-v1', storageFileId: 'frameio-d5-001', uploadedBy: 'user-5', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d5-002', name: 'NR_TheatricalCut_v2_review.mp4', type: 'video', size: 3900000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_theatricalcut-v2', storageFileId: 'frameio-d5-002', uploadedBy: 'user-5', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d5-003', name: 'NR_TheatricalCut_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 10560, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/nr_theatricalcut-mix-v1', storageFileId: 'dropbox-d5-003', uploadedBy: 'user-9', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d5-004', name: 'NR_TheatricalCut_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/nr_theatricalcut-lut', storageFileId: 'gdrive-d5-004', uploadedBy: 'user-8', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d5-005', name: 'NR_TheatricalCut_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_theatricalcut-vfx-plate', storageFileId: 'frameio-d5-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del5Changes: Record<string, VersionChange[]> = {
  'ver-d5-002': [
    { id: 'chg-d5-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d5-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-8', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d5-003': [
    { id: 'chg-d5-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d5-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del5Versions: AssetVersion[] = [
  { id: 'ver-d5-001', assetId: 'asset-d5', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Theatrical Cut', branchType: 'editors-cut', status: 'archived', files: [del5Files[0]], childVersionIds: ['ver-d5-002'], createdBy: 'user-5', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d5-002', assetId: 'asset-d5', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'approved', files: [del5Files[1], del5Files[3]], parentVersionId: 'ver-d5-001', childVersionIds: ['ver-d5-003'], createdBy: 'user-5', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 14, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del5Changes['ver-d5-002'] },
  {
    id: 'ver-d5-003', assetId: 'asset-d5', versionNumber: '3.0', name: 'Delivery Master', description: 'Latest Theatrical Cut version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'approved', files: [del5Files[1], del5Files[2], del5Files[4]], parentVersionId: 'ver-d5-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: 'user-1', approvedAt: '2024-03-03T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'approved', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'approved', assignedTo: ['user-9'] }], totalComments: 16, resolvedComments: 16, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del5Changes['ver-d5-003'] },
];


// ============================================================
// del-6: IMAX Version — Night Runner IMAX expanded-frame master
// ============================================================

const del6Files: AssetFile[] = [
  { id: 'file-d6-001', name: 'NR_IMAXVersion_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_imaxversion-v1', storageFileId: 'frameio-d6-001', uploadedBy: 'user-5', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d6-002', name: 'NR_IMAXVersion_v2_review.mp4', type: 'video', size: 3900000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_imaxversion-v2', storageFileId: 'frameio-d6-002', uploadedBy: 'user-5', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d6-003', name: 'NR_IMAXVersion_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 10560, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/nr_imaxversion-mix-v1', storageFileId: 'dropbox-d6-003', uploadedBy: 'user-9', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d6-004', name: 'NR_IMAXVersion_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/nr_imaxversion-lut', storageFileId: 'gdrive-d6-004', uploadedBy: 'user-8', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d6-005', name: 'NR_IMAXVersion_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_imaxversion-vfx-plate', storageFileId: 'frameio-d6-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del6Changes: Record<string, VersionChange[]> = {
  'ver-d6-002': [
    { id: 'chg-d6-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d6-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-8', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d6-003': [
    { id: 'chg-d6-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d6-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del6Versions: AssetVersion[] = [
  { id: 'ver-d6-001', assetId: 'asset-d6', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for IMAX Version', branchType: 'editors-cut', status: 'archived', files: [del6Files[0]], childVersionIds: ['ver-d6-002'], createdBy: 'user-5', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d6-002', assetId: 'asset-d6', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'in-review', files: [del6Files[1], del6Files[3]], parentVersionId: 'ver-d6-001', childVersionIds: ['ver-d6-003'], createdBy: 'user-5', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'in-progress', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 9, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del6Changes['ver-d6-002'] },
  {
    id: 'ver-d6-003', assetId: 'asset-d6', versionNumber: '3.0', name: 'Client Review Cut', description: 'Latest IMAX Version version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'in-review', files: [del6Files[1], del6Files[2], del6Files[4]], parentVersionId: 'ver-d6-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: undefined, approvedAt: undefined, workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'completed', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'in-progress', assignedTo: ['user-9'] }], totalComments: 16, resolvedComments: 8, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del6Changes['ver-d6-003'] },
];


// ============================================================
// del-7: Streaming Version — Night Runner streaming/home-entertainment version
// ============================================================

const del7Files: AssetFile[] = [
  { id: 'file-d7-001', name: 'NR_StreamingVersion_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_streamingversion-v1', storageFileId: 'frameio-d7-001', uploadedBy: 'user-5', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d7-002', name: 'NR_StreamingVersion_v2_review.mp4', type: 'video', size: 3900000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_streamingversion-v2', storageFileId: 'frameio-d7-002', uploadedBy: 'user-5', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d7-003', name: 'NR_StreamingVersion_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 10560, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/nr_streamingversion-mix-v1', storageFileId: 'dropbox-d7-003', uploadedBy: 'user-9', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d7-004', name: 'NR_StreamingVersion_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/nr_streamingversion-lut', storageFileId: 'gdrive-d7-004', uploadedBy: 'user-8', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d7-005', name: 'NR_StreamingVersion_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_streamingversion-vfx-plate', storageFileId: 'frameio-d7-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del7Changes: Record<string, VersionChange[]> = {
  'ver-d7-002': [
    { id: 'chg-d7-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d7-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-8', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d7-003': [
    { id: 'chg-d7-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d7-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del7Versions: AssetVersion[] = [
  { id: 'ver-d7-001', assetId: 'asset-d7', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Streaming Version', branchType: 'editors-cut', status: 'archived', files: [del7Files[0]], childVersionIds: ['ver-d7-002'], createdBy: 'user-5', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d7-002', assetId: 'asset-d7', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'in-review', files: [del7Files[1], del7Files[3]], parentVersionId: 'ver-d7-001', childVersionIds: ['ver-d7-003'], createdBy: 'user-5', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'in-progress', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 9, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del7Changes['ver-d7-002'] },
  {
    id: 'ver-d7-003', assetId: 'asset-d7', versionNumber: '3.0', name: 'Client Review Cut', description: 'Latest Streaming Version version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'in-review', files: [del7Files[1], del7Files[2], del7Files[4]], parentVersionId: 'ver-d7-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: undefined, approvedAt: undefined, workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'completed', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'in-progress', assignedTo: ['user-9'] }], totalComments: 16, resolvedComments: 8, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del7Changes['ver-d7-003'] },
];


// ============================================================
// del-8: Airline Version — Night Runner airline compliance edit
// ============================================================

const del8Files: AssetFile[] = [
  { id: 'file-d8-001', name: 'NR_AirlineVersion_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_airlineversion-v1', storageFileId: 'frameio-d8-001', uploadedBy: 'user-5', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d8-002', name: 'NR_AirlineVersion_v2_review.mp4', type: 'video', size: 3900000000, duration: 10560, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_airlineversion-v2', storageFileId: 'frameio-d8-002', uploadedBy: 'user-5', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d8-003', name: 'NR_AirlineVersion_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 10560, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/nr_airlineversion-mix-v1', storageFileId: 'dropbox-d8-003', uploadedBy: 'user-9', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d8-004', name: 'NR_AirlineVersion_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/nr_airlineversion-lut', storageFileId: 'gdrive-d8-004', uploadedBy: 'user-8', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d8-005', name: 'NR_AirlineVersion_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/nr_airlineversion-vfx-plate', storageFileId: 'frameio-d8-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del8Changes: Record<string, VersionChange[]> = {
  'ver-d8-002': [
    { id: 'chg-d8-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-5', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d8-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-8', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d8-003': [
    { id: 'chg-d8-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d8-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-9', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del8Versions: AssetVersion[] = [
  { id: 'ver-d8-001', assetId: 'asset-d8', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Airline Version', branchType: 'editors-cut', status: 'archived', files: [del8Files[0]], childVersionIds: ['ver-d8-002'], createdBy: 'user-5', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d8-002', assetId: 'asset-d8', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'draft', files: [del8Files[1], del8Files[3]], parentVersionId: 'ver-d8-001', childVersionIds: [], createdBy: 'user-5', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-5'] }, { workflow: 'color', status: 'in-progress', assignedTo: ['user-8'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 9, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del8Changes['ver-d8-002'] },
];


// ============================================================
// del-9: Track 01: Golden Hour — Summer Breeze golden-hour performance visual
// ============================================================

const del9Files: AssetFile[] = [
  { id: 'file-d9-001', name: 'SB_GoldenHour_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_goldenhour-v1', storageFileId: 'frameio-d9-001', uploadedBy: 'user-14', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d9-002', name: 'SB_GoldenHour_v2_review.mp4', type: 'video', size: 3900000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_goldenhour-v2', storageFileId: 'frameio-d9-002', uploadedBy: 'user-14', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d9-003', name: 'SB_GoldenHour_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 240, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/sb_goldenhour-mix-v1', storageFileId: 'dropbox-d9-003', uploadedBy: 'user-11', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d9-004', name: 'SB_GoldenHour_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/sb_goldenhour-lut', storageFileId: 'gdrive-d9-004', uploadedBy: 'user-12', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d9-005', name: 'SB_GoldenHour_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_goldenhour-vfx-plate', storageFileId: 'frameio-d9-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del9Changes: Record<string, VersionChange[]> = {
  'ver-d9-002': [
    { id: 'chg-d9-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-14', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d9-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-12', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d9-003': [
    { id: 'chg-d9-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d9-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-11', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del9Versions: AssetVersion[] = [
  { id: 'ver-d9-001', assetId: 'asset-d9', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Track 01: Golden Hour', branchType: 'editors-cut', status: 'archived', files: [del9Files[0]], childVersionIds: ['ver-d9-002'], createdBy: 'user-14', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d9-002', assetId: 'asset-d9', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'approved', files: [del9Files[1], del9Files[3]], parentVersionId: 'ver-d9-001', childVersionIds: ['ver-d9-003'], createdBy: 'user-14', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 14, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del9Changes['ver-d9-002'] },
  {
    id: 'ver-d9-003', assetId: 'asset-d9', versionNumber: '3.0', name: 'Delivery Master', description: 'Latest Track 01: Golden Hour version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'approved', files: [del9Files[1], del9Files[2], del9Files[4]], parentVersionId: 'ver-d9-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: 'user-1', approvedAt: '2024-03-03T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'approved', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'approved', assignedTo: ['user-11'] }], totalComments: 16, resolvedComments: 16, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del9Changes['ver-d9-003'] },
];


// ============================================================
// del-10: Track 02: Coastline — Summer Breeze coastline narrative visual
// ============================================================

const del10Files: AssetFile[] = [
  { id: 'file-d10-001', name: 'SB_Coastline_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_coastline-v1', storageFileId: 'frameio-d10-001', uploadedBy: 'user-14', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d10-002', name: 'SB_Coastline_v2_review.mp4', type: 'video', size: 3900000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_coastline-v2', storageFileId: 'frameio-d10-002', uploadedBy: 'user-14', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d10-003', name: 'SB_Coastline_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 240, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/sb_coastline-mix-v1', storageFileId: 'dropbox-d10-003', uploadedBy: 'user-11', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d10-004', name: 'SB_Coastline_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/sb_coastline-lut', storageFileId: 'gdrive-d10-004', uploadedBy: 'user-12', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d10-005', name: 'SB_Coastline_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_coastline-vfx-plate', storageFileId: 'frameio-d10-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del10Changes: Record<string, VersionChange[]> = {
  'ver-d10-002': [
    { id: 'chg-d10-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-14', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d10-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-12', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d10-003': [
    { id: 'chg-d10-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d10-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-11', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del10Versions: AssetVersion[] = [
  { id: 'ver-d10-001', assetId: 'asset-d10', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Track 02: Coastline', branchType: 'editors-cut', status: 'archived', files: [del10Files[0]], childVersionIds: ['ver-d10-002'], createdBy: 'user-14', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d10-002', assetId: 'asset-d10', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'approved', files: [del10Files[1], del10Files[3]], parentVersionId: 'ver-d10-001', childVersionIds: ['ver-d10-003'], createdBy: 'user-14', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 14, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del10Changes['ver-d10-002'] },
  {
    id: 'ver-d10-003', assetId: 'asset-d10', versionNumber: '3.0', name: 'Delivery Master', description: 'Latest Track 02: Coastline version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'approved', files: [del10Files[1], del10Files[2], del10Files[4]], parentVersionId: 'ver-d10-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: 'user-1', approvedAt: '2024-03-03T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'approved', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'approved', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'approved', assignedTo: ['user-11'] }], totalComments: 16, resolvedComments: 16, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del10Changes['ver-d10-003'] },
];


// ============================================================
// del-11: Track 03: Neon Lights — Summer Breeze neon concert/VFX visual
// ============================================================

const del11Files: AssetFile[] = [
  { id: 'file-d11-001', name: 'SB_NeonLights_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_neonlights-v1', storageFileId: 'frameio-d11-001', uploadedBy: 'user-14', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d11-002', name: 'SB_NeonLights_v2_review.mp4', type: 'video', size: 3900000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_neonlights-v2', storageFileId: 'frameio-d11-002', uploadedBy: 'user-14', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d11-003', name: 'SB_NeonLights_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 240, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/sb_neonlights-mix-v1', storageFileId: 'dropbox-d11-003', uploadedBy: 'user-11', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d11-004', name: 'SB_NeonLights_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/sb_neonlights-lut', storageFileId: 'gdrive-d11-004', uploadedBy: 'user-12', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d11-005', name: 'SB_NeonLights_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_neonlights-vfx-plate', storageFileId: 'frameio-d11-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del11Changes: Record<string, VersionChange[]> = {
  'ver-d11-002': [
    { id: 'chg-d11-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-14', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d11-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-12', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d11-003': [
    { id: 'chg-d11-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d11-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-11', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del11Versions: AssetVersion[] = [
  { id: 'ver-d11-001', assetId: 'asset-d11', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Track 03: Neon Lights', branchType: 'editors-cut', status: 'archived', files: [del11Files[0]], childVersionIds: ['ver-d11-002'], createdBy: 'user-14', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d11-002', assetId: 'asset-d11', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'in-review', files: [del11Files[1], del11Files[3]], parentVersionId: 'ver-d11-001', childVersionIds: ['ver-d11-003'], createdBy: 'user-14', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'in-progress', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 9, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del11Changes['ver-d11-002'] },
  {
    id: 'ver-d11-003', assetId: 'asset-d11', versionNumber: '3.0', name: 'Client Review Cut', description: 'Latest Track 03: Neon Lights version with VFX, mix, and delivery updates', branchType: 'client-cut', status: 'in-review', files: [del11Files[1], del11Files[2], del11Files[4]], parentVersionId: 'ver-d11-002', childVersionIds: [], createdBy: 'user-1', createdAt: '2024-03-01T14:00:00Z', updatedAt: '2024-03-03T10:00:00Z', approvedBy: undefined, approvedAt: undefined, workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'completed', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }, { workflow: 'sound-design', status: 'in-progress', assignedTo: ['user-11'] }], totalComments: 16, resolvedComments: 8, totalMarkers: 9, changesSummary: 'VFX plates, audio mix, and delivery-prep updates', significantChanges: del11Changes['ver-d11-003'] },
];


// ============================================================
// del-12: Track 04: Midnight Drive — Summer Breeze performance-heavy midnight visual
// ============================================================

const del12Files: AssetFile[] = [
  { id: 'file-d12-001', name: 'SB_MidnightDrive_v1_assembly.mp4', type: 'video', size: 4200000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_midnightdrive-v1', storageFileId: 'frameio-d12-001', uploadedBy: 'user-14', uploadedAt: '2024-02-18T09:00:00Z' },
  { id: 'file-d12-002', name: 'SB_MidnightDrive_v2_review.mp4', type: 'video', size: 3900000000, duration: 240, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 422 HQ', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_midnightdrive-v2', storageFileId: 'frameio-d12-002', uploadedBy: 'user-14', uploadedAt: '2024-02-26T14:00:00Z' },
  { id: 'file-d12-003', name: 'SB_MidnightDrive_audio_mix_v1.wav', type: 'audio', size: 1850000000, duration: 240, sampleRate: 48000, codec: 'PCM', storageProvider: 'dropbox', storageUrl: 'https://dropbox.com/files/sb_midnightdrive-mix-v1', storageFileId: 'dropbox-d12-003', uploadedBy: 'user-11', uploadedAt: '2024-02-27T10:00:00Z' },
  { id: 'file-d12-004', name: 'SB_MidnightDrive_color_ref.cube', type: 'combined', size: 42000000, storageProvider: 'google-drive', storageUrl: 'https://drive.google.com/file/sb_midnightdrive-lut', storageFileId: 'gdrive-d12-004', uploadedBy: 'user-12', uploadedAt: '2024-02-27T12:00:00Z' },
  { id: 'file-d12-005', name: 'SB_MidnightDrive_vfx_review_plate.mov', type: 'video', size: 2100000000, duration: 90, resolution: '3840x2160', frameRate: 24, codec: 'ProRes 4444', storageProvider: 'frame-io', storageUrl: 'https://frameio.com/assets/sb_midnightdrive-vfx-plate', storageFileId: 'frameio-d12-005', uploadedBy: 'user-6', uploadedAt: '2024-02-28T15:00:00Z' },
];

const del12Changes: Record<string, VersionChange[]> = {
  'ver-d12-002': [
    { id: 'chg-d12-001', type: 'edit', description: 'Tightened opening section and removed duplicate reaction beats', timecode: '00:03:15:00', workflow: 'editing', changedBy: 'user-14', changedAt: '2024-02-26T13:00:00Z' },
    { id: 'chg-d12-002', type: 'modification', description: 'First color pass applied with project-specific look treatment', timecode: '00:12:00:00', workflow: 'color', changedBy: 'user-12', changedAt: '2024-02-27T11:00:00Z' },
  ],
  'ver-d12-003': [
    { id: 'chg-d12-003', type: 'addition', description: 'Added final VFX review plates and replaced temp comps', timecode: '00:24:10:00', workflow: 'vfx', changedBy: 'user-6', changedAt: '2024-03-01T10:00:00Z' },
    { id: 'chg-d12-004', type: 'modification', description: 'Audio mix conformed to delivery loudness specification', timecode: '00:00:00:00', workflow: 'sound-design', changedBy: 'user-11', changedAt: '2024-03-01T13:30:00Z' },
  ],
};

const del12Versions: AssetVersion[] = [
  { id: 'ver-d12-001', assetId: 'asset-d12', versionNumber: '1.0', name: 'Assembly', description: 'Initial assembly for Track 04: Midnight Drive', branchType: 'editors-cut', status: 'archived', files: [del12Files[0]], childVersionIds: ['ver-d12-002'], createdBy: 'user-14', createdAt: '2024-02-18T09:00:00Z', updatedAt: '2024-02-18T18:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'], startedAt: '2024-02-18T09:00:00Z', completedAt: '2024-02-18T18:00:00Z' }], totalComments: 11, resolvedComments: 9, totalMarkers: 5, changesSummary: 'Initial editorial assembly from dailies and production audio' },
  { id: 'ver-d12-002', assetId: 'asset-d12', versionNumber: '2.0', name: 'Review Cut', description: 'Review cut with editorial and color updates', branchType: 'producers-cut', status: 'draft', files: [del12Files[1], del12Files[3]], parentVersionId: 'ver-d12-001', childVersionIds: [], createdBy: 'user-14', createdAt: '2024-02-26T14:00:00Z', updatedAt: '2024-02-28T10:00:00Z', workflowStages: [{ workflow: 'editing', status: 'completed', assignedTo: ['user-14'] }, { workflow: 'color', status: 'in-progress', assignedTo: ['user-12'] }, { workflow: 'vfx', status: 'in-progress', assignedTo: ['user-6'] }], totalComments: 18, resolvedComments: 9, totalMarkers: 8, changesSummary: 'Editorial tighten, first look pass, VFX review notes', significantChanges: del12Changes['ver-d12-002'] },
];

// ============================================================
// Mock Assets (one per deliverable)
// ============================================================

export const mockAssets: Asset[] = [
  {
    id: 'asset-d1',
    projectId: 'project-1',
    deliverableId: 'del-1',
    name: 'S1E01: The Descent',
    description: 'Season premiere — full post-production pipeline',
    type: 'episode',
    versions: del1Versions,
    currentVersionId: 'ver-d1-005',
    createdBy: 'user-1',
    createdAt: '2024-01-20T09:00:00Z',
    updatedAt: '2024-02-28T16:00:00Z',
    totalVersions: 5,
    totalComments: 72,
    lastActivity: '2024-02-28T16:00:00Z',
  },
  {
    id: 'asset-d2',
    projectId: 'project-1',
    deliverableId: 'del-2',
    name: 'S1E02: Beneath the Surface',
    description: 'Currently in review — VFX and color grading in progress',
    type: 'episode',
    versions: del2Versions,
    currentVersionId: 'ver-d2-003',
    createdBy: 'user-1',
    createdAt: '2024-01-25T09:00:00Z',
    updatedAt: '2024-03-02T14:30:00Z',
    totalVersions: 3,
    totalComments: 45,
    lastActivity: '2024-03-02T14:30:00Z',
  },
  {
    id: 'asset-d3',
    projectId: 'project-1',
    deliverableId: 'del-3',
    name: 'S1E03: Riptide',
    description: 'Early stage — editor\'s cut in progress',
    type: 'episode',
    versions: del3Versions,
    currentVersionId: 'ver-d3-002',
    createdBy: 'user-1',
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: '2024-03-03T09:00:00Z',
    totalVersions: 2,
    totalComments: 22,
    lastActivity: '2024-03-03T09:00:00Z',
  },
  {
    id: 'asset-d4',
    projectId: 'project-1',
    deliverableId: 'del-4',
    name: 'S1E04: The Abyss',
    description: 'Early assembly — underwater sequences pending B-cam media ingest',
    type: 'episode',
    versions: del4Versions,
    currentVersionId: 'ver-d4-002',
    createdBy: 'user-1',
    createdAt: '2024-02-20T09:00:00Z',
    updatedAt: '2024-03-08T11:00:00Z',
    totalVersions: 2,
    totalComments: 29,
    lastActivity: '2024-03-08T11:00:00Z',
  },
  {
    id: 'asset-d5',
    projectId: 'project-2',
    deliverableId: 'del-5',
    name: 'Theatrical Cut',
    description: 'Night Runner theatrical master',
    type: 'film',
    versions: del5Versions,
    currentVersionId: 'ver-d5-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 45,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d6',
    projectId: 'project-2',
    deliverableId: 'del-6',
    name: 'IMAX Version',
    description: 'Night Runner IMAX expanded-frame master',
    type: 'film',
    versions: del6Versions,
    currentVersionId: 'ver-d6-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 45,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d7',
    projectId: 'project-2',
    deliverableId: 'del-7',
    name: 'Streaming Version',
    description: 'Night Runner streaming/home-entertainment version',
    type: 'film',
    versions: del7Versions,
    currentVersionId: 'ver-d7-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 45,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d8',
    projectId: 'project-2',
    deliverableId: 'del-8',
    name: 'Airline Version',
    description: 'Night Runner airline compliance edit',
    type: 'film',
    versions: del8Versions,
    currentVersionId: 'ver-d8-002',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 2,
    totalComments: 45,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d9',
    projectId: 'project-3',
    deliverableId: 'del-9',
    name: 'Track 01: Golden Hour',
    description: 'Summer Breeze golden-hour performance visual',
    type: 'sequence',
    versions: del9Versions,
    currentVersionId: 'ver-d9-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 32,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d10',
    projectId: 'project-3',
    deliverableId: 'del-10',
    name: 'Track 02: Coastline',
    description: 'Summer Breeze coastline narrative visual',
    type: 'sequence',
    versions: del10Versions,
    currentVersionId: 'ver-d10-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 32,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d11',
    projectId: 'project-3',
    deliverableId: 'del-11',
    name: 'Track 03: Neon Lights',
    description: 'Summer Breeze neon concert/VFX visual',
    type: 'sequence',
    versions: del11Versions,
    currentVersionId: 'ver-d11-003',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 3,
    totalComments: 32,
    lastActivity: '2024-03-03T10:00:00Z',
  },
  {
    id: 'asset-d12',
    projectId: 'project-3',
    deliverableId: 'del-12',
    name: 'Track 04: Midnight Drive',
    description: 'Summer Breeze performance-heavy midnight visual',
    type: 'sequence',
    versions: del12Versions,
    currentVersionId: 'ver-d12-002',
    createdBy: 'user-1',
    createdAt: '2024-02-18T09:00:00Z',
    updatedAt: '2024-03-03T10:00:00Z',
    totalVersions: 2,
    totalComments: 32,
    lastActivity: '2024-03-03T10:00:00Z',
  }
];

// ============================================================
// Mock Version Comments (deliverable-scoped)
// ============================================================

export const mockVersionComments: VersionComment[] = [
  // del-1 comments
  {
    id: 'comment-d1-001',
    assetId: 'asset-d1',
    versionId: 'ver-d1-002',
    content: 'The cold open restructure works perfectly — much stronger hook now.',
    timecode: '00:00:45:12',
    frame: 1092,
    createdBy: 'user-2',
    createdByName: 'Michael Rodriguez',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael',
    createdAt: '2024-01-29T16:00:00Z',
    status: 'resolved',
    resolvedBy: 'user-5',
    resolvedAt: '2024-01-30T09:00:00Z',
    workflow: 'editing',
    priority: 'low',
    isRelevantToCurrentVersion: false,
  },
  {
    id: 'comment-d1-002',
    assetId: 'asset-d1',
    versionId: 'ver-d1-003',
    content: 'VFX transition into the deep water is stunning. Approved.',
    timecode: '00:35:50:00',
    frame: 51600,
    createdBy: 'user-1',
    createdByName: 'Sarah Chen',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    createdAt: '2024-02-08T10:00:00Z',
    status: 'resolved',
    workflow: 'vfx',
    priority: 'low',
    isRelevantToCurrentVersion: false,
  },
  {
    id: 'comment-d1-003',
    assetId: 'asset-d1',
    versionId: 'ver-d1-005',
    content: 'Final QC passed — ready for streaming delivery.',
    createdBy: 'user-4',
    createdByName: 'Lisa Wang',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Lisa',
    createdAt: '2024-02-28T14:00:00Z',
    status: 'resolved',
    resolvedBy: 'user-4',
    resolvedAt: '2024-02-28T14:00:00Z',
    workflow: 'qc',
    priority: 'low',
    isRelevantToCurrentVersion: true,
  },

  // del-2 comments
  {
    id: 'comment-d2-001',
    assetId: 'asset-d2',
    versionId: 'ver-d2-002',
    content: 'Audio sync drifts by ~3 frames during the lair entrance. Needs fix before final.',
    timecode: '00:18:45:08',
    frame: 26948,
    annotation: { type: 'rectangle', coordinates: [450, 300, 600, 450], color: '#ff6b6b' },
    createdBy: 'user-9',
    createdByName: 'Marcus Johnson',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus',
    createdAt: '2024-02-14T17:30:00Z',
    status: 'open',
    workflow: 'sound-design',
    priority: 'high',
    isRelevantToCurrentVersion: true,
    migratedToVersionIds: ['ver-d2-003'],
  },
  {
    id: 'comment-d2-002',
    assetId: 'asset-d2',
    versionId: 'ver-d2-003',
    content: 'Creature VFX still using temp plates — need final renders before review sign-off.',
    timecode: '00:32:15:00',
    frame: 46440,
    createdBy: 'user-6',
    createdByName: 'James Liu',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=James',
    createdAt: '2024-02-28T14:30:00Z',
    status: 'open',
    workflow: 'vfx',
    priority: 'high',
    isRelevantToCurrentVersion: true,
  },
  {
    id: 'comment-d2-003',
    assetId: 'asset-d2',
    versionId: 'ver-d2-003',
    content: 'Color grade on the lair interior looks too warm — should match the cold palette of ep 1.',
    timecode: '00:26:00:00',
    frame: 37440,
    createdBy: 'user-8',
    createdByName: 'David Park',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David',
    createdAt: '2024-03-01T10:00:00Z',
    status: 'open',
    workflow: 'color',
    priority: 'medium',
    isRelevantToCurrentVersion: true,
  },

  // del-3 comments
  {
    id: 'comment-d3-001',
    assetId: 'asset-d3',
    versionId: 'ver-d3-001',
    content: 'Runtime is way too long at 65 min — we need to cut at least 5 minutes.',
    createdBy: 'user-2',
    createdByName: 'Michael Rodriguez',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Michael',
    createdAt: '2024-02-02T10:00:00Z',
    status: 'resolved',
    resolvedBy: 'user-5',
    resolvedAt: '2024-02-28T14:00:00Z',
    workflow: 'editing',
    priority: 'high',
    isRelevantToCurrentVersion: false,
  },
  {
    id: 'comment-d3-002',
    assetId: 'asset-d3',
    versionId: 'ver-d3-002',
    content: 'Act 2 restructure is a big improvement. Moving the UD entry earlier creates better tension.',
    timecode: '00:20:00:00',
    frame: 28800,
    createdBy: 'user-1',
    createdByName: 'Sarah Chen',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    createdAt: '2024-03-01T09:00:00Z',
    status: 'open',
    workflow: 'editing',
    priority: 'low',
    isRelevantToCurrentVersion: true,
  },
  {
    id: 'comment-d3-003',
    assetId: 'asset-d3',
    versionId: 'ver-d3-002',
    content: 'We need VFX breakdown before the next version — 28 shots identified so far.',
    createdBy: 'user-6',
    createdByName: 'James Liu',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=James',
    createdAt: '2024-03-02T11:00:00Z',
    status: 'open',
    workflow: 'vfx',
    priority: 'high',
    isRelevantToCurrentVersion: true,
  },

  // del-4 comments
  {
    id: 'comment-d4-001',
    assetId: 'asset-d4',
    versionId: 'ver-d4-001',
    content: 'Assembly is 67 minutes — way too long. We need to lose at least 3 minutes before rough cut review.',
    createdBy: 'user-1',
    createdByName: 'Sarah Chen',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    createdAt: '2024-02-21T09:00:00Z',
    status: 'resolved',
    resolvedBy: 'user-5',
    resolvedAt: '2024-03-05T14:00:00Z',
    workflow: 'editing',
    priority: 'high',
    isRelevantToCurrentVersion: false,
  },
  {
    id: 'comment-d4-002',
    assetId: 'asset-d4',
    versionId: 'ver-d4-001',
    content: 'B-cam footage from the underwater shoot is still missing — can\'t evaluate the deep-sea sequences properly.',
    createdBy: 'user-7',
    createdByName: 'Chris Taylor',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Chris',
    createdAt: '2024-02-21T11:00:00Z',
    status: 'open',
    workflow: 'editing',
    priority: 'critical',
    isRelevantToCurrentVersion: true,
    migratedToVersionIds: ['ver-d4-002'],
  },
  {
    id: 'comment-d4-003',
    assetId: 'asset-d4',
    versionId: 'ver-d4-001',
    content: 'Submarine interior dialogue in act 1 is redundant — same exposition was covered in ep 3 climax.',
    timecode: '00:15:00:00',
    frame: 21600,
    createdBy: 'user-5',
    createdByName: 'Alex Kim',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex',
    createdAt: '2024-02-22T14:00:00Z',
    status: 'resolved',
    resolvedBy: 'user-5',
    resolvedAt: '2024-03-05T14:30:00Z',
    workflow: 'editing',
    priority: 'medium',
    isRelevantToCurrentVersion: false,
  },
  {
    id: 'comment-d4-004',
    assetId: 'asset-d4',
    versionId: 'ver-d4-002',
    content: 'Bioluminescent cave VFX plates look promising but need particle density increased — too sparse at 4K.',
    timecode: '00:28:15:00',
    frame: 40680,
    annotation: { type: 'rectangle', coordinates: [300, 200, 700, 500], color: '#ec4899' },
    createdBy: 'user-6',
    createdByName: 'James Liu',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=James',
    createdAt: '2024-03-06T15:00:00Z',
    status: 'open',
    workflow: 'vfx',
    priority: 'high',
    isRelevantToCurrentVersion: true,
  },
  {
    id: 'comment-d4-005',
    assetId: 'asset-d4',
    versionId: 'ver-d4-002',
    content: 'Act 3 restructure works much better — creature encounter at 42 min creates strong cliffhanger setup for ep 5.',
    timecode: '00:42:00:00',
    frame: 60480,
    createdBy: 'user-1',
    createdByName: 'Sarah Chen',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah',
    createdAt: '2024-03-07T10:00:00Z',
    status: 'open',
    workflow: 'editing',
    priority: 'low',
    isRelevantToCurrentVersion: true,
  },
  {
    id: 'comment-d4-006',
    assetId: 'asset-d4',
    versionId: 'ver-d4-002',
    content: 'Hydrophone recordings aren\'t integrated yet — we\'ll need those before any meaningful sound review.',
    createdBy: 'user-9',
    createdByName: 'Marcus Johnson',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus',
    createdAt: '2024-03-07T14:00:00Z',
    status: 'open',
    workflow: 'sound-design',
    priority: 'medium',
    isRelevantToCurrentVersion: true,
  },
  {
    id: 'comment-d4-007',
    assetId: 'asset-d4',
    versionId: 'ver-d4-002',
    content: 'Need to develop the teal/cyan underwater color palette before next version — look dev session scheduled for next week.',
    createdBy: 'user-8',
    createdByName: 'David Park',
    createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=David',
    createdAt: '2024-03-08T09:00:00Z',
    status: 'open',
    workflow: 'color',
    priority: 'medium',
    isRelevantToCurrentVersion: true,
  },
  { id: 'comment-d5-001', assetId: 'asset-d5', versionId: 'ver-d5-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'resolved', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: false },
  { id: 'comment-d5-002', assetId: 'asset-d5', versionId: 'ver-d5-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'resolved', workflow: 'vfx', priority: 'low', isRelevantToCurrentVersion: true },
  { id: 'comment-d5-003', assetId: 'asset-d5', versionId: 'ver-d5-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-9', createdByName: 'Marcus Johnson', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus', createdAt: '2024-03-02T16:00:00Z', status: 'resolved', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d6-001', assetId: 'asset-d6', versionId: 'ver-d6-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'open', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d6-002', assetId: 'asset-d6', versionId: 'ver-d6-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'open', workflow: 'vfx', priority: 'high', isRelevantToCurrentVersion: true },
  { id: 'comment-d6-003', assetId: 'asset-d6', versionId: 'ver-d6-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-9', createdByName: 'Marcus Johnson', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus', createdAt: '2024-03-02T16:00:00Z', status: 'open', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d7-001', assetId: 'asset-d7', versionId: 'ver-d7-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'open', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d7-002', assetId: 'asset-d7', versionId: 'ver-d7-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'open', workflow: 'vfx', priority: 'high', isRelevantToCurrentVersion: true },
  { id: 'comment-d7-003', assetId: 'asset-d7', versionId: 'ver-d7-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-9', createdByName: 'Marcus Johnson', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus', createdAt: '2024-03-02T16:00:00Z', status: 'open', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d8-001', assetId: 'asset-d8', versionId: 'ver-d8-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'open', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d8-002', assetId: 'asset-d8', versionId: 'ver-d8-002', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'open', workflow: 'vfx', priority: 'high', isRelevantToCurrentVersion: true },
  { id: 'comment-d8-003', assetId: 'asset-d8', versionId: 'ver-d8-002', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-9', createdByName: 'Marcus Johnson', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus', createdAt: '2024-03-02T16:00:00Z', status: 'open', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d9-001', assetId: 'asset-d9', versionId: 'ver-d9-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'resolved', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: false },
  { id: 'comment-d9-002', assetId: 'asset-d9', versionId: 'ver-d9-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'resolved', workflow: 'vfx', priority: 'low', isRelevantToCurrentVersion: true },
  { id: 'comment-d9-003', assetId: 'asset-d9', versionId: 'ver-d9-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-11', createdByName: 'Isabella Martinez', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Isabella', createdAt: '2024-03-02T16:00:00Z', status: 'resolved', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d10-001', assetId: 'asset-d10', versionId: 'ver-d10-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'resolved', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: false },
  { id: 'comment-d10-002', assetId: 'asset-d10', versionId: 'ver-d10-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'resolved', workflow: 'vfx', priority: 'low', isRelevantToCurrentVersion: true },
  { id: 'comment-d10-003', assetId: 'asset-d10', versionId: 'ver-d10-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-11', createdByName: 'Isabella Martinez', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Isabella', createdAt: '2024-03-02T16:00:00Z', status: 'resolved', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d11-001', assetId: 'asset-d11', versionId: 'ver-d11-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'open', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d11-002', assetId: 'asset-d11', versionId: 'ver-d11-003', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'open', workflow: 'vfx', priority: 'high', isRelevantToCurrentVersion: true },
  { id: 'comment-d11-003', assetId: 'asset-d11', versionId: 'ver-d11-003', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-11', createdByName: 'Isabella Martinez', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Isabella', createdAt: '2024-03-02T16:00:00Z', status: 'open', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d12-001', assetId: 'asset-d12', versionId: 'ver-d12-002', content: 'Editorial pacing is stronger, but please confirm the transition around the midpoint.', timecode: '00:12:20:00', frame: 17760, createdBy: 'user-1', createdByName: 'Sarah Chen', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', createdAt: '2024-02-27T09:00:00Z', status: 'open', workflow: 'editing', priority: 'medium', isRelevantToCurrentVersion: true },
  { id: 'comment-d12-002', assetId: 'asset-d12', versionId: 'ver-d12-002', content: 'Latest version needs a final look at VFX edges and delivery audio levels before lock.', timecode: '00:24:10:00', frame: 34704, annotation: { type: 'rectangle', coordinates: [410, 210, 780, 520], color: '#ec4899' }, createdBy: 'user-6', createdByName: 'Jordan Lee', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jordan', createdAt: '2024-03-02T14:00:00Z', status: 'open', workflow: 'vfx', priority: 'high', isRelevantToCurrentVersion: true },
  { id: 'comment-d12-003', assetId: 'asset-d12', versionId: 'ver-d12-002', content: 'Mix check complete for dialogue/music balance. Please keep this note with the current review version.', timecode: '00:03:40:00', frame: 5280, createdBy: 'user-11', createdByName: 'Isabella Martinez', createdByAvatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Isabella', createdAt: '2024-03-02T16:00:00Z', status: 'open', workflow: 'sound-design', priority: 'medium', isRelevantToCurrentVersion: true }
];

// ============================================================
// Mock Timeline Markers (deliverable-scoped)
// ============================================================

export const mockTimelineMarkers: TimelineMarker[] = [
  // del-1 markers
  {
    id: 'marker-d1-001', assetId: 'asset-d1', versionId: 'ver-d1-002',
    name: 'Act 1 Break', description: 'End of first act — Marlowe discovers the signal',
    timecode: '00:14:00:00', frame: 20160, color: '#4f46e5',
    type: 'chapter', createdBy: 'user-5', createdAt: '2024-01-28T15:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d1-002', assetId: 'asset-d1', versionId: 'ver-d1-003',
    name: 'Deep Water VFX', description: 'Major VFX transition sequence',
    timecode: '00:35:30:00', frame: 51120, color: '#ec4899',
    type: 'vfx-shot', workflow: 'vfx', createdBy: 'user-6', createdAt: '2024-02-06T12:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d1-003', assetId: 'asset-d1', versionId: 'ver-d1-005',
    name: 'Final Color Check', description: 'Night sequence grade verification',
    timecode: '00:08:00:00', frame: 11520, color: '#8b5cf6',
    type: 'color-grade', workflow: 'color', createdBy: 'user-8', createdAt: '2024-02-25T09:30:00Z', persistAcrossVersions: false,
  },

  // del-2 markers
  {
    id: 'marker-d2-001', assetId: 'asset-d2', versionId: 'ver-d2-002',
    name: 'Cavern Reveal', description: 'Key dramatic reveal — music cue critical',
    timecode: '00:18:30:00', frame: 26640, color: '#ef4444',
    type: 'chapter', createdBy: 'user-5', createdAt: '2024-02-10T16:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d2-002', assetId: 'asset-d2', versionId: 'ver-d2-003',
    name: 'Creature VFX', description: 'Complex particle system — 12 VFX shots',
    timecode: '00:32:00:00', frame: 46080, color: '#ec4899',
    type: 'vfx-shot', workflow: 'vfx', createdBy: 'user-6', createdAt: '2024-02-25T14:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d2-003', assetId: 'asset-d2', versionId: 'ver-d2-003',
    name: 'Audio Sync Issue', description: 'Known drift at lair entrance',
    timecode: '00:18:45:00', frame: 26940, color: '#f97316',
    type: 'audio-cue', workflow: 'sound-design', createdBy: 'user-9', createdAt: '2024-02-28T09:30:00Z', persistAcrossVersions: true,
  },

  // del-3 markers
  {
    id: 'marker-d3-001', assetId: 'asset-d3', versionId: 'ver-d3-002',
    name: 'Deep Water Entry', description: 'Major VFX sequence — entry point restructured',
    timecode: '00:20:00:00', frame: 28800, color: '#ec4899',
    type: 'vfx-shot', workflow: 'vfx', createdBy: 'user-6', createdAt: '2024-03-01T10:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d3-002', assetId: 'asset-d3', versionId: 'ver-d3-002',
    name: 'Temp Score Start', description: 'Placeholder score begins here',
    timecode: '00:05:00:00', frame: 7200, color: '#f97316',
    type: 'audio-cue', workflow: 'sound-design', createdBy: 'user-9', createdAt: '2024-03-01T11:00:00Z', persistAcrossVersions: false,
  },

  // del-4 markers
  {
    id: 'marker-d4-001', assetId: 'asset-d4', versionId: 'ver-d4-001',
    name: 'Submarine Entry', description: 'Crew enters submarine — key dramatic beat',
    timecode: '00:08:30:00', frame: 12240, color: '#4f46e5',
    type: 'chapter', createdBy: 'user-7', createdAt: '2024-02-20T14:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d4-002', assetId: 'asset-d4', versionId: 'ver-d4-001',
    name: 'Deep Dive Begins', description: 'Submarine crosses depth threshold — VFX transition needed',
    timecode: '00:22:00:00', frame: 31680, color: '#ec4899',
    type: 'vfx-shot', workflow: 'vfx', createdBy: 'user-6', createdAt: '2024-02-21T10:00:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d4-003', assetId: 'asset-d4', versionId: 'ver-d4-002',
    name: 'Bioluminescent Cave', description: 'Major VFX sequence — temp plates added, 8 CG shots',
    timecode: '00:28:00:00', frame: 40320, color: '#ec4899',
    type: 'vfx-shot', workflow: 'vfx', createdBy: 'user-6', createdAt: '2024-03-06T11:30:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d4-004', assetId: 'asset-d4', versionId: 'ver-d4-002',
    name: 'Creature Encounter', description: 'Act 3 climax — repositioned for pacing',
    timecode: '00:42:00:00', frame: 60480, color: '#ef4444',
    type: 'chapter', createdBy: 'user-5', createdAt: '2024-03-06T15:30:00Z', persistAcrossVersions: true,
  },
  {
    id: 'marker-d4-005', assetId: 'asset-d4', versionId: 'ver-d4-002',
    name: 'Hydrophone Cue Point', description: 'Insert hydrophone ambience here — recordings pending',
    timecode: '00:18:00:00', frame: 25920, color: '#f97316',
    type: 'audio-cue', workflow: 'sound-design', createdBy: 'user-9', createdAt: '2024-03-07T14:30:00Z', persistAcrossVersions: false,
  },
  {
    id: 'marker-d4-006', assetId: 'asset-d4', versionId: 'ver-d4-002',
    name: 'Color Look Dev Reference', description: 'Teal/cyan palette target — match to storyboard frame 47',
    timecode: '00:30:00:00', frame: 43200, color: '#8b5cf6',
    type: 'color-grade', workflow: 'color', createdBy: 'user-8', createdAt: '2024-03-08T09:30:00Z', persistAcrossVersions: false,
  },
];

// ============================================================
// Helper Functions
// ============================================================

export const getAssetById = (assetId: string): Asset | undefined => {
  return mockAssets.find(a => a.id === assetId);
};

export const getAssetByDeliverableId = (deliverableId: string): Asset | undefined => {
  return mockAssets.find(a => a.deliverableId === deliverableId);
};

export const getVersionById = (versionId: string): AssetVersion | undefined => {
  for (const asset of mockAssets) {
    const version = asset.versions.find(v => v.id === versionId);
    if (version) return version;
  }
  return undefined;
};

export const getVersionsByAssetId = (assetId: string): AssetVersion[] => {
  const asset = mockAssets.find(a => a.id === assetId);
  return asset?.versions || [];
};

export const getCommentsForVersion = (versionId: string): VersionComment[] => {
  return mockVersionComments.filter(c => c.versionId === versionId);
};

export const getMarkersForVersion = (versionId: string): TimelineMarker[] => {
  return mockTimelineMarkers.filter(m => m.versionId === versionId);
};

export const getVersionChildren = (versionId: string): AssetVersion[] => {
  const version = getVersionById(versionId);
  if (!version) return [];
  
  return version.childVersionIds
    .map(id => getVersionById(id))
    .filter((v): v is AssetVersion => v !== undefined);
};

export const getVersionParent = (versionId: string): AssetVersion | undefined => {
  const version = getVersionById(versionId);
  if (!version || !version.parentVersionId) return undefined;
  
  return getVersionById(version.parentVersionId);
};

// Legacy compat — old code imported mockAssetFiles directly
export const mockAssetFiles = [...del1Files, ...del2Files, ...del3Files, ...del4Files];
export const mockAssetVersions = [...del1Versions, ...del2Versions, ...del3Versions, ...del4Versions];

// ============================================================
// Timeline Change Regions for visual comparison
// Keyed by "versionA-id|versionB-id"
// ============================================================

export const mockTimelineChangeRegions: Record<string, TimelineChangeRegion[]> = {
  // v1.0 → v2.0 (Editor's Cut) for del-1
  'ver-d1-001|ver-d1-002': [
    { id: 'tcr-d1-01', type: 'edit', workflow: 'editing', description: 'Cold open trimmed by 30s — tighter hook', startPosition: 0.0, endPosition: 0.014, startTimecode: '00:00:00:00', endTimecode: '00:00:52:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d1-02', type: 'deletion', workflow: 'editing', description: 'Removed redundant exposition — act 1', startPosition: 0.198, endPosition: 0.22, startTimecode: '00:12:15:00', endTimecode: '00:13:35:00', side: 'a', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d1-03', type: 'modification', workflow: 'editing', description: 'Re-timed montage for pacing', startPosition: 0.35, endPosition: 0.38, startTimecode: '00:21:40:00', endTimecode: '00:23:30:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d1-04', type: 'modification', workflow: 'color', description: 'First color pass on night exterior', startPosition: 0.42, endPosition: 0.48, startTimecode: '00:26:00:00', endTimecode: '00:29:40:00', side: 'b', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d1-05', type: 'addition', workflow: 'vfx', description: 'Temp VFX plates for deep-water glimpse', startPosition: 0.72, endPosition: 0.76, startTimecode: '00:44:30:00', endTimecode: '00:46:58:00', side: 'b', changedBy: 'user-6', changedByName: 'James Liu' },
  ],
  // v2.0 → v3.0 (Producer's Cut) for del-1
  'ver-d1-002|ver-d1-003': [
    { id: 'tcr-d1-06', type: 'modification', workflow: 'editing', description: 'Reordered Captain Marlowe\'s flashback for better reveal', startPosition: 0.34, endPosition: 0.40, startTimecode: '00:21:00:00', endTimecode: '00:24:40:00', side: 'both', changedBy: 'user-1', changedByName: 'Sarah Chen' },
    { id: 'tcr-d1-07', type: 'addition', workflow: 'vfx', description: 'Extended deep-water transition — new VFX plate', startPosition: 0.57, endPosition: 0.62, startTimecode: '00:35:10:00', endTimecode: '00:38:15:00', side: 'b', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d1-08', type: 'modification', workflow: 'color', description: 'Color grade refined on all night sequences', startPosition: 0.10, endPosition: 0.15, startTimecode: '00:06:10:00', endTimecode: '00:09:15:00', side: 'both', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d1-09', type: 'modification', workflow: 'color', description: 'Lab scene color consistency pass', startPosition: 0.75, endPosition: 0.80, startTimecode: '00:46:15:00', endTimecode: '00:49:20:00', side: 'both', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d1-10', type: 'addition', workflow: 'sound-design', description: 'Temp sound design for deep-water ambience', startPosition: 0.57, endPosition: 0.70, startTimecode: '00:35:10:00', endTimecode: '00:43:10:00', side: 'b', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
    { id: 'tcr-d1-11', type: 'edit', workflow: 'editing', description: 'Tightened dialogue in car scene', startPosition: 0.85, endPosition: 0.88, startTimecode: '00:52:25:00', endTimecode: '00:54:15:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
  ],
  // v3.0 → v4.0 (Final Delivery Master) for del-1
  'ver-d1-003|ver-d1-005': [
    { id: 'tcr-d1-12', type: 'modification', workflow: 'color', description: 'Final color pass — night sequences to streaming P3 spec', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:50:00', endTimecode: '00:09:35:00', side: 'both', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d1-13', type: 'modification', workflow: 'color', description: 'Final color — deep-water sequences', startPosition: 0.55, endPosition: 0.68, startTimecode: '00:33:00:00', endTimecode: '00:40:48:00', side: 'both', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d1-14', type: 'modification', workflow: 'vfx', description: 'All VFX shots finalized — 42 shots delivered', startPosition: 0.30, endPosition: 0.32, startTimecode: '00:18:00:00', endTimecode: '00:19:12:00', side: 'both', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d1-15', type: 'modification', workflow: 'vfx', description: 'VFX finalized — deep-water portal', startPosition: 0.57, endPosition: 0.60, startTimecode: '00:34:12:00', endTimecode: '00:36:00:00', side: 'both', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d1-16', type: 'modification', workflow: 'sound-design', description: 'Audio mastered to -24 LUFS — full Atmos mix', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
    { id: 'tcr-d1-17', type: 'addition', workflow: 'qc', description: 'QC technical review annotations', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'b', changedBy: 'user-4', changedByName: 'Lisa Wang' },
  ],
  // v1.0 → v2.0 for del-2
  'ver-d2-001|ver-d2-002': [
    { id: 'tcr-d2-01', type: 'edit', workflow: 'editing', description: 'Tightened cavern reveal sequence', startPosition: 0.30, endPosition: 0.36, startTimecode: '00:17:25:00', endTimecode: '00:20:55:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d2-02', type: 'addition', workflow: 'vfx', description: 'Temp VFX for creature emergence sequence', startPosition: 0.54, endPosition: 0.60, startTimecode: '00:31:20:00', endTimecode: '00:34:50:00', side: 'b', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d2-03', type: 'modification', workflow: 'color', description: 'First color pass — cavern interior', startPosition: 0.40, endPosition: 0.50, startTimecode: '00:23:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d2-04', type: 'deletion', workflow: 'editing', description: 'Cut slow establishing shot of lab', startPosition: 0.12, endPosition: 0.14, startTimecode: '00:06:55:00', endTimecode: '00:08:05:00', side: 'a', changedBy: 'user-5', changedByName: 'Alex Kim' },
  ],
  // v2.0 → v3.0 for del-2
  'ver-d2-002|ver-d2-003': [
    { id: 'tcr-d2-05', type: 'modification', workflow: 'editing', description: 'Extended cavern exploration scene per producer notes', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:25:00', endTimecode: '00:29:00:00', side: 'both', changedBy: 'user-1', changedByName: 'Sarah Chen' },
    { id: 'tcr-d2-06', type: 'modification', workflow: 'vfx', description: 'Updated creature VFX — still temp', startPosition: 0.54, endPosition: 0.58, startTimecode: '00:31:20:00', endTimecode: '00:33:40:00', side: 'both', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d2-07', type: 'modification', workflow: 'color', description: 'Color pass on cavern interior — flagged as too warm', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:25:00', endTimecode: '00:29:00:00', side: 'both', changedBy: 'user-8', changedByName: 'David Park' },
    { id: 'tcr-d2-08', type: 'edit', workflow: 'editing', description: 'Tightened cavern dialogue in act 3', startPosition: 0.72, endPosition: 0.76, startTimecode: '00:41:45:00', endTimecode: '00:44:05:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
  ],
  // v1.0 → v2.0 for del-3
  'ver-d3-001|ver-d3-002': [
    { id: 'tcr-d3-01', type: 'edit', workflow: 'editing', description: 'Restructured act 2 — moved deep-water entry earlier', startPosition: 0.28, endPosition: 0.40, startTimecode: '00:18:10:00', endTimecode: '00:26:00:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d3-02', type: 'deletion', workflow: 'editing', description: 'Cut extended hallway scene for runtime', startPosition: 0.15, endPosition: 0.18, startTimecode: '00:09:45:00', endTimecode: '00:11:42:00', side: 'a', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d3-03', type: 'addition', workflow: 'sound-design', description: 'Temp score placeholders for key scenes', startPosition: 0.07, endPosition: 0.12, startTimecode: '00:04:30:00', endTimecode: '00:07:48:00', side: 'b', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
    { id: 'tcr-d3-04', type: 'addition', workflow: 'sound-design', description: 'Temp score — deep-water ambience', startPosition: 0.32, endPosition: 0.45, startTimecode: '00:20:50:00', endTimecode: '00:29:15:00', side: 'b', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
  ],
  // v1.0 → v2.0 (Rough Cut WIP) for del-4
  'ver-d4-001|ver-d4-002': [
    { id: 'tcr-d4-01', type: 'edit', workflow: 'editing', description: 'Trimmed cold open — removed slow underwater pan', startPosition: 0.0, endPosition: 0.02, startTimecode: '00:00:00:00', endTimecode: '00:01:20:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d4-02', type: 'deletion', workflow: 'editing', description: 'Cut redundant submarine interior dialogue', startPosition: 0.22, endPosition: 0.26, startTimecode: '00:14:45:00', endTimecode: '00:17:25:00', side: 'a', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d4-03', type: 'modification', workflow: 'editing', description: 'Restructured act 3 — creature encounter moved earlier', startPosition: 0.62, endPosition: 0.72, startTimecode: '00:41:30:00', endTimecode: '00:48:10:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d4-04', type: 'addition', workflow: 'vfx', description: 'Temp VFX plates — bioluminescent cave reveal (8 CG shots)', startPosition: 0.40, endPosition: 0.48, startTimecode: '00:26:50:00', endTimecode: '00:32:10:00', side: 'b', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d4-05', type: 'addition', workflow: 'vfx', description: 'Temp VFX — submarine depth gauge HUD overlay', startPosition: 0.30, endPosition: 0.33, startTimecode: '00:20:05:00', endTimecode: '00:22:05:00', side: 'b', changedBy: 'user-6', changedByName: 'James Liu' },
    { id: 'tcr-d4-06', type: 'edit', workflow: 'editing', description: 'Tightened crew argument scene — removed pauses', startPosition: 0.50, endPosition: 0.54, startTimecode: '00:33:25:00', endTimecode: '00:36:05:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d4-07', type: 'modification', workflow: 'editing', description: 'Adjusted cliffhanger ending — added 8s hold on final frame', startPosition: 0.96, endPosition: 1.0, startTimecode: '00:64:10:00', endTimecode: '00:67:00:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
  ],
  'ver-d5-001|ver-d5-002': [
    { id: 'tcr-d5-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d5-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-8', changedByName: 'Priya Patel' },
  ],
  'ver-d5-002|ver-d5-003': [
    { id: 'tcr-d5-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d5-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
  ],
  'ver-d6-001|ver-d6-002': [
    { id: 'tcr-d6-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d6-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-8', changedByName: 'Priya Patel' },
  ],
  'ver-d6-002|ver-d6-003': [
    { id: 'tcr-d6-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d6-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
  ],
  'ver-d7-001|ver-d7-002': [
    { id: 'tcr-d7-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d7-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-8', changedByName: 'Priya Patel' },
  ],
  'ver-d7-002|ver-d7-003': [
    { id: 'tcr-d7-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d7-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-9', changedByName: 'Marcus Johnson' },
  ],
  'ver-d8-001|ver-d8-002': [
    { id: 'tcr-d8-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-5', changedByName: 'Alex Kim' },
    { id: 'tcr-d8-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-8', changedByName: 'Priya Patel' },
  ],
  'ver-d9-001|ver-d9-002': [
    { id: 'tcr-d9-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-14', changedByName: 'Chris Taylor' },
    { id: 'tcr-d9-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-12', changedByName: 'Ethan Garcia' },
  ],
  'ver-d9-002|ver-d9-003': [
    { id: 'tcr-d9-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d9-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-11', changedByName: 'Isabella Martinez' },
  ],
  'ver-d10-001|ver-d10-002': [
    { id: 'tcr-d10-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-14', changedByName: 'Chris Taylor' },
    { id: 'tcr-d10-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-12', changedByName: 'Ethan Garcia' },
  ],
  'ver-d10-002|ver-d10-003': [
    { id: 'tcr-d10-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d10-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-11', changedByName: 'Isabella Martinez' },
  ],
  'ver-d11-001|ver-d11-002': [
    { id: 'tcr-d11-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-14', changedByName: 'Chris Taylor' },
    { id: 'tcr-d11-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-12', changedByName: 'Ethan Garcia' },
  ],
  'ver-d11-002|ver-d11-003': [
    { id: 'tcr-d11-03', type: 'addition', workflow: 'vfx', description: 'Final VFX review plate integrated', startPosition: 0.42, endPosition: 0.50, startTimecode: '00:24:10:00', endTimecode: '00:29:00:00', side: 'b', changedBy: 'user-6', changedByName: 'Jordan Lee' },
    { id: 'tcr-d11-04', type: 'modification', workflow: 'sound-design', description: 'Dialogue/music balance updated for review master', startPosition: 0.0, endPosition: 1.0, startTimecode: '00:00:00:00', endTimecode: '01:00:00:00', side: 'both', changedBy: 'user-11', changedByName: 'Isabella Martinez' },
  ],
  'ver-d12-001|ver-d12-002': [
    { id: 'tcr-d12-01', type: 'edit', workflow: 'editing', description: 'Pacing tightened between assembly and review cut', startPosition: 0.08, endPosition: 0.16, startTimecode: '00:04:30:00', endTimecode: '00:09:30:00', side: 'both', changedBy: 'user-14', changedByName: 'Chris Taylor' },
    { id: 'tcr-d12-02', type: 'modification', workflow: 'color', description: 'Look development applied for project-specific tone', startPosition: 0.28, endPosition: 0.38, startTimecode: '00:16:00:00', endTimecode: '00:22:00:00', side: 'b', changedBy: 'user-12', changedByName: 'Ethan Garcia' },
  ]
};

/**
 * Get timeline change regions for a pair of versions.
 * Tries both orderings (A|B and B|A) and flips sides if needed.
 */
export const getTimelineChangeRegions = (
  versionAId: string,
  versionBId: string,
): TimelineChangeRegion[] => {
  const key = `${versionAId}|${versionBId}`;
  if (mockTimelineChangeRegions[key]) {
    return mockTimelineChangeRegions[key];
  }
  // Try reversed
  const reverseKey = `${versionBId}|${versionAId}`;
  if (mockTimelineChangeRegions[reverseKey]) {
    return mockTimelineChangeRegions[reverseKey].map(r => ({
      ...r,
      side: r.side === 'a' ? 'b' as const : r.side === 'b' ? 'a' as const : 'both' as const,
    }));
  }
  return [];
};
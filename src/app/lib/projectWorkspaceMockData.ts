// Mock data specifically for Project Workspace functionality

export interface FileVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  fileSize: string;
  uploadedBy: string;
  uploadedAt: string;
  storageProvider: 'dropbox' | 'google-drive' | 'frame-io' | 'local';
  storagePath: string;
  duration?: string;
  resolution?: string;
  codec?: string;
  notes?: string;
  isCurrentVersion: boolean;
}

export interface WorkflowStatus {
  id: string;
  name: string;
  status: 'not-started' | 'in-progress' | 'review' | 'approved' | 'blocked';
  assignedTo: string[];
  dueDate?: string;
  progress: number;
  notes: string;
  lastUpdated: string;
}

export interface TimelineComment {
  id: string;
  timecode: string;
  timeInSeconds: number;
  userName: string;
  userAvatar: string;
  content: string;
  createdAt: string;
  workflow?: string;
  resolved: boolean;
  replies: TimelineCommentReply[];
}

export interface TimelineCommentReply {
  id: string;
  userName: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface ExternalStorageLink {
  id: string;
  provider: 'dropbox' | 'google-drive' | 'frame-io' | 'box' | 'onedrive';
  folderPath: string;
  linkedBy: string;
  linkedAt: string;
  fileCount: number;
  totalSize: string;
  isActive: boolean;
}

// Mock file versions
export const mockFileVersions: FileVersion[] = [
  {
    id: 'v-1',
    versionNumber: 5,
    fileName: 'DarkWaters_Final_v5.mov',
    fileSize: '12.4 GB',
    uploadedBy: 'Sarah Chen',
    uploadedAt: '2026-01-18T14:30:00Z',
    storageProvider: 'dropbox',
    storagePath: '/Projects/DarkWaters/Finals/v5/',
    duration: '05:20:00',
    resolution: '4K (3840x2160)',
    codec: 'ProRes 422 HQ',
    notes: 'Color grading complete, VFX approved',
    isCurrentVersion: true,
  },
  {
    id: 'v-2',
    versionNumber: 4,
    fileName: 'DarkWaters_Final_v4.mov',
    fileSize: '12.1 GB',
    uploadedBy: 'Mike Johnson',
    uploadedAt: '2026-01-17T11:20:00Z',
    storageProvider: 'dropbox',
    storagePath: '/Projects/DarkWaters/Finals/v4/',
    duration: '05:20:00',
    resolution: '4K (3840x2160)',
    codec: 'ProRes 422 HQ',
    notes: 'VFX shots updated',
    isCurrentVersion: false,
  },
  {
    id: 'v-3',
    versionNumber: 3,
    fileName: 'DarkWaters_Final_v3.mov',
    fileSize: '11.9 GB',
    uploadedBy: 'Sarah Chen',
    uploadedAt: '2026-01-16T09:15:00Z',
    storageProvider: 'frame-io',
    storagePath: '/DarkWaters/Review/v3/',
    duration: '05:20:00',
    resolution: '4K (3840x2160)',
    codec: 'ProRes 422 HQ',
    notes: 'First color pass',
    isCurrentVersion: false,
  },
  {
    id: 'v-4',
    versionNumber: 2,
    fileName: 'DarkWaters_Edit_v2.mov',
    fileSize: '11.5 GB',
    uploadedBy: 'Emma Davis',
    uploadedAt: '2026-01-15T16:00:00Z',
    storageProvider: 'google-drive',
    storagePath: '/PostFlow/DarkWaters/Edits/',
    duration: '05:18:00',
    resolution: '4K (3840x2160)',
    codec: 'ProRes 422',
    notes: 'Picture lock',
    isCurrentVersion: false,
  },
  {
    id: 'v-5',
    versionNumber: 1,
    fileName: 'DarkWaters_Edit_v1.mov',
    fileSize: '11.2 GB',
    uploadedBy: 'Emma Davis',
    uploadedAt: '2026-01-14T10:30:00Z',
    storageProvider: 'google-drive',
    storagePath: '/PostFlow/DarkWaters/Edits/',
    duration: '05:15:00',
    resolution: '4K (3840x2160)',
    codec: 'ProRes 422',
    notes: 'Initial edit assembly',
    isCurrentVersion: false,
  },
];

// Mock workflow statuses
export const mockWorkflowStatuses: WorkflowStatus[] = [
  {
    id: 'wf-edit',
    name: 'Editing',
    status: 'approved',
    assignedTo: ['Emma Davis', 'Sarah Chen'],
    dueDate: '2026-01-15T23:59:00Z',
    progress: 100,
    notes: 'Picture locked, ready for next stages',
    lastUpdated: '2026-01-15T18:00:00Z',
  },
  {
    id: 'wf-color',
    name: 'Color Grading',
    status: 'approved',
    assignedTo: ['Sarah Chen'],
    dueDate: '2026-01-18T23:59:00Z',
    progress: 100,
    notes: 'Final grade approved by director',
    lastUpdated: '2026-01-18T15:30:00Z',
  },
  {
    id: 'wf-vfx',
    name: 'VFX',
    status: 'in-progress',
    assignedTo: ['Mike Johnson', 'Alex Thompson'],
    dueDate: '2026-01-22T23:59:00Z',
    progress: 75,
    notes: '15 of 20 shots complete',
    lastUpdated: '2026-01-18T12:00:00Z',
  },
  {
    id: 'wf-sound',
    name: 'Sound Design',
    status: 'in-progress',
    assignedTo: ['David Kim'],
    dueDate: '2026-01-20T23:59:00Z',
    progress: 60,
    notes: 'Working on action sequences',
    lastUpdated: '2026-01-17T14:30:00Z',
  },
  {
    id: 'wf-adr',
    name: 'ADR',
    status: 'review',
    assignedTo: ['Lisa Martinez'],
    dueDate: '2026-01-19T23:59:00Z',
    progress: 85,
    notes: 'Waiting on final actor sessions',
    lastUpdated: '2026-01-16T10:00:00Z',
  },
  {
    id: 'wf-foley',
    name: 'Foley',
    status: 'in-progress',
    assignedTo: ['Chris Anderson'],
    dueDate: '2026-01-21T23:59:00Z',
    progress: 50,
    notes: 'Recording sessions in progress',
    lastUpdated: '2026-01-17T09:00:00Z',
  },
  {
    id: 'wf-music',
    name: 'Music Scoring',
    status: 'review',
    assignedTo: ['Jennifer Lee'],
    dueDate: '2026-01-20T23:59:00Z',
    progress: 90,
    notes: 'Final orchestral recording scheduled',
    lastUpdated: '2026-01-18T11:00:00Z',
  },
  {
    id: 'wf-subtitles',
    name: 'Subtitles',
    status: 'in-progress',
    assignedTo: ['Maria Garcia'],
    dueDate: '2026-01-23T23:59:00Z',
    progress: 40,
    notes: 'English and Spanish in progress',
    lastUpdated: '2026-01-17T13:00:00Z',
  },
  {
    id: 'wf-qc',
    name: 'QC',
    status: 'not-started',
    assignedTo: ['Robert Chen'],
    dueDate: '2026-01-25T23:59:00Z',
    progress: 0,
    notes: 'Scheduled after VFX completion',
    lastUpdated: '2026-01-15T00:00:00Z',
  },
  {
    id: 'wf-delivery',
    name: 'Delivery',
    status: 'not-started',
    assignedTo: ['Sarah Chen'],
    dueDate: '2026-01-27T23:59:00Z',
    progress: 0,
    notes: 'Awaiting QC approval',
    lastUpdated: '2026-01-15T00:00:00Z',
  },
];

// Mock timeline comments
export const mockTimelineComments: TimelineComment[] = [
  {
    id: 'tc-1',
    timecode: '00:00:45:12',
    timeInSeconds: 45.5,
    userName: 'Sarah Chen',
    userAvatar: 'SC',
    content: 'Love the color grade on this opening shot! The shadows are perfect.',
    createdAt: '2026-01-18T10:30:00Z',
    workflow: 'Color Grading',
    resolved: true,
    replies: [
      {
        id: 'tcr-1',
        userName: 'Emma Davis',
        userAvatar: 'ED',
        content: 'Thanks! Spent a lot of time getting the mood right.',
        createdAt: '2026-01-18T11:00:00Z',
      },
    ],
  },
  {
    id: 'tc-2',
    timecode: '00:01:18:08',
    timeInSeconds: 78.33,
    userName: 'Mike Johnson',
    userAvatar: 'MJ',
    content: 'VFX shot needs a bit more motion blur on the car.',
    createdAt: '2026-01-17T14:20:00Z',
    workflow: 'VFX',
    resolved: false,
    replies: [
      {
        id: 'tcr-2',
        userName: 'Alex Thompson',
        userAvatar: 'AT',
        content: 'On it! Will update in v6.',
        createdAt: '2026-01-17T15:00:00Z',
      },
    ],
  },
  {
    id: 'tc-3',
    timecode: '00:01:22:16',
    timeInSeconds: 82.66,
    userName: 'Emma Davis',
    userAvatar: 'ED',
    content: 'This cut feels a bit abrupt. Can we add 4 more frames?',
    createdAt: '2026-01-16T09:15:00Z',
    workflow: 'Editing',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-4',
    timecode: '00:02:00:00',
    timeInSeconds: 120,
    userName: 'Sarah Chen',
    userAvatar: 'SC',
    content: 'Audio levels seem low here. Can we boost dialogue?',
    createdAt: '2026-01-17T16:45:00Z',
    workflow: 'Sound Design',
    resolved: false,
    replies: [
      {
        id: 'tcr-3',
        userName: 'David Kim',
        userAvatar: 'DK',
        content: 'Good catch. Will adjust in next mix.',
        createdAt: '2026-01-17T17:00:00Z',
      },
    ],
  },
  {
    id: 'tc-5',
    timecode: '00:02:45:00',
    timeInSeconds: 165,
    userName: 'Mike Johnson',
    userAvatar: 'MJ',
    content: 'Explosion VFX looks great! Ready for approval.',
    createdAt: '2026-01-18T13:00:00Z',
    workflow: 'VFX',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-6',
    timecode: '00:03:18:12',
    timeInSeconds: 198.5,
    userName: 'Jennifer Lee',
    userAvatar: 'JL',
    content: 'Music cue starts too early. Should begin at 00:03:20:00',
    createdAt: '2026-01-18T11:30:00Z',
    workflow: 'Music Scoring',
    resolved: false,
    replies: [],
  },
  {
    id: 'tc-7',
    timecode: '00:03:40:00',
    timeInSeconds: 220,
    userName: 'Maria Garcia',
    userAvatar: 'MG',
    content: 'Subtitle timing looks good here.',
    createdAt: '2026-01-17T12:00:00Z',
    workflow: 'Subtitles',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-8',
    timecode: '00:04:15:08',
    timeInSeconds: 255.33,
    userName: 'Lisa Martinez',
    userAvatar: 'LM',
    content: 'ADR lip sync is slightly off. Need to shift 2 frames forward.',
    createdAt: '2026-01-16T15:30:00Z',
    workflow: 'ADR',
    resolved: false,
    replies: [
      {
        id: 'tcr-4',
        userName: 'Chris Anderson',
        userAvatar: 'CA',
        content: 'Will re-sync in next session.',
        createdAt: '2026-01-16T16:00:00Z',
      },
    ],
  },
  {
    id: 'tc-9',
    timecode: '00:04:48:00',
    timeInSeconds: 288,
    userName: 'Emma Davis',
    userAvatar: 'ED',
    content: 'Perfect ending frame! Lock this.',
    createdAt: '2026-01-15T17:00:00Z',
    workflow: 'Editing',
    resolved: true,
    replies: [
      {
        id: 'tcr-5',
        userName: 'Sarah Chen',
        userAvatar: 'SC',
        content: 'Agreed. This is the one.',
        createdAt: '2026-01-15T17:30:00Z',
      },
    ],
  },
  // Additional workflow-specific comments
  {
    id: 'tc-10',
    timecode: '00:00:12:00',
    timeInSeconds: 12,
    userName: 'Emma Davis',
    userAvatar: 'ED',
    content: 'Opening logo needs to be 2 seconds longer per client request.',
    createdAt: '2026-01-14T10:00:00Z',
    workflow: 'Editing',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-11',
    timecode: '00:01:05:18',
    timeInSeconds: 65.75,
    userName: 'Sarah Chen',
    userAvatar: 'SC',
    content: 'Skin tones look a bit too warm in this scene. Can we cool it down?',
    createdAt: '2026-01-17T14:00:00Z',
    workflow: 'Color Grading',
    resolved: false,
    replies: [
      {
        id: 'tcr-6',
        userName: 'Director',
        userAvatar: 'DR',
        content: 'Actually I like the warmth. Let\'s keep it.',
        createdAt: '2026-01-17T15:30:00Z',
      },
    ],
  },
  {
    id: 'tc-12',
    timecode: '00:01:32:00',
    timeInSeconds: 92,
    userName: 'Alex Thompson',
    userAvatar: 'AT',
    content: 'Green screen edge is showing on the left side. Need to fix matte.',
    createdAt: '2026-01-16T11:00:00Z',
    workflow: 'VFX',
    resolved: false,
    replies: [],
  },
  {
    id: 'tc-13',
    timecode: '00:02:20:12',
    timeInSeconds: 140.5,
    userName: 'David Kim',
    userAvatar: 'DK',
    content: 'Adding room tone here for better ambience.',
    createdAt: '2026-01-17T13:00:00Z',
    workflow: 'Sound Design',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-14',
    timecode: '00:01:45:00',
    timeInSeconds: 105,
    userName: 'Maria Garcia',
    userAvatar: 'MG',
    content: 'Spanish subtitle is too long for this shot. Need to split into 2 lines.',
    createdAt: '2026-01-17T09:00:00Z',
    workflow: 'Subtitles',
    resolved: false,
    replies: [],
  },
  {
    id: 'tc-15',
    timecode: '00:03:05:00',
    timeInSeconds: 185,
    userName: 'Lisa Martinez',
    userAvatar: 'LM',
    content: 'Need to re-record this line. Actor pronunciation was off.',
    createdAt: '2026-01-15T14:00:00Z',
    workflow: 'ADR',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-16',
    timecode: '00:02:35:08',
    timeInSeconds: 155.33,
    userName: 'Chris Anderson',
    userAvatar: 'CA',
    content: 'Footsteps need more weight. Recording heavy boot steps.',
    createdAt: '2026-01-16T10:30:00Z',
    workflow: 'Foley',
    resolved: false,
    replies: [],
  },
  {
    id: 'tc-17',
    timecode: '00:03:50:00',
    timeInSeconds: 230,
    userName: 'Jennifer Lee',
    userAvatar: 'JL',
    content: 'Orchestral swell works perfectly here! This is approved.',
    createdAt: '2026-01-18T09:00:00Z',
    workflow: 'Music Scoring',
    resolved: true,
    replies: [
      {
        id: 'tcr-7',
        userName: 'Director',
        userAvatar: 'DR',
        content: 'Beautiful work on the score!',
        createdAt: '2026-01-18T10:00:00Z',
      },
    ],
  },
  {
    id: 'tc-18',
    timecode: '00:00:30:00',
    timeInSeconds: 30,
    userName: 'Sarah Chen',
    userAvatar: 'SC',
    content: 'Highlight rolloff is too harsh. Let\'s soften it.',
    createdAt: '2026-01-17T11:00:00Z',
    workflow: 'Color Grading',
    resolved: true,
    replies: [],
  },
  {
    id: 'tc-19',
    timecode: '00:00:58:12',
    timeInSeconds: 58.5,
    userName: 'Emma Davis',
    userAvatar: 'ED',
    content: 'Great pacing through this montage sequence!',
    createdAt: '2026-01-15T16:00:00Z',
    workflow: 'Editing',
    resolved: true,
    replies: [],
  },
];

// Mock external storage links
export const mockExternalStorageLinks: ExternalStorageLink[] = [
  {
    id: 'esl-1',
    provider: 'dropbox',
    folderPath: '/PostFlow/DarkWaters/Finals',
    linkedBy: 'Sarah Chen',
    linkedAt: '2026-01-14T09:00:00Z',
    fileCount: 12,
    totalSize: '45.2 GB',
    isActive: true,
  },
  {
    id: 'esl-2',
    provider: 'google-drive',
    folderPath: '/Projects/DarkWaters Returns/Edits',
    linkedBy: 'Emma Davis',
    linkedAt: '2026-01-13T14:30:00Z',
    fileCount: 8,
    totalSize: '28.4 GB',
    isActive: true,
  },
  {
    id: 'esl-3',
    provider: 'frame-io',
    folderPath: '/DarkWaters/Client Reviews',
    linkedBy: 'Mike Johnson',
    linkedAt: '2026-01-12T11:00:00Z',
    fileCount: 5,
    totalSize: '15.8 GB',
    isActive: true,
  },
  {
    id: 'esl-4',
    provider: 'box',
    folderPath: '/VFX/DarkWaters/Shots',
    linkedBy: 'Alex Thompson',
    linkedAt: '2026-01-11T16:00:00Z',
    fileCount: 24,
    totalSize: '102.5 GB',
    isActive: false,
  },
];

// Helper function to get workflow status badge color
export function getWorkflowStatusColor(status: WorkflowStatus['status']): string {
  switch (status) {
    case 'approved':
      return 'bg-green-500/20 text-green-600 border-green-500/30';
    case 'in-progress':
      return 'bg-blue-500/20 text-blue-600 border-blue-500/30';
    case 'review':
      return 'bg-yellow-500/20 text-yellow-600 border-yellow-500/30';
    case 'blocked':
      return 'bg-red-500/20 text-red-600 border-red-500/30';
    case 'not-started':
      return 'bg-gray-500/20 text-gray-600 border-gray-500/30';
    default:
      return 'bg-gray-500/20 text-gray-600 border-gray-500/30';
  }
}

// Helper function to get storage provider icon/color
export function getStorageProviderInfo(provider: ExternalStorageLink['provider']) {
  switch (provider) {
    case 'dropbox':
      return { icon: '📦', color: 'text-blue-600', name: 'Dropbox' };
    case 'google-drive':
      return { icon: '📁', color: 'text-yellow-600', name: 'Google Drive' };
    case 'frame-io':
      return { icon: '🎬', color: 'text-purple-600', name: 'Frame.io' };
    case 'box':
      return { icon: '📦', color: 'text-blue-500', name: 'Box' };
    case 'onedrive':
      return { icon: '☁️', color: 'text-blue-400', name: 'OneDrive' };
    default:
      return { icon: '💾', color: 'text-gray-600', name: 'Storage' };
  }
}
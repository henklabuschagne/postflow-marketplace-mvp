export interface FileVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  fileSize: string;
  duration?: string;
  uploadedBy: string;
  uploadedAt: string;
  status: 'draft' | 'review' | 'approved' | 'rejected';
  comments: number;
  changes?: string[];
  thumbnailUrl?: string;
  fileUrl: string;
  resolution?: string;
  codec?: string;
  bitrate?: string;
}

export const mockFileVersions: FileVersion[] = [
  {
    id: 'version-1',
    versionNumber: 5,
    fileName: 'night_runner_v5_final.mov',
    fileSize: '24.5 GB',
    duration: '05:20:15',
    uploadedBy: 'Sarah Chen',
    uploadedAt: '2026-01-19T10:30:00',
    status: 'review',
    comments: 8,
    changes: [
      'Color grading adjustments in Act 2',
      'VFX shot 047 replaced with final render',
      'Audio mix updated with client feedback',
      'Title cards updated',
    ],
    resolution: '4096x2160',
    codec: 'ProRes 422 HQ',
    bitrate: '880 Mbps',
    fileUrl: 'storage://google-drive/night_runner_v5_final.mov',
  },
  {
    id: 'version-2',
    versionNumber: 4,
    fileName: 'night_runner_v4.mov',
    fileSize: '23.8 GB',
    duration: '05:20:10',
    uploadedBy: 'Mike Johnson',
    uploadedAt: '2026-01-18T15:00:00',
    status: 'approved',
    comments: 12,
    changes: [
      'Sound design pass completed',
      'Color correction on exterior scenes',
      'VFX shots 032-048 updated',
    ],
    resolution: '4096x2160',
    codec: 'ProRes 422 HQ',
    bitrate: '880 Mbps',
    fileUrl: 'storage://google-drive/night_runner_v4.mov',
  },
  {
    id: 'version-3',
    versionNumber: 3,
    fileName: 'night_runner_v3.mov',
    fileSize: '23.2 GB',
    duration: '05:19:45',
    uploadedBy: 'David Kim',
    uploadedAt: '2026-01-17T11:20:00',
    status: 'approved',
    comments: 15,
    changes: [
      'Rough edit completed',
      'Temporary VFX placeholders added',
      'Initial color grade pass',
    ],
    resolution: '4096x2160',
    codec: 'ProRes 422 HQ',
    bitrate: '880 Mbps',
    fileUrl: 'storage://google-drive/night_runner_v3.mov',
  },
  {
    id: 'version-4',
    versionNumber: 2,
    fileName: 'night_runner_v2.mov',
    fileSize: '22.1 GB',
    duration: '05:22:30',
    uploadedBy: 'Sarah Chen',
    uploadedAt: '2026-01-15T09:00:00',
    status: 'rejected',
    comments: 23,
    changes: [
      'Assembly cut with all scenes',
      'Temporary music track',
      'Basic transitions',
    ],
    resolution: '4096x2160',
    codec: 'ProRes 422 HQ',
    bitrate: '880 Mbps',
    fileUrl: 'storage://google-drive/night_runner_v2.mov',
  },
  {
    id: 'version-5',
    versionNumber: 1,
    fileName: 'night_runner_v1.mov',
    fileSize: '20.8 GB',
    duration: '05:35:00',
    uploadedBy: 'Mike Johnson',
    uploadedAt: '2026-01-10T14:00:00',
    status: 'draft',
    comments: 7,
    changes: ['Initial assembly from dailies'],
    resolution: '4096x2160',
    codec: 'ProRes 422 HQ',
    bitrate: '880 Mbps',
    fileUrl: 'storage://google-drive/night_runner_v1.mov',
  },
];

export function getFileVersions(): FileVersion[] {
  return mockFileVersions;
}

export function getFileVersionById(id: string): FileVersion | undefined {
  return mockFileVersions.find(v => v.id === id);
}

export function getLatestVersion(): FileVersion {
  return mockFileVersions[0];
}

export function getApprovedVersions(): FileVersion[] {
  return mockFileVersions.filter(v => v.status === 'approved');
}

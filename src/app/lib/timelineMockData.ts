export interface TimelineComment {
  id: string;
  userId: string;
  userName: string;
  userAvatar: string;
  timecode: number; // in seconds
  content: string;
  timestamp: string; // when comment was created
  workflowType: string;
  resolved: boolean;
  replies?: TimelineComment[];
  attachments?: string[];
  priority: 'low' | 'medium' | 'high';
}

export interface TimelineMarker {
  id: string;
  timecode: number;
  label: string;
  type: 'scene' | 'shot' | 'chapter' | 'issue' | 'approval' | 'custom';
  color: string;
  description?: string;
  workflowType?: string; // Workflow-specific markers (editing, vfx, etc.) or 'producers' for general
  createdBy: string;
  createdAt: string;
}

export interface TimelineVersion {
  id: string;
  versionNumber: number;
  name: string;
  duration: number;
  uploadedBy: string;
  uploadedAt: string;
  fileUrl: string;
  thumbnail: string;
  active: boolean;
}

export interface TimelineData {
  projectId: string;
  projectName: string;
  currentVersion: TimelineVersion;
  versions: TimelineVersion[];
  markers: TimelineMarker[];
  comments: TimelineComment[];
  duration: number; // total duration in seconds
  fps: number;
  resolution: string;
  waveformData?: number[]; // audio waveform amplitude values
}

export const mockTimelineData: TimelineData = {
  projectId: 'proj-001',
  projectName: 'Night Runner',
  duration: 19200, // 5h 20m in seconds
  fps: 24,
  resolution: '4K UHD (3840x2160)',
  currentVersion: {
    id: 'version-5',
    versionNumber: 5,
    name: 'Final Color Grade v5',
    duration: 19200,
    uploadedBy: 'Sarah Chen',
    uploadedAt: '2026-01-19T14:00:00',
    fileUrl: '/files/night_runner_v5.mov',
    thumbnail: 'https://images.unsplash.com/photo-1758592670606-096a0fc94aed?w=400',
    active: true,
  },
  versions: [
    {
      id: 'version-5',
      versionNumber: 5,
      name: 'Final Color Grade v5',
      duration: 19200,
      uploadedBy: 'Sarah Chen',
      uploadedAt: '2026-01-19T14:00:00',
      fileUrl: '/files/night_runner_v5.mov',
      thumbnail: 'https://images.unsplash.com/photo-1758592670606-096a0fc94aed?w=400',
      active: true,
    },
    {
      id: 'version-4',
      versionNumber: 4,
      name: 'Color Grade v4',
      duration: 19200,
      uploadedBy: 'Mike Johnson',
      uploadedAt: '2026-01-18T16:30:00',
      fileUrl: '/files/night_runner_v4.mov',
      thumbnail: 'https://images.unsplash.com/photo-1758592670606-096a0fc94aed?w=400',
      active: false,
    },
    {
      id: 'version-3',
      versionNumber: 3,
      name: 'Rough Cut v3',
      duration: 19200,
      uploadedBy: 'Emma Davis',
      uploadedAt: '2026-01-17T10:00:00',
      fileUrl: '/files/night_runner_v3.mov',
      thumbnail: 'https://images.unsplash.com/photo-1758592670606-096a0fc94aed?w=400',
      active: false,
    },
  ],
  markers: [
    {
      id: 'marker-1',
      timecode: 0,
      label: 'Opening Scene',
      type: 'scene',
      color: '#3b82f6',
      description: 'Night cityscape establishing shot',
      workflowType: 'editing',
      createdBy: 'Sarah Chen',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-2',
      timecode: 120,
      label: 'Title Card',
      type: 'chapter',
      color: '#3b82f6',
      workflowType: 'editing',
      createdBy: 'Sarah Chen',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-3',
      timecode: 480,
      label: 'Chase Sequence Starts',
      type: 'scene',
      color: '#3b82f6',
      description: 'Main action sequence begins',
      workflowType: 'editing',
      createdBy: 'Sarah Chen',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-4',
      timecode: 620,
      label: 'VFX Shot - Car Explosion',
      type: 'shot',
      color: '#ec4899',
      workflowType: 'vfx',
      createdBy: 'David Kim',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-4b',
      timecode: 950,
      label: 'VFX Shot - Background Replacement',
      type: 'shot',
      color: '#ec4899',
      description: 'Replace sky with CGI clouds',
      workflowType: 'vfx',
      createdBy: 'David Kim',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-5',
      timecode: 845,
      label: 'Color Issue - Too Dark',
      type: 'issue',
      color: '#8b5cf6',
      description: 'Check color grading - shadows too dark',
      workflowType: 'color',
      createdBy: 'Emma Williams',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-5b',
      timecode: 1450,
      label: 'Color Reference Point',
      type: 'custom',
      color: '#8b5cf6',
      description: 'Match this color palette for Act 2',
      workflowType: 'color',
      createdBy: 'Emma Williams',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-6',
      timecode: 1200,
      label: 'Act 1 End',
      type: 'chapter',
      color: '#64748b',
      workflowType: 'producers',
      createdBy: 'John Producer',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-6b',
      timecode: 2400,
      label: 'Act 2 End',
      type: 'chapter',
      color: '#64748b',
      workflowType: 'producers',
      createdBy: 'John Producer',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-7',
      timecode: 3200,
      label: 'Client Approval Point',
      type: 'approval',
      color: '#64748b',
      description: 'Client approval required before proceeding',
      workflowType: 'producers',
      createdBy: 'John Producer',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-8',
      timecode: 680,
      label: 'Sound Mix Issue',
      type: 'issue',
      color: '#f59e0b',
      description: 'Background music too loud',
      workflowType: 'sound-design',
      createdBy: 'Chris Sound',
      createdAt: '2026-01-19T14:00:00',
    },
    {
      id: 'marker-9',
      timecode: 1800,
      label: 'Music Cue - Dramatic Theme',
      type: 'custom',
      color: '#8b5cf6',
      description: 'Orchestral theme starts here',
      workflowType: 'music',
      createdBy: 'Lisa Composer',
      createdAt: '2026-01-19T14:00:00',
    },
  ],
  comments: [
    {
      id: 'comment-t1',
      userId: 'user-1',
      userName: 'Sarah Chen',
      userAvatar: 'SC',
      timecode: 125,
      content: 'Title card animation needs to be 0.5s longer. It feels rushed.',
      timestamp: '2026-01-19T14:45:00',
      workflowType: 'Editing',
      resolved: false,
      priority: 'high',
      replies: [
        {
          id: 'reply-1',
          userId: 'user-2',
          userName: 'Mike Johnson',
          userAvatar: 'MJ',
          timecode: 125,
          content: 'Agreed, I\'ll extend it in the next revision.',
          timestamp: '2026-01-19T15:00:00',
          workflowType: 'Editing',
          resolved: false,
          priority: 'medium',
        },
      ],
    },
    {
      id: 'comment-t2',
      userId: 'user-2',
      userName: 'Mike Johnson',
      userAvatar: 'MJ',
      timecode: 485,
      content: 'The pacing here is perfect. Great job on the edit!',
      timestamp: '2026-01-19T14:30:00',
      workflowType: 'Editing',
      resolved: true,
      priority: 'low',
    },
    {
      id: 'comment-t3',
      userId: 'user-3',
      userName: 'David Kim',
      userAvatar: 'DK',
      timecode: 620,
      content: 'VFX explosion looks great but needs more smoke in the foreground.',
      timestamp: '2026-01-19T14:15:00',
      workflowType: 'VFX',
      resolved: false,
      priority: 'high',
      replies: [
        {
          id: 'reply-2',
          userId: 'user-4',
          userName: 'VFX Artist',
          userAvatar: 'VA',
          timecode: 620,
          content: 'I\'ll add more smoke elements. Should have it ready by tomorrow.',
          timestamp: '2026-01-19T14:20:00',
          workflowType: 'VFX',
          resolved: false,
          priority: 'medium',
        },
      ],
    },
    {
      id: 'comment-t4',
      userId: 'user-1',
      userName: 'Sarah Chen',
      userAvatar: 'SC',
      timecode: 845,
      content: 'This scene is too dark. Can we brighten the shadows and add more contrast?',
      timestamp: '2026-01-19T13:00:00',
      workflowType: 'Color',
      resolved: false,
      priority: 'high',
    },
    {
      id: 'comment-t5',
      userId: 'user-5',
      userName: 'James Wilson',
      userAvatar: 'JW',
      timecode: 1200,
      content: 'Music cue needs to start 2 seconds earlier for better transition.',
      timestamp: '2026-01-19T12:45:00',
      workflowType: 'Music',
      resolved: false,
      priority: 'medium',
    },
    {
      id: 'comment-t6',
      userId: 'user-6',
      userName: 'Client',
      userAvatar: 'CL',
      timecode: 2400,
      content: 'Love the overall direction! Approved for this section.',
      timestamp: '2026-01-19T12:00:00',
      workflowType: 'Approval',
      resolved: true,
      priority: 'low',
    },
    {
      id: 'comment-t7',
      userId: 'user-3',
      userName: 'David Kim',
      userAvatar: 'DK',
      timecode: 500,
      content: 'Audio levels are too low during this dialogue. Can we boost by 3dB?',
      timestamp: '2026-01-19T11:30:00',
      workflowType: 'Sound',
      resolved: false,
      priority: 'high',
    },
  ],
  waveformData: generateMockWaveform(19200),
};

function generateMockWaveform(duration: number): number[] {
  const samples = 1000;
  const waveform: number[] = [];
  for (let i = 0; i < samples; i++) {
    // Generate semi-realistic audio waveform with varying amplitude
    const base = Math.sin(i / 10) * 0.5 + 0.5;
    const variation = Math.random() * 0.3;
    waveform.push(Math.min(1, Math.max(0, base + variation)));
  }
  return waveform;
}

export function formatTimecode(seconds: number, fps: number = 24): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const frames = Math.floor((seconds % 1) * fps);
  
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

export function parseTimecode(timecode: string, fps: number = 24): number {
  const parts = timecode.split(':').map(Number);
  if (parts.length !== 4) return 0;
  
  const [hours, minutes, seconds, frames] = parts;
  return hours * 3600 + minutes * 60 + seconds + frames / fps;
}
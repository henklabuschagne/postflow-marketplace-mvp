/**
 * Phase 1: Production Hierarchy Mock Data
 *
 * Seed data: 1 TV project ("Dark Waters") with 2 episodes,
 * each with 3 sequences, each with 10–20 shots at various statuses.
 * One VFX-heavy sequence has 50+ shots to test at-scale display.
 */

import type { Episode, Sequence, Shot, ShotStatus, ShotDepartment, ShotPriority } from '../types/production.types';

// ─── Helper ───────────────────────────────────────────────────────────

function shot(
  id: string,
  seqId: string,
  epId: string,
  code: string,
  frameStart: number,
  frameEnd: number,
  status: ShotStatus,
  dept: ShotDepartment,
  priority: ShotPriority = 'medium',
  assignedTo: string[] = [],
  desc?: string,
): Shot {
  return {
    id,
    sequenceId: seqId,
    episodeId: epId,
    projectId: 'project-1',
    shotCode: code,
    frameStart,
    frameEnd,
    durationFrames: frameEnd - frameStart,
    status,
    priority,
    assignedTo,
    department: dept,
    description: desc,
    createdBy: 'user-1',
    createdAt: '2025-12-01T10:00:00Z',
    updatedAt: '2026-01-15T14:00:00Z',
    totalVersions: status === 'not-started' ? 0 : status === 'final' ? 3 : status === 'approved' ? 2 : 1,
    latestVersionId: status === 'not-started' ? undefined : `ver-${id}`,
    totalComments: status === 'not-started' ? 0 : Math.floor(Math.random() * 8),
  };
}

// ─── Episodes ─────────────────────────────────────────────────────────

export const mockEpisodes: Episode[] = [
  {
    id: 'ep-1',
    projectId: 'project-1',
    name: 'S1E01: The Descent',
    episodeNumber: 1,
    status: 'in-progress',
    orderIndex: 0,
    description: 'Series premiere — introduces the underwater research station and the mysterious signal.',
    createdBy: 'user-1',
    createdAt: '2025-11-15T10:00:00Z',
    updatedAt: '2026-02-01T14:00:00Z',
    totalSequences: 3,
    totalShots: 40,
    approvedShots: 18,
  },
  {
    id: 'ep-2',
    projectId: 'project-1',
    name: 'S1E02: Pressure',
    episodeNumber: 2,
    status: 'not-started',
    orderIndex: 1,
    description: 'The team encounters the first anomaly while investigating the signal source.',
    createdBy: 'user-1',
    createdAt: '2025-11-15T10:00:00Z',
    updatedAt: '2026-01-20T09:00:00Z',
    totalSequences: 3,
    totalShots: 35,
    approvedShots: 0,
  },

  {
    id: 'ep-p2-feature',
    projectId: 'project-2',
    name: 'Night Runner Feature Master',
    episodeNumber: 1,
    status: 'in-review',
    orderIndex: 0,
    description: 'Feature-film post hierarchy used for theatrical, IMAX, streaming, and airline deliverables.',
    createdBy: 'user-1',
    createdAt: '2025-12-05T10:00:00Z',
    updatedAt: '2026-03-03T10:00:00Z',
    totalSequences: 4,
    totalShots: 72,
    approvedShots: 31,
  },
  {
    id: 'ep-p3-album',
    projectId: 'project-3',
    name: 'Summer Breeze Visual Album',
    episodeNumber: 1,
    status: 'in-progress',
    orderIndex: 0,
    description: 'Visual album hierarchy with track-level performance, narrative, VFX, and delivery sequences.',
    createdBy: 'user-2',
    createdAt: '2025-12-10T10:00:00Z',
    updatedAt: '2026-03-03T10:00:00Z',
    totalSequences: 4,
    totalShots: 48,
    approvedShots: 22,
  },
];

// ─── Sequences ────────────────────────────────────────────────────────

export const mockSequences: Sequence[] = [
  // Episode 1 sequences
  {
    id: 'seq-1-1',
    episodeId: 'ep-1',
    projectId: 'project-1',
    name: 'Cold Open — Underwater Discovery',
    description: 'Research sub encounters anomalous sonar reading.',
    orderIndex: 0,
    createdBy: 'user-1',
    createdAt: '2025-11-20T10:00:00Z',
    updatedAt: '2026-01-28T14:00:00Z',
    totalShots: 12,
    approvedShots: 8,
  },
  {
    id: 'seq-1-2',
    episodeId: 'ep-1',
    projectId: 'project-1',
    name: 'Act 1 — Station Life',
    description: 'Daily routine at the deep-sea research station.',
    orderIndex: 1,
    createdBy: 'user-1',
    createdAt: '2025-11-20T10:00:00Z',
    updatedAt: '2026-02-01T11:00:00Z',
    totalShots: 15,
    approvedShots: 6,
  },
  {
    id: 'seq-1-3',
    episodeId: 'ep-1',
    projectId: 'project-1',
    name: 'Act 2 — VFX Heavy: The Signal',
    description: 'Crew investigates the anomalous signal. 50+ VFX shots.',
    orderIndex: 2,
    createdBy: 'user-1',
    createdAt: '2025-11-20T10:00:00Z',
    updatedAt: '2026-02-01T14:00:00Z',
    totalShots: 55,
    approvedShots: 4,
  },
  // Episode 2 sequences
  {
    id: 'seq-2-1',
    episodeId: 'ep-2',
    projectId: 'project-1',
    name: 'Cold Open — Aftermath',
    description: 'Station deals with the aftermath of the first signal event.',
    orderIndex: 0,
    createdBy: 'user-1',
    createdAt: '2025-12-01T10:00:00Z',
    updatedAt: '2025-12-01T10:00:00Z',
    totalShots: 10,
    approvedShots: 0,
  },
  {
    id: 'seq-2-2',
    episodeId: 'ep-2',
    projectId: 'project-1',
    name: 'Act 1 — Investigation',
    description: 'Team analyzes data from the signal event.',
    orderIndex: 1,
    createdBy: 'user-1',
    createdAt: '2025-12-01T10:00:00Z',
    updatedAt: '2025-12-01T10:00:00Z',
    totalShots: 12,
    approvedShots: 0,
  },
  {
    id: 'seq-2-3',
    episodeId: 'ep-2',
    projectId: 'project-1',
    name: 'Act 2 — First Contact',
    description: 'The anomaly reveals itself.',
    orderIndex: 2,
    createdBy: 'user-1',
    createdAt: '2025-12-01T10:00:00Z',
    updatedAt: '2025-12-01T10:00:00Z',
    totalShots: 13,
    approvedShots: 0,
  },

  // Night Runner feature sequences
  { id: 'seq-p2-1', episodeId: 'ep-p2-feature', projectId: 'project-2', name: 'Opening Chase', description: 'Neon car chase and city introduction.', orderIndex: 0, createdBy: 'user-1', createdAt: '2025-12-08T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z', totalShots: 20, approvedShots: 12 },
  { id: 'seq-p2-2', episodeId: 'ep-p2-feature', projectId: 'project-2', name: 'Underground Fight', description: 'Subway fight sequence with environment extension work.', orderIndex: 1, createdBy: 'user-1', createdAt: '2025-12-08T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z', totalShots: 18, approvedShots: 8 },
  { id: 'seq-p2-3', episodeId: 'ep-p2-feature', projectId: 'project-2', name: 'Rooftop Escape', description: 'Parkour rooftop sequence prepared for streaming and IMAX reframes.', orderIndex: 2, createdBy: 'user-1', createdAt: '2025-12-08T10:00:00Z', updatedAt: '2026-03-02T10:00:00Z', totalShots: 18, approvedShots: 7 },
  { id: 'seq-p2-4', episodeId: 'ep-p2-feature', projectId: 'project-2', name: 'Final Showdown', description: 'Final confrontation and delivery-specific conform checks.', orderIndex: 3, createdBy: 'user-1', createdAt: '2025-12-08T10:00:00Z', updatedAt: '2026-03-03T10:00:00Z', totalShots: 16, approvedShots: 4 },

  // Summer Breeze visual album sequences
  { id: 'seq-p3-1', episodeId: 'ep-p3-album', projectId: 'project-3', name: 'Golden Hour Performance', description: 'Sunset multicam performance with minimal VFX cleanup.', orderIndex: 0, createdBy: 'user-2', createdAt: '2025-12-12T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z', totalShots: 12, approvedShots: 9 },
  { id: 'seq-p3-2', episodeId: 'ep-p3-album', projectId: 'project-3', name: 'Coastline Narrative', description: 'Narrative beach and underwater transitions.', orderIndex: 1, createdBy: 'user-2', createdAt: '2025-12-12T10:00:00Z', updatedAt: '2026-03-01T10:00:00Z', totalShots: 12, approvedShots: 6 },
  { id: 'seq-p3-3', episodeId: 'ep-p3-album', projectId: 'project-3', name: 'Neon Concert World', description: 'Concert visuals, LED wall treatment, and color-heavy looks.', orderIndex: 2, createdBy: 'user-2', createdAt: '2025-12-12T10:00:00Z', updatedAt: '2026-03-02T10:00:00Z', totalShots: 12, approvedShots: 5 },
  { id: 'seq-p3-4', episodeId: 'ep-p3-album', projectId: 'project-3', name: 'Midnight Drive Finale', description: 'Performance finale and delivery package checks.', orderIndex: 3, createdBy: 'user-2', createdAt: '2025-12-12T10:00:00Z', updatedAt: '2026-03-03T10:00:00Z', totalShots: 12, approvedShots: 2 },
];

// ─── Shots ────────────────────────────────────────────────────────────

// Episode 1, Sequence 1: Cold Open (12 shots — mostly approved)
const seq1_1_shots: Shot[] = [
  shot('sh-1-1-001', 'seq-1-1', 'ep-1', 'EP01_SC01_SH001', 1, 72, 'final', 'editorial', 'medium', ['user-3'], 'Wide shot: submarine exterior'),
  shot('sh-1-1-002', 'seq-1-1', 'ep-1', 'EP01_SC01_SH002', 73, 168, 'approved', 'vfx', 'high', ['user-4'], 'CG submarine in deep water'),
  shot('sh-1-1-003', 'seq-1-1', 'ep-1', 'EP01_SC01_SH003', 169, 264, 'approved', 'editorial', 'medium', ['user-3'], 'Interior: sonar operator CU'),
  shot('sh-1-1-004', 'seq-1-1', 'ep-1', 'EP01_SC01_SH004', 265, 384, 'approved', 'vfx', 'critical', ['user-4'], 'Sonar screen anomaly VFX'),
  shot('sh-1-1-005', 'seq-1-1', 'ep-1', 'EP01_SC01_SH005', 385, 480, 'approved', 'editorial', 'medium', ['user-3'], 'Captain reaction shot'),
  shot('sh-1-1-006', 'seq-1-1', 'ep-1', 'EP01_SC01_SH006', 481, 600, 'approved', 'sound', 'high', ['user-5'], 'Sonar ping SFX sequence'),
  shot('sh-1-1-007', 'seq-1-1', 'ep-1', 'EP01_SC01_SH007', 601, 720, 'approved', 'vfx', 'high', ['user-4'], 'Exterior: deep water particles'),
  shot('sh-1-1-008', 'seq-1-1', 'ep-1', 'EP01_SC01_SH008', 721, 864, 'approved', 'editorial', 'medium', ['user-3'], 'Cross-cut: crew reactions'),
  shot('sh-1-1-009', 'seq-1-1', 'ep-1', 'EP01_SC01_SH009', 865, 960, 'in-review', 'vfx', 'critical', ['user-4'], 'Signal burst VFX — needs glow adjustment'),
  shot('sh-1-1-010', 'seq-1-1', 'ep-1', 'EP01_SC01_SH010', 961, 1080, 'in-review', 'color', 'medium', ['user-6'], 'Color grade: cold blue underwater'),
  shot('sh-1-1-011', 'seq-1-1', 'ep-1', 'EP01_SC01_SH011', 1081, 1200, 'in-progress', 'vfx', 'high', ['user-4'], 'Submarine ascent tracking shot'),
  shot('sh-1-1-012', 'seq-1-1', 'ep-1', 'EP01_SC01_SH012', 1201, 1320, 'in-progress', 'sound', 'medium', ['user-5'], 'Ambient underwater soundscape'),
];

// Episode 1, Sequence 2: Station Life (15 shots — mixed status)
const seq1_2_shots: Shot[] = [
  shot('sh-1-2-001', 'seq-1-2', 'ep-1', 'EP01_SC02_SH001', 1, 96, 'approved', 'editorial', 'medium', ['user-3'], 'Establishing: station exterior'),
  shot('sh-1-2-002', 'seq-1-2', 'ep-1', 'EP01_SC02_SH002', 97, 192, 'approved', 'vfx', 'medium', ['user-4'], 'CG station exterior comp'),
  shot('sh-1-2-003', 'seq-1-2', 'ep-1', 'EP01_SC02_SH003', 193, 288, 'approved', 'editorial', 'low', ['user-3'], 'Lab interior: routine work'),
  shot('sh-1-2-004', 'seq-1-2', 'ep-1', 'EP01_SC02_SH004', 289, 408, 'approved', 'editorial', 'medium', ['user-3'], 'Mess hall scene'),
  shot('sh-1-2-005', 'seq-1-2', 'ep-1', 'EP01_SC02_SH005', 409, 528, 'approved', 'sound', 'low', ['user-5'], 'Ambient station hum'),
  shot('sh-1-2-006', 'seq-1-2', 'ep-1', 'EP01_SC02_SH006', 529, 648, 'approved', 'editorial', 'medium', ['user-3'], 'Character intro: Dr. Chen'),
  shot('sh-1-2-007', 'seq-1-2', 'ep-1', 'EP01_SC02_SH007', 649, 768, 'in-review', 'editorial', 'medium', ['user-3'], 'Character intro: Captain Morrison'),
  shot('sh-1-2-008', 'seq-1-2', 'ep-1', 'EP01_SC02_SH008', 769, 888, 'in-review', 'color', 'low', ['user-6'], 'Color grade: warm interior lighting'),
  shot('sh-1-2-009', 'seq-1-2', 'ep-1', 'EP01_SC02_SH009', 889, 1008, 'in-progress', 'editorial', 'medium', ['user-3'], 'Equipment check montage'),
  shot('sh-1-2-010', 'seq-1-2', 'ep-1', 'EP01_SC02_SH010', 1009, 1128, 'in-progress', 'vfx', 'high', ['user-4'], 'Window view: bioluminescent life'),
  shot('sh-1-2-011', 'seq-1-2', 'ep-1', 'EP01_SC02_SH011', 1129, 1248, 'in-progress', 'editorial', 'medium', ['user-3'], 'Bridge comm sequence'),
  shot('sh-1-2-012', 'seq-1-2', 'ep-1', 'EP01_SC02_SH012', 1249, 1368, 'not-started', 'sound', 'medium', ['user-5'], 'Comm radio design'),
  shot('sh-1-2-013', 'seq-1-2', 'ep-1', 'EP01_SC02_SH013', 1369, 1488, 'not-started', 'vfx', 'medium', ['user-4'], 'Monitor displays'),
  shot('sh-1-2-014', 'seq-1-2', 'ep-1', 'EP01_SC02_SH014', 1489, 1608, 'not-started', 'editorial', 'low', [], 'Corridor walking shot'),
  shot('sh-1-2-015', 'seq-1-2', 'ep-1', 'EP01_SC02_SH015', 1609, 1728, 'not-started', 'editorial', 'low', [], 'End of act transition'),
];

// Episode 1, Sequence 3: VFX Heavy — The Signal (55 shots for at-scale testing)
function generateVFXHeavyShots(): Shot[] {
  const statuses: ShotStatus[] = ['not-started', 'in-progress', 'in-review', 'approved', 'final'];
  const depts: ShotDepartment[] = ['vfx', 'vfx', 'vfx', 'editorial', 'color', 'sound'];
  const priorities: ShotPriority[] = ['low', 'medium', 'medium', 'high', 'critical'];
  const descs = [
    'Signal energy wave propagation',
    'Crew reaction composite',
    'Underwater debris simulation',
    'CG tentacle emergence',
    'Light refraction through water',
    'Station window crack VFX',
    'Emergency lighting activation',
    'Water leak particle sim',
    'Bioluminescent creature encounter',
    'Sonar pulse visualization',
  ];

  const shots: Shot[] = [];
  for (let i = 1; i <= 55; i++) {
    const statusIdx = i <= 4 ? 4 : i <= 8 ? 3 : i <= 15 ? 2 : i <= 30 ? 1 : 0;
    const padded = String(i).padStart(3, '0');
    shots.push(shot(
      `sh-1-3-${padded}`,
      'seq-1-3',
      'ep-1',
      `EP01_SC03_SH${padded}`,
      (i - 1) * 48 + 1,
      i * 48,
      statuses[statusIdx],
      depts[i % depts.length],
      priorities[i % priorities.length],
      i <= 40 ? [`user-${(i % 4) + 3}`] : [],
      descs[i % descs.length],
    ));
  }
  return shots;
}

const seq1_3_shots = generateVFXHeavyShots();

// Episode 2 shots — all not-started (episode hasn't begun production)
function generateEp2Shots(): Shot[] {
  const shots: Shot[] = [];
  const sequences = [
    { seqId: 'seq-2-1', prefix: 'EP02_SC01', count: 10 },
    { seqId: 'seq-2-2', prefix: 'EP02_SC02', count: 12 },
    { seqId: 'seq-2-3', prefix: 'EP02_SC03', count: 13 },
  ];
  const depts: ShotDepartment[] = ['editorial', 'vfx', 'sound', 'color', 'editorial', 'vfx'];
  let globalIdx = 0;
  for (const seq of sequences) {
    for (let i = 1; i <= seq.count; i++) {
      globalIdx++;
      const padded = String(i).padStart(3, '0');
      shots.push(shot(
        `sh-${seq.seqId.replace('seq-', '')}-${padded}`,
        seq.seqId,
        'ep-2',
        `${seq.prefix}_SH${padded}`,
        (i - 1) * 48 + 1,
        i * 48,
        'not-started',
        depts[globalIdx % depts.length],
        i <= 3 ? 'high' : 'medium',
        [],
      ));
    }
  }
  return shots;
}

const ep2Shots = generateEp2Shots();


function generateProject2Shots(): Shot[] {
  const configs = [
    { seqId: 'seq-p2-1', deliverableId: 'del-5', prefix: 'NR_CHASE', count: 20, dept: 'vfx' as ShotDepartment },
    { seqId: 'seq-p2-2', deliverableId: 'del-6', prefix: 'NR_SUBWAY', count: 18, dept: 'vfx' as ShotDepartment },
    { seqId: 'seq-p2-3', deliverableId: 'del-7', prefix: 'NR_ROOF', count: 18, dept: 'editorial' as ShotDepartment },
    { seqId: 'seq-p2-4', deliverableId: 'del-8', prefix: 'NR_FINAL', count: 16, dept: 'sound' as ShotDepartment },
  ];
  const statuses: ShotStatus[] = ['approved', 'in-review', 'in-progress', 'not-started', 'final'];
  const shots: Shot[] = [];
  for (const cfg of configs) {
    for (let i = 1; i <= cfg.count; i++) {
      const padded = String(i).padStart(3, '0');
      shots.push(shot(
        `sh-${cfg.prefix.toLowerCase()}-${padded}`,
        cfg.seqId,
        'ep-p2-feature',
        `${cfg.prefix}_SH${padded}`,
        (i - 1) * 64 + 1,
        i * 64,
        statuses[(i + cfg.count) % statuses.length],
        i % 4 === 0 ? 'color' : i % 3 === 0 ? 'sound' : cfg.dept,
        i % 5 === 0 ? 'critical' : i % 2 === 0 ? 'high' : 'medium',
        i % 3 === 0 ? ['user-6'] : ['user-5'],
        `${cfg.prefix} shot ${padded} — project-2 feature-film post workflow`,
        cfg.deliverableId,
      ));
    }
  }
  return shots;
}

function generateProject3Shots(): Shot[] {
  const configs = [
    { seqId: 'seq-p3-1', deliverableId: 'del-9', prefix: 'SB_GOLDEN', count: 12, dept: 'color' as ShotDepartment },
    { seqId: 'seq-p3-2', deliverableId: 'del-10', prefix: 'SB_COAST', count: 12, dept: 'vfx' as ShotDepartment },
    { seqId: 'seq-p3-3', deliverableId: 'del-11', prefix: 'SB_NEON', count: 12, dept: 'color' as ShotDepartment },
    { seqId: 'seq-p3-4', deliverableId: 'del-12', prefix: 'SB_MIDNIGHT', count: 12, dept: 'music' as ShotDepartment },
  ];
  const statuses: ShotStatus[] = ['final', 'approved', 'in-review', 'in-progress', 'not-started'];
  const shots: Shot[] = [];
  for (const cfg of configs) {
    for (let i = 1; i <= cfg.count; i++) {
      const padded = String(i).padStart(3, '0');
      shots.push(shot(
        `sh-${cfg.prefix.toLowerCase()}-${padded}`,
        cfg.seqId,
        'ep-p3-album',
        `${cfg.prefix}_SH${padded}`,
        (i - 1) * 48 + 1,
        i * 48,
        statuses[(i + cfg.count) % statuses.length],
        i % 4 === 0 ? 'vfx' : i % 3 === 0 ? 'sound' : cfg.dept,
        i % 5 === 0 ? 'high' : 'medium',
        i % 2 === 0 ? ['user-12'] : ['user-14'],
        `${cfg.prefix} shot ${padded} — visual-album review and delivery workflow`,
        cfg.deliverableId,
      ));
    }
  }
  return shots;
}

const project2Shots = generateProject2Shots();
const project3Shots = generateProject3Shots();

// Combine all shots
export const mockShots: Shot[] = [
  ...seq1_1_shots,
  ...seq1_2_shots,
  ...seq1_3_shots,
  ...ep2Shots,
  ...project2Shots,
  ...project3Shots,
];
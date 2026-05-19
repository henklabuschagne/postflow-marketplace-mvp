// Team Color Configuration for PostFlow
// Each workflow/team has a unique color for visual identification

import type { WorkflowType } from '../types/workflow.types';

export interface TeamColor {
  id: WorkflowType;
  name: string;
  color: string; // Hex color
  lightColor: string; // Lighter version for backgrounds
  darkColor: string; // Darker version for text/borders
  icon: string; // Emoji or icon identifier
  description: string; // Team description
  defaultAccess: string[]; // Default access permissions for this team
}

// Default team color configuration
export const defaultTeamColors: TeamColor[] = [
  {
    id: 'editing',
    name: 'Editing',
    color: '#3b82f6', // Blue
    lightColor: '#dbeafe',
    darkColor: '#1e40af',
    icon: '✂️',
    description: 'Video editing, assembly cuts, and rough cuts for TV, film, and music videos',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Editing Tools'],
  },
  {
    id: 'color',
    name: 'Color Grading',
    color: '#8b5cf6', // Purple
    lightColor: '#ede9fe',
    darkColor: '#6d28d9',
    icon: '🎨',
    description: 'Color correction, grading, and look development for final picture',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Color Tools'],
  },
  {
    id: 'vfx',
    name: 'VFX',
    color: '#ec4899', // Pink
    lightColor: '#fce7f3',
    darkColor: '#be185d',
    icon: '✨',
    description: 'Visual effects, compositing, CGI, and motion graphics work',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access VFX Tools', 'Upload Assets'],
  },
  {
    id: 'sound-design',
    name: 'Sound Design',
    color: '#f59e0b', // Amber/Orange
    lightColor: '#fef3c7',
    darkColor: '#d97706',
    icon: '🔊',
    description: 'Sound effects design, ambience, and audio enhancement',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Audio Tools', 'Upload Audio'],
  },
  {
    id: 'subtitles',
    name: 'Subtitles',
    color: '#06b6d4', // Cyan
    lightColor: '#cffafe',
    darkColor: '#0891b2',
    icon: '💬',
    description: 'Subtitles, closed captions, and localization for accessibility',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Edit Subtitles', 'Export SRT'],
  },
  {
    id: 'adr',
    name: 'ADR',
    color: '#ef4444', // Red
    lightColor: '#fee2e2',
    darkColor: '#b91c1c',
    icon: '🎙️',
    description: 'Automated Dialogue Replacement and voice-over recording',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Audio Tools', 'Upload Audio', 'Mark ADR Cues'],
  },
  {
    id: 'foley',
    name: 'Foley',
    color: '#10b981', // Emerald
    lightColor: '#d1fae5',
    darkColor: '#047857',
    icon: '🥾',
    description: 'Foley recording and sound effects reproduction for enhanced audio',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Audio Tools', 'Upload Audio'],
  },
  {
    id: 'music',
    name: 'Music',
    color: '#8b5cf6', // Violet
    lightColor: '#ede9fe',
    darkColor: '#6d28d9',
    icon: '🎵',
    description: 'Music composition, scoring, and licensing for soundtracks',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Access Audio Tools', 'Upload Audio', 'Access Music Library'],
  },
  {
    id: 'qc',
    name: 'Quality Control',
    color: '#22c55e', // Green
    lightColor: '#dcfce7',
    darkColor: '#15803d',
    icon: '✓',
    description: 'Technical QC, standards compliance, and quality assurance',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Create QC Reports', 'Mark Technical Issues', 'Approve Content'],
  },
  {
    id: 'delivery',
    name: 'Delivery',
    color: '#6366f1', // Indigo
    lightColor: '#e0e7ff',
    darkColor: '#4338ca',
    icon: '📦',
    description: 'Final delivery, packaging, and distribution preparation',
    defaultAccess: ['View Media', 'Add Comments', 'Create Tasks', 'Submit for Review', 'Create Deliverables', 'Export Files', 'Approve Final Delivery'],
  },
  {
    id: 'producers',
    name: 'Producers',
    color: '#64748b', // Slate/Gray
    lightColor: '#e2e8f0',
    darkColor: '#334155',
    icon: '🎬',
    description: 'Production oversight, project management, and team coordination',
    defaultAccess: ['View All Media', 'Add Comments', 'Create Tasks', 'Assign Tasks', 'Submit for Review', 'Approve Content', 'Manage Deadlines', 'View Analytics', 'Manage Team'],
  },
];

// Local storage key for custom colors
const STORAGE_KEY = 'postflow_team_colors';

// Get team colors (custom or default)
export function getTeamColors(): TeamColor[] {
  if (typeof window === 'undefined') return defaultTeamColors;
  
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch {
      return defaultTeamColors;
    }
  }
  return defaultTeamColors;
}

// Get color for a specific team
export function getTeamColor(workflowType: WorkflowType): TeamColor {
  const colors = getTeamColors();
  return colors.find(c => c.id === workflowType) || colors[0];
}

// Save custom team colors (Admin only)
export function saveTeamColors(colors: TeamColor[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
}

// Reset to default colors
export function resetTeamColors(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

// Get CSS variables for a team color
export function getTeamColorVars(workflowType: WorkflowType): Record<string, string> {
  const teamColor = getTeamColor(workflowType);
  return {
    '--team-color': teamColor.color,
    '--team-color-light': teamColor.lightColor,
    '--team-color-dark': teamColor.darkColor,
  };
}

// Get Tailwind-compatible color classes
export function getTeamColorClasses(workflowType: WorkflowType) {
  const teamColor = getTeamColor(workflowType);
  
  return {
    // Border colors
    border: `border-[${teamColor.color}]`,
    borderLight: `border-[${teamColor.lightColor}]`,
    
    // Background colors
    bg: `bg-[${teamColor.color}]`,
    bgLight: `bg-[${teamColor.lightColor}]`,
    
    // Text colors
    text: `text-[${teamColor.color}]`,
    textDark: `text-[${teamColor.darkColor}]`,
    
    // Ring colors (for focus states)
    ring: `ring-[${teamColor.color}]`,
  };
}

// Utility to get contrasting text color (black or white) for a given background
export function getContrastTextColor(hexColor: string): string {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  
  // Convert to RGB
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Calculate luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

// Generate a lighter version of a color for backgrounds
export function generateLightColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Mix with white (90% lighter)
  const mixAmount = 0.9;
  const newR = Math.round(r + (255 - r) * mixAmount);
  const newG = Math.round(g + (255 - g) * mixAmount);
  const newB = Math.round(b + (255 - b) * mixAmount);
  
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

// Generate a darker version of a color for borders/text
export function generateDarkColor(hexColor: string): string {
  const hex = hexColor.replace('#', '');
  
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  
  // Darken by 40%
  const darkenAmount = 0.6;
  const newR = Math.round(r * darkenAmount);
  const newG = Math.round(g * darkenAmount);
  const newB = Math.round(b * darkenAmount);
  
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}
/**
 * CC-004 fix: Store Slice Barrel Exports
 *
 * This module provides domain-specific "slices" that re-export subsets of the
 * monolithic appStore. New code should import from these slices instead of
 * importing directly from '../appStore'.
 *
 * Migration path:
 *   BEFORE:  import { appStore } from '../lib/appStore';
 *            const projects = appStore.projects;
 *
 *   AFTER:   import { useProjectsSlice } from '../lib/store/projects';
 *            const { projects, addProject } = useProjectsSlice();
 *
 * Each slice re-exports a thin facade that delegates to the singleton appStore.
 * This keeps backward compatibility intact while providing a clean seam for
 * future migration to React context, Zustand, or server state (TanStack Query).
 *
 * Planned slices (progressively extract from appStore.ts):
 *   1. projects   — Project CRUD, deliverables, team members
 *   2. approvals  — Approval requests, chains, responses
 *   3. comments   — Unified comments, mentions, threads
 *   4. versions   — Unified versions, dependencies, locking
 *   5. messaging  — Chats, messages, DMs
 *   6. schedule   — Tasks, milestones, availability
 *   7. production — Episodes, sequences, shots
 *   8. notifications — Notification CRUD, preferences
 *   9. preferences — User settings, feature flags
 *  10. export     — Export pipeline, delivery presets
 */

export { useProjectsSlice } from './projects';
export { useApprovalsSlice } from './approvals';
export { useNotificationsSlice } from './notifications';

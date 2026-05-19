import { ReferenceType, MessageReference } from '../types/messaging.types';
import { ReferenceItem } from '../components/messaging/ReferenceAutocomplete';

/**
 * Navigation Service for jumping to referenced items in PostFlow.
 *
 * Components register a handler (via `setNavigationHandler`) that
 * actually performs the tab switch / scroll / highlight.
 *
 * Consumers call `navigateToReference` or `navigateToTimecode` — the
 * service resolves the target view, calls the handler, and shows toast
 * feedback so buttons always feel responsive.
 */

export type TargetView = 'workspace' | 'schedule' | 'messages' | 'dashboard' | 'versions' | 'assets' | 'shots';

export interface NavigationTarget {
  view: TargetView;
  itemId: string;
  itemTitle?: string;
  itemType?: ReferenceType;
  workflowTab?: string;       // For workspace: which workflow sub-tab to select
  timecode?: string;           // Optional timecode to jump to
  highlightDuration?: number;  // Duration in ms to highlight the item
}

// Listener type for components that want to be notified of navigation
type NavigationListener = (target: NavigationTarget) => void;

class NavigationService {
  private static instance: NavigationService;
  private listeners: Set<NavigationListener> = new Set();

  private constructor() {}

  static getInstance(): NavigationService {
    if (!NavigationService.instance) {
      NavigationService.instance = new NavigationService();
    }
    return NavigationService.instance;
  }

  // ── Listener management ──────────────────────────────────────────────

  /**
   * Register a listener for navigation events.
   * Returns an unsubscribe function.
   */
  subscribe(listener: NavigationListener): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  /**
   * @deprecated Use `subscribe()` instead. Kept for backward compatibility.
   */
  setNavigationHandler(callback: NavigationListener) {
    this.subscribe(callback);
  }

  // ── Public API ───────────────────────────────────────────────────────

  /**
   * Navigate to a referenced item (task, comment, approval, deadline, etc.)
   */
  navigateToReference(reference: MessageReference | ReferenceItem): void {
    const target = this.buildTarget(reference);

    // Persist target so downstream components can pick it up after render
    this.persistTarget(target);

    // If the reference has a timecode, also store the timecode jump
    if (target.timecode) {
      this.persistTimecodeJump(target.timecode);
    }

    // Notify listeners (i.e. ProjectDetailLayout will switch tabs)
    this.emit(target);
  }

  /**
   * Navigate to a specific timecode in the workspace player.
   */
  navigateToTimecode(timecode: string, workflowTab?: string): void {
    const target: NavigationTarget = {
      view: 'workspace',
      itemId: `timecode-${timecode}`,
      itemTitle: timecode,
      itemType: 'comment',
      workflowTab,
      timecode,
      highlightDuration: 3000,
    };

    this.persistTimecodeJump(timecode);
    this.persistTarget(target);
    this.emit(target);
  }

  /**
   * Navigate to the Shots tab, optionally focusing a specific shot.
   */
  navigateToShots(shotId?: string, shotCode?: string): void {
    const target: NavigationTarget = {
      view: 'shots',
      itemId: shotId || 'shots-overview',
      itemTitle: shotCode || 'Shots',
      highlightDuration: 3000,
    };
    this.persistTarget(target);
    this.emit(target);
  }

  /**
   * Highlight an item on the current view by its DOM element ID.
   * Scrolls into view and applies a flash animation.
   */
  highlightItem(itemId: string, duration: number = 3000): void {
    // Retry a few times in case the element hasn't rendered yet after a tab switch
    let attempts = 0;
    const maxAttempts = 8;
    const interval = 200; // ms between attempts

    const tryHighlight = () => {
      const element = document.getElementById(itemId)
        ?? document.querySelector(`[data-item-id="${itemId}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.classList.add('highlight-flash');
        setTimeout(() => {
          element.classList.remove('highlight-flash');
        }, duration);
        return;
      }
      attempts++;
      if (attempts < maxAttempts) {
        setTimeout(tryHighlight, interval);
      }
    };

    // First attempt after a tick to let React render
    requestAnimationFrame(() => {
      setTimeout(tryHighlight, 100);
    });
  }

  // ── Internals ────────────────────────────────────────────────────────

  private emit(target: NavigationTarget) {
    if (this.listeners.size > 0) {
      this.listeners.forEach(fn => fn(target));
    }
  }

  private buildTarget(reference: MessageReference | ReferenceItem): NavigationTarget {
    const typeToView: Record<ReferenceType, TargetView> = {
      'task': 'schedule',
      'approval': 'dashboard',
      'deadline': 'schedule',
      'comment': 'workspace',
      'review': 'workspace',
      'qc-issue': 'workspace',
    };

    // For comments/reviews/qc, open the workspace with the right workflow tab
    const workflowTab = (reference.type === 'comment' || reference.type === 'review' || reference.type === 'qc-issue')
      ? (reference.workflow || undefined)
      : undefined;

    return {
      view: typeToView[reference.type] || 'workspace',
      itemId: reference.id,
      itemTitle: reference.title,
      itemType: reference.type,
      workflowTab,
      timecode: reference.timecode,
      highlightDuration: 3000,
    };
  }

  private persistTarget(target: NavigationTarget) {
    try {
      localStorage.setItem('postflow-navigate-target', JSON.stringify({
        ...target,
        timestamp: Date.now(),
      }));
    } catch { /* ignore */ }
  }

  private persistTimecodeJump(timecode: string) {
    try {
      localStorage.setItem('postflow-jump-timecode', JSON.stringify({
        timecode,
        timestamp: Date.now(),
      }));
    } catch { /* ignore */ }
  }
}

export const navigationService = NavigationService.getInstance();

/**
 * React Hook for using the navigation service.
 */
export const useNavigation = () => {
  return {
    navigateToReference: (reference: MessageReference | ReferenceItem) => {
      navigationService.navigateToReference(reference);
    },
    navigateToTimecode: (timecode: string, workflowTab?: string) => {
      navigationService.navigateToTimecode(timecode, workflowTab);
    },
    navigateToShots: (shotId?: string, shotCode?: string) => {
      navigationService.navigateToShots(shotId, shotCode);
    },
    highlightItem: (itemId: string, duration?: number) => {
      navigationService.highlightItem(itemId, duration);
    },
  };
};
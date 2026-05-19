import { useEffect } from 'react';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  description: string;
  action: () => void;
}

interface UseKeyboardShortcutsProps {
  shortcuts: KeyboardShortcut[];
  enabled?: boolean;
}

export function useKeyboardShortcuts({ shortcuts, enabled = true }: UseKeyboardShortcutsProps) {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't trigger shortcuts when typing in inputs
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement ||
        (event.target as HTMLElement).isContentEditable
      ) {
        return;
      }

      for (const shortcut of shortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase() || 
                          event.code.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatches = shortcut.ctrl ? (event.ctrlKey || event.metaKey) : !event.ctrlKey && !event.metaKey;
        const shiftMatches = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatches = shortcut.alt ? event.altKey : !event.altKey;

        if (keyMatches && ctrlMatches && shiftMatches && altMatches) {
          event.preventDefault();
          shortcut.action();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts, enabled]);
}

// Common keyboard shortcut presets
export const playbackShortcuts = {
  playPause: (onToggle: () => void): KeyboardShortcut => ({
    key: ' ',
    description: 'Play/Pause',
    action: onToggle,
  }),
  skipBackward: (onSkip: () => void): KeyboardShortcut => ({
    key: 'j',
    description: 'Skip backward 1 second',
    action: onSkip,
  }),
  skipForward: (onSkip: () => void): KeyboardShortcut => ({
    key: 'l',
    description: 'Skip forward 1 second',
    action: onSkip,
  }),
  frameBackward: (onFrame: () => void): KeyboardShortcut => ({
    key: 'ArrowLeft',
    description: 'Previous frame',
    action: onFrame,
  }),
  frameForward: (onFrame: () => void): KeyboardShortcut => ({
    key: 'ArrowRight',
    description: 'Next frame',
    action: onFrame,
  }),
  toggleFullscreen: (onToggle: () => void): KeyboardShortcut => ({
    key: 'f',
    description: 'Toggle fullscreen',
    action: onToggle,
  }),
};

export const navigationShortcuts = {
  search: (onSearch: () => void): KeyboardShortcut => ({
    key: 'k',
    ctrl: true,
    description: 'Open search',
    action: onSearch,
  }),
  help: (onHelp: () => void): KeyboardShortcut => ({
    key: '?',
    shift: true,
    description: 'Show keyboard shortcuts',
    action: onHelp,
  }),
  escape: (onEscape: () => void): KeyboardShortcut => ({
    key: 'Escape',
    description: 'Close modal/cancel',
    action: onEscape,
  }),
};

export const commentShortcuts = {
  newComment: (onCreate: () => void): KeyboardShortcut => ({
    key: 'c',
    description: 'Add comment at current time',
    action: onCreate,
  }),
  resolveComment: (onResolve: () => void): KeyboardShortcut => ({
    key: 'r',
    description: 'Resolve selected comment',
    action: onResolve,
  }),
  nextComment: (onNext: () => void): KeyboardShortcut => ({
    key: 'n',
    description: 'Jump to next comment',
    action: onNext,
  }),
  previousComment: (onPrev: () => void): KeyboardShortcut => ({
    key: 'p',
    description: 'Jump to previous comment',
    action: onPrev,
  }),
};

/**
 * PictureLockDialog — Phase 5: Confirmation dialog for Picture Lock.
 *
 * Shown when:
 * 1. The Editing workflow reaches its terminal state — prompts to activate Picture Lock
 * 2. Someone tries to upload a new editorial version after Picture Lock — warns with admin override
 */

import React, { useState } from 'react';
import { Film, AlertTriangle, Lock, ShieldAlert, X } from 'lucide-react';

interface PictureLockDialogProps {
  mode: 'activate' | 'override';
  deliverableName?: string;
  lockedBy?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PictureLockDialog({ mode, deliverableName, lockedBy, onConfirm, onCancel }: PictureLockDialogProps) {
  const [confirmed, setConfirmed] = useState(false);

  if (mode === 'activate') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-blue-50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 rounded-full">
                <Film size={20} className="text-blue-600" />
              </div>
              <div>
                <h3 className="text-zinc-900">Activate Picture Lock</h3>
                <p className="text-xs text-blue-600">
                  {deliverableName || 'Deliverable'}
                </p>
              </div>
            </div>
            <button onClick={onCancel} className="p-1 rounded-full hover:bg-zinc-100 transition-colors">
              <X size={18} className="text-zinc-500" />
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-4 space-y-4">
            <p className="text-sm text-zinc-700">
              The Editorial workflow has reached its final state. Activating Picture Lock will:
            </p>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li className="flex items-start gap-2">
                <Lock size={14} className="text-blue-500 mt-0.5 shrink-0" />
                <span>Lock the current editorial version — no further edits without admin override</span>
              </li>
              <li className="flex items-start gap-2">
                <Lock size={14} className="text-blue-500 mt-0.5 shrink-0" />
                <span>Signal downstream workflows (VFX, Color, Sound) that they can safely proceed</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertTriangle size={14} className="text-amber-500 mt-0.5 shrink-0" />
                <span>Any future editorial changes will trigger a dependency cascade, marking downstream work as outdated</span>
              </li>
            </ul>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={e => setConfirmed(e.target.checked)}
                className="rounded border-zinc-300"
              />
              <span className="text-xs text-zinc-600">
                I understand that Picture Lock affects all downstream workflows
              </span>
            </label>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-3 border-t border-zinc-100 bg-zinc-50">
            <button
              onClick={onCancel}
              className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-800 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={!confirmed}
              className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-blue-500 text-white hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Lock size={14} />
              Activate Picture Lock
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Override mode — warning when trying to upload after Picture Lock
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-red-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-full">
              <ShieldAlert size={20} className="text-red-600" />
            </div>
            <div>
              <h3 className="text-zinc-900">Picture Lock Override Required</h3>
              <p className="text-xs text-red-600">
                {deliverableName || 'Deliverable'} — Editorial is locked
              </p>
            </div>
          </div>
          <button onClick={onCancel} className="p-1 rounded-full hover:bg-zinc-100 transition-colors">
            <X size={18} className="text-zinc-500" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          <div className="flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
            <AlertTriangle size={16} className="text-red-500 mt-0.5 shrink-0" />
            <div className="text-sm text-red-700">
              Picture Lock was activated by <span className="font-medium">{lockedBy || 'a producer'}</span>.
              Uploading a new editorial version will trigger a dependency cascade, marking all downstream
              work (VFX, Color, Sound) as outdated.
            </div>
          </div>

          <p className="text-sm text-zinc-600">
            Are you sure you want to override Picture Lock? This action requires admin privileges
            and will notify all affected team members.
          </p>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={e => setConfirmed(e.target.checked)}
              className="rounded border-zinc-300"
            />
            <span className="text-xs text-zinc-600">
              I understand that this will invalidate downstream workflows
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-3 border-t border-zinc-100 bg-zinc-50">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm text-zinc-600 hover:text-zinc-800 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!confirmed}
            className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-red-500 text-white hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ShieldAlert size={14} />
            Override Picture Lock
          </button>
        </div>
      </div>
    </div>
  );
}

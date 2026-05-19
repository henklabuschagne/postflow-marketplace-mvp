/**
 * Phase 4: Comment Visibility Picker
 * Dropdown for setting comment visibility when composing.
 */
import React, { useState, useRef, useEffect } from 'react';
import { Globe, Lock, Building2, ChevronDown } from 'lucide-react';

type Visibility = 'public' | 'internal' | 'department';

interface CommentVisibilityPickerProps {
  value: Visibility;
  department?: string;
  onChange: (visibility: Visibility, department?: string) => void;
  departments?: string[];
}

const OPTIONS: { value: Visibility; label: string; desc: string; icon: React.ElementType }[] = [
  { value: 'public', label: 'Public', desc: 'Visible to everyone', icon: Globe },
  { value: 'internal', label: 'Internal', desc: 'Team members only', icon: Lock },
  { value: 'department', label: 'Department', desc: 'Specific department', icon: Building2 },
];

const DEFAULT_DEPARTMENTS = ['editing', 'vfx', 'color', 'sound-design', 'music', 'subtitles', 'foley', 'adr'];

export function CommentVisibilityPicker({ value, department, onChange, departments = DEFAULT_DEPARTMENTS }: CommentVisibilityPickerProps) {
  const [open, setOpen] = useState(false);
  const [showDeptPicker, setShowDeptPicker] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
        setShowDeptPicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const current = OPTIONS.find(o => o.value === value) || OPTIONS[0];
  const Icon = current.icon;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1 px-2 py-1 text-xs rounded border border-zinc-300 hover:bg-zinc-50 transition-colors"
      >
        <Icon size={14} className="text-zinc-500" />
        <span className="text-zinc-700">{current.label}</span>
        {value === 'department' && department && (
          <span className="text-zinc-400">({department})</span>
        )}
        <ChevronDown size={12} className="text-zinc-400" />
      </button>

      {open && !showDeptPicker && (
        <div className="absolute bottom-full mb-1 left-0 w-56 bg-white border border-zinc-200 rounded-lg shadow-lg z-50">
          {OPTIONS.map(opt => {
            const OptIcon = opt.icon;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  if (opt.value === 'department') {
                    setShowDeptPicker(true);
                  } else {
                    onChange(opt.value);
                    setOpen(false);
                  }
                }}
                className={`w-full flex items-start gap-2 px-3 py-2 hover:bg-zinc-50 text-left ${
                  value === opt.value ? 'bg-zinc-50' : ''
                }`}
              >
                <OptIcon size={16} className="text-zinc-500 mt-0.5 shrink-0" />
                <div>
                  <div className="text-sm text-zinc-900">{opt.label}</div>
                  <div className="text-xs text-zinc-500">{opt.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {open && showDeptPicker && (
        <div className="absolute bottom-full mb-1 left-0 w-48 bg-white border border-zinc-200 rounded-lg shadow-lg z-50 max-h-52 overflow-y-auto">
          <div className="px-3 py-2 text-xs text-zinc-500 border-b border-zinc-100">
            Select department
          </div>
          {departments.map(dept => (
            <button
              key={dept}
              type="button"
              onClick={() => {
                onChange('department', dept);
                setOpen(false);
                setShowDeptPicker(false);
              }}
              className={`w-full text-left px-3 py-1.5 text-sm hover:bg-zinc-50 capitalize ${
                department === dept ? 'bg-zinc-50 text-zinc-900' : 'text-zinc-700'
              }`}
            >
              {dept.replace('-', ' ')}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

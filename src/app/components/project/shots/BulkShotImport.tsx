/**
 * BulkShotImport — CSV upload dialog with drag-and-drop and column mapping.
 * Phase 1.5+: Enhanced with DnD drop zone and interactive column mapping UI.
 *
 * Expected CSV columns: shotCode, frameStart, frameEnd, department, priority?, description?, assignedTo?
 */

import { useState, useRef, useCallback, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '../../ui/dialog';
import { Button } from '../../ui/button';
import { Badge } from '../../ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../ui/select';
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Download,
  ArrowRight,
  ArrowLeft,
  Columns3,
  X,
  FileUp,
  RotateCcw,
  Save,
} from 'lucide-react';
import type { ShotCSVRow, ShotImportResult } from '../../../types/production.types';

// ─── Types ───────────────────────────────────────────────────────────

interface BulkShotImportProps {
  open: boolean;
  onClose: () => void;
  sequenceId: string;
  episodeId?: string;
  projectId: string;
  onImport: (sequenceId: string, episodeId: string | undefined, projectId: string, rows: ShotCSVRow[]) => Promise<ShotImportResult | null>;
}

/** Target fields the CSV columns can be mapped to */
type MappableField = 'shotCode' | 'frameStart' | 'frameEnd' | 'department' | 'priority' | 'description' | 'assignedTo';

const FIELD_CONFIG: Array<{ field: MappableField; label: string; required: boolean; hint: string }> = [
  { field: 'shotCode',    label: 'Shot Code',   required: true,  hint: 'e.g. SH010, EP01_SC02_SH030' },
  { field: 'frameStart',  label: 'Frame Start', required: true,  hint: 'Integer, e.g. 1001' },
  { field: 'frameEnd',    label: 'Frame End',   required: true,  hint: 'Integer, e.g. 1048' },
  { field: 'department',  label: 'Department',  required: true,  hint: 'vfx, editorial, color, sound, etc.' },
  { field: 'priority',    label: 'Priority',    required: false, hint: 'low, medium, high, critical' },
  { field: 'description', label: 'Description', required: false, hint: 'Free text' },
  { field: 'assignedTo',  label: 'Assigned To', required: false, hint: 'Comma-separated user IDs' },
];

type ImportStep = 'upload' | 'mapping' | 'preview' | 'result';

// ─── CSV Parsing ─────────────────────────────────────────────────────

function parseCSVRaw(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.trim().split('\n');
  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = lines[0].split(',').map(h => h.trim());
  const rows = lines.slice(1)
    .filter(l => l.trim())
    .map(line => line.split(',').map(c => c.trim()));

  return { headers, rows };
}

/** Auto-detect column mapping based on header names */
function autoDetectMapping(headers: string[]): Record<MappableField, number | null> {
  const lower = headers.map(h => h.toLowerCase().replace(/[^a-z0-9]/g, ''));
  const mapping: Record<MappableField, number | null> = {
    shotCode: null,
    frameStart: null,
    frameEnd: null,
    department: null,
    priority: null,
    description: null,
    assignedTo: null,
  };

  const aliases: Record<MappableField, string[]> = {
    shotCode:    ['shotcode', 'shot', 'code', 'shotname', 'name', 'shotid'],
    frameStart:  ['framestart', 'startframe', 'start', 'framein', 'in', 'tcin'],
    frameEnd:    ['frameend', 'endframe', 'end', 'frameout', 'out', 'tcout'],
    department:  ['department', 'dept', 'department', 'team', 'pipeline'],
    priority:    ['priority', 'pri', 'urgency'],
    description: ['description', 'desc', 'notes', 'note', 'comment'],
    assignedTo:  ['assignedto', 'assigned', 'artist', 'owner', 'assignee'],
  };

  for (const [field, aliasList] of Object.entries(aliases)) {
    const idx = lower.findIndex(h => aliasList.includes(h));
    if (idx !== -1) {
      mapping[field as MappableField] = idx;
    }
  }

  return mapping;
}

function applyMapping(rawRows: string[][], mapping: Record<MappableField, number | null>): ShotCSVRow[] {
  return rawRows.map(cols => ({
    shotCode:    mapping.shotCode !== null ? (cols[mapping.shotCode] || '') : '',
    frameStart:  mapping.frameStart !== null ? (cols[mapping.frameStart] || '0') : '0',
    frameEnd:    mapping.frameEnd !== null ? (cols[mapping.frameEnd] || '0') : '0',
    department:  mapping.department !== null ? (cols[mapping.department] || 'other') : 'other',
    priority:    mapping.priority !== null ? (cols[mapping.priority] || undefined) : undefined,
    description: mapping.description !== null ? (cols[mapping.description] || undefined) : undefined,
    assignedTo:  mapping.assignedTo !== null ? (cols[mapping.assignedTo] || undefined) : undefined,
  }));
}

const EXAMPLE_CSV = `shotCode,frameStart,frameEnd,department,priority,description
SH010,1001,1048,vfx,high,Explosion wide shot
SH020,1049,1120,vfx,medium,Debris close-up
SH030,1121,1200,editorial,low,Reaction shot`;

// ─── Component ───────────────────────────────────────────────────────

export function BulkShotImport({ open, onClose, sequenceId, episodeId, projectId, onImport }: BulkShotImportProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Saved mapping persistence ───────────────────────────────────────
  const MAPPING_STORAGE_KEY = `postflow-csv-mapping-${projectId}`;
  const [usingSavedMapping, setUsingSavedMapping] = useState(false);

  const loadSavedMapping = useCallback((): Record<MappableField, string | null> | null => {
    try {
      const raw = localStorage.getItem(MAPPING_STORAGE_KEY);
      if (!raw) return null;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object' && saved.version === 1) {
        return saved.headerMap as Record<MappableField, string | null>;
      }
    } catch { /* ignore */ }
    return null;
  }, [MAPPING_STORAGE_KEY]);

  const saveMappingToStorage = useCallback((currentMapping: Record<MappableField, number | null>, headers: string[]) => {
    try {
      // Store as header-name mapping (not index) so it survives column reordering
      const headerMap = {} as Record<MappableField, string | null>;
      for (const field of Object.keys(currentMapping) as MappableField[]) {
        const idx = currentMapping[field];
        headerMap[field] = idx !== null ? headers[idx] : null;
      }
      localStorage.setItem(MAPPING_STORAGE_KEY, JSON.stringify({
        version: 1,
        headerMap,
        savedAt: new Date().toISOString(),
      }));
    } catch { /* ignore */ }
  }, [MAPPING_STORAGE_KEY]);

  const clearSavedMapping = useCallback(() => {
    try {
      localStorage.removeItem(MAPPING_STORAGE_KEY);
    } catch { /* ignore */ }
    setUsingSavedMapping(false);
  }, [MAPPING_STORAGE_KEY]);

  /** Apply a saved header-name mapping to current headers, returning index-based mapping */
  const applySavedHeaderMap = useCallback((
    savedHeaderMap: Record<MappableField, string | null>,
    headers: string[]
  ): Record<MappableField, number | null> => {
    const lowerHeaders = headers.map(h => h.toLowerCase().trim());
    const result: Record<MappableField, number | null> = {
      shotCode: null, frameStart: null, frameEnd: null, department: null,
      priority: null, description: null, assignedTo: null,
    };
    for (const field of Object.keys(savedHeaderMap) as MappableField[]) {
      const savedName = savedHeaderMap[field];
      if (savedName) {
        const idx = lowerHeaders.indexOf(savedName.toLowerCase().trim());
        if (idx !== -1) result[field] = idx;
      }
    }
    return result;
  }, []);

  // Wizard state
  const [step, setStep] = useState<ImportStep>('upload');

  // Upload step
  const [fileName, setFileName] = useState<string | null>(null);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Mapping step
  const [mapping, setMapping] = useState<Record<MappableField, number | null>>({
    shotCode: null, frameStart: null, frameEnd: null, department: null,
    priority: null, description: null, assignedTo: null,
  });

  // Preview step
  const [mappedRows, setMappedRows] = useState<ShotCSVRow[]>([]);

  // Result step
  const [result, setResult] = useState<ShotImportResult | null>(null);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Validation ───────────────────────────────────────────────────────

  const requiredFieldsMapped = useMemo(() => {
    return FIELD_CONFIG.filter(f => f.required).every(f => mapping[f.field] !== null);
  }, [mapping]);

  const mappingWarnings = useMemo(() => {
    const warnings: string[] = [];
    // Check for duplicate column mappings
    const usedCols = Object.values(mapping).filter(v => v !== null);
    if (new Set(usedCols).size !== usedCols.length) {
      warnings.push('Multiple fields are mapped to the same column');
    }
    return warnings;
  }, [mapping]);

  // ── Reset ────────────────────────────────────────────────────────────

  const reset = () => {
    setStep('upload');
    setFileName(null);
    setRawHeaders([]);
    setRawRows([]);
    setMapping({ shotCode: null, frameStart: null, frameEnd: null, department: null, priority: null, description: null, assignedTo: null });
    setMappedRows([]);
    setResult(null);
    setImporting(false);
    setError(null);
    setIsDragging(false);
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // ── File handling ────────────────────────────────────────────────────

  const processFile = useCallback((file: File) => {
    setError(null);
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const { headers, rows } = parseCSVRaw(text);
      if (headers.length === 0 || rows.length === 0) {
        setError('Could not parse CSV. Ensure the file has a header row and at least one data row.');
        return;
      }
      setRawHeaders(headers);
      setRawRows(rows);

      // Try saved mapping first, then fall back to auto-detect
      const savedHeaderMap = loadSavedMapping();
      let finalMapping: Record<MappableField, number | null>;
      let isSaved = false;

      if (savedHeaderMap) {
        const restoredMapping = applySavedHeaderMap(savedHeaderMap, headers);
        // Check if the saved mapping resolved any required fields
        const savedRequiredCount = FIELD_CONFIG.filter(f => f.required && restoredMapping[f.field] !== null).length;
        if (savedRequiredCount > 0) {
          finalMapping = restoredMapping;
          isSaved = true;
        } else {
          finalMapping = autoDetectMapping(headers);
        }
      } else {
        finalMapping = autoDetectMapping(headers);
      }

      setMapping(finalMapping);
      setUsingSavedMapping(isSaved);
      setStep('mapping');
    };
    reader.readAsText(file);
  }, [loadSavedMapping, applySavedHeaderMap]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  // ── Drag and drop ────────────────────────────────────────────────────

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only set false if leaving the drop zone entirely
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const { clientX: x, clientY: y } = e;
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setIsDragging(false);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.csv') || file.type === 'text/csv')) {
      processFile(file);
    } else {
      setError('Please drop a CSV file.');
    }
  }, [processFile]);

  // ── Mapping step handlers ────────────────────────────────────────────

  const updateMapping = (field: MappableField, colIndex: number | null) => {
    setMapping(prev => ({ ...prev, [field]: colIndex }));
  };

  const proceedToPreview = () => {
    const rows = applyMapping(rawRows, mapping);
    setMappedRows(rows);
    // Save the current mapping for future imports
    saveMappingToStorage(mapping, rawHeaders);
    setStep('preview');
  };

  // ── Import ───────────────────────────────────────────────────────────

  const handleImport = async () => {
    setImporting(true);
    setError(null);
    try {
      const r = await onImport(sequenceId, episodeId, projectId, mappedRows);
      if (r) {
        setResult(r);
        setStep('result');
      }
    } catch {
      setError('Import failed. Please try again.');
    }
    setImporting(false);
  };

  const downloadTemplate = () => {
    const blob = new Blob([EXAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shot-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ── Step indicator ───────────────────────────────────────────────────

  const steps: { key: ImportStep; label: string }[] = [
    { key: 'upload', label: 'Upload' },
    { key: 'mapping', label: 'Map Columns' },
    { key: 'preview', label: 'Preview' },
    { key: 'result', label: 'Done' },
  ];

  const stepIndex = steps.findIndex(s => s.key === step);

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5" />
            Bulk Shot Import
          </DialogTitle>
          <DialogDescription>
            Upload a CSV file, map columns, preview, and import.
          </DialogDescription>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center gap-1 mb-2">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center">
              {i > 0 && <div className={`w-6 h-px mx-1 ${i <= stepIndex ? 'bg-primary' : 'bg-border'}`} />}
              <div className={`flex items-center gap-1.5 px-2 py-1 rounded-full text-[11px] transition-colors ${
                i === stepIndex ? 'bg-primary/10 text-primary' : i < stepIndex ? 'text-primary' : 'text-muted-foreground'
              }`}
                style={i === stepIndex ? { fontWeight: 500 } : undefined}
              >
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] ${
                  i < stepIndex ? 'bg-primary text-primary-foreground' : i === stepIndex ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}
                  style={{ fontWeight: 600 }}
                >
                  {i < stepIndex ? <CheckCircle2 className="w-3 h-3" /> : i + 1}
                </span>
                {s.label}
              </div>
            </div>
          ))}
        </div>

        {/* Step content */}
        {step === 'upload' && (
          <div className="space-y-4">
            {/* Drag-and-drop zone */}
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-primary bg-primary/5 scale-[1.01]'
                  : 'border-border hover:border-primary/50'
              }`}
              onClick={() => fileRef.current?.click()}
              onDragEnter={handleDragEnter}
              onDragLeave={handleDragLeave}
              onDragOver={handleDragOver}
              onDrop={handleDrop}
            >
              <input
                ref={fileRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={handleFileInput}
              />
              {isDragging ? (
                <div className="space-y-2 pointer-events-none">
                  <FileUp className="w-10 h-10 mx-auto text-primary animate-bounce" />
                  <p className="text-sm text-primary" style={{ fontWeight: 500 }}>Drop your CSV file here</p>
                </div>
              ) : fileName ? (
                <div className="flex items-center justify-center gap-2 text-sm">
                  <FileText className="w-5 h-5 text-primary" />
                  <span>{fileName}</span>
                  <Badge variant="secondary">{rawRows.length} rows</Badge>
                  <Badge variant="outline">{rawHeaders.length} columns</Badge>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="w-8 h-8 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Drag & drop a CSV file, or click to browse
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Required columns: shotCode, frameStart, frameEnd, department
                  </p>
                </div>
              )}
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}

            <Button variant="ghost" size="sm" onClick={downloadTemplate} className="text-xs">
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Download CSV template
            </Button>
          </div>
        )}

        {step === 'mapping' && (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground flex items-center gap-2">
              <Columns3 className="w-4 h-4" />
              Map your CSV columns to shot fields. Auto-detected mappings are pre-filled.
            </div>

            {/* Saved mapping indicator */}
            {usingSavedMapping && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 border border-blue-200 text-xs">
                <Save className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-blue-700 flex-1">Using your saved column mapping for this project</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[10px] px-2 text-blue-600 hover:text-blue-800"
                  onClick={() => {
                    // Reset to auto-detect
                    const autoMap = autoDetectMapping(rawHeaders);
                    setMapping(autoMap);
                    setUsingSavedMapping(false);
                  }}
                >
                  <RotateCcw className="w-3 h-3 mr-1" />
                  Re-detect
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-[10px] px-2 text-red-500 hover:text-red-700"
                  onClick={clearSavedMapping}
                >
                  <X className="w-3 h-3 mr-1" />
                  Clear Saved
                </Button>
              </div>
            )}

            <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
              {FIELD_CONFIG.map(fc => {
                const currentVal = mapping[fc.field];
                return (
                  <div key={fc.field} className="flex items-center gap-3 p-2 rounded-lg border border-border/50 bg-card">
                    {/* Field info */}
                    <div className="w-32 shrink-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm" style={{ fontWeight: 500 }}>{fc.label}</span>
                        {fc.required && <span className="text-destructive text-xs">*</span>}
                      </div>
                      <span className="text-[10px] text-muted-foreground">{fc.hint}</span>
                    </div>

                    {/* Arrow */}
                    <ArrowLeft className="w-3.5 h-3.5 text-muted-foreground shrink-0" />

                    {/* Column selector */}
                    <div className="flex-1">
                      <Select
                        value={currentVal !== null ? String(currentVal) : '__none__'}
                        onValueChange={(v) => updateMapping(fc.field, v === '__none__' ? null : parseInt(v, 10))}
                      >
                        <SelectTrigger className="w-full h-8 text-xs">
                          <SelectValue placeholder="Select column..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">
                            <span className="text-muted-foreground">— Not mapped —</span>
                          </SelectItem>
                          {rawHeaders.map((h, i) => (
                            <SelectItem key={i} value={String(i)}>
                              <span className="flex items-center gap-2">
                                <span className="text-[10px] text-muted-foreground w-5">#{i + 1}</span>
                                <span>{h}</span>
                                {/* Show a sample value */}
                                {rawRows[0]?.[i] && (
                                  <span className="text-muted-foreground text-[10px] ml-1 truncate max-w-[120px]">
                                    ({rawRows[0][i]})
                                  </span>
                                )}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Status indicator */}
                    <div className="shrink-0">
                      {currentVal !== null ? (
                        <div className="flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                          <button
                            className="text-muted-foreground hover:text-foreground"
                            onClick={() => updateMapping(fc.field, null)}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : fc.required ? (
                        <AlertCircle className="w-4 h-4 text-destructive" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border border-border" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Mapping warnings */}
            {mappingWarnings.length > 0 && (
              <div className="space-y-1">
                {mappingWarnings.map((w, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-amber-600">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {w}
                  </div>
                ))}
              </div>
            )}

            {/* Data preview strip */}
            <div className="border rounded-lg overflow-hidden">
              <div className="bg-muted/50 px-3 py-1.5 text-[10px] text-muted-foreground" style={{ fontWeight: 500 }}>
                SAMPLE DATA (first 3 rows)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead>
                    <tr className="border-b border-border">
                      {rawHeaders.map((h, i) => {
                        // Check if this column is mapped
                        const mappedField = Object.entries(mapping).find(([, colIdx]) => colIdx === i);
                        return (
                          <th key={i} className="text-left px-2 py-1.5">
                            <span className={mappedField ? 'text-primary' : 'text-muted-foreground'}>
                              {h}
                            </span>
                            {mappedField && (
                              <Badge variant="outline" className="ml-1 text-[8px] h-3.5 px-1">
                                {FIELD_CONFIG.find(f => f.field === mappedField[0])?.label}
                              </Badge>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {rawRows.slice(0, 3).map((row, ri) => (
                      <tr key={ri} className="border-b border-border/50 last:border-0">
                        {row.map((cell, ci) => {
                          const isMapped = Object.values(mapping).includes(ci);
                          return (
                            <td key={ci} className={`px-2 py-1 ${isMapped ? '' : 'text-muted-foreground/50'}`}>
                              {cell || '—'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {step === 'preview' && (
          <div className="space-y-4">
            <div className="text-sm text-muted-foreground">
              {mappedRows.length} shot{mappedRows.length !== 1 ? 's' : ''} ready to import
            </div>

            <div className="max-h-64 overflow-auto border rounded-lg">
              <table className="w-full text-xs">
                <thead className="bg-muted/50 sticky top-0">
                  <tr>
                    <th className="text-left px-3 py-2">Shot Code</th>
                    <th className="text-left px-3 py-2">Frames</th>
                    <th className="text-left px-3 py-2">Dept</th>
                    <th className="text-left px-3 py-2">Priority</th>
                    <th className="text-left px-3 py-2">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {mappedRows.slice(0, 30).map((r, i) => {
                    const hasError = !r.shotCode || r.frameStart === '0' && r.frameEnd === '0';
                    return (
                      <tr key={i} className={`border-t border-border ${hasError ? 'bg-destructive/5' : ''}`}>
                        <td className="px-3 py-1.5">
                          {r.shotCode || <span className="text-destructive italic">Missing</span>}
                        </td>
                        <td className="px-3 py-1.5">{r.frameStart}–{r.frameEnd}</td>
                        <td className="px-3 py-1.5">{r.department}</td>
                        <td className="px-3 py-1.5">{r.priority || '—'}</td>
                        <td className="px-3 py-1.5 max-w-[160px] truncate">{r.description || '—'}</td>
                      </tr>
                    );
                  })}
                  {mappedRows.length > 30 && (
                    <tr className="border-t border-border">
                      <td colSpan={5} className="px-3 py-1.5 text-muted-foreground text-center">
                        ...and {mappedRows.length - 30} more
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}
          </div>
        )}

        {step === 'result' && result && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <CheckCircle2 className="w-5 h-5 text-green-500" />
              <span>Import complete</span>
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl text-green-500" style={{ fontWeight: 600 }}>{result.created}</div>
                <div className="text-xs text-muted-foreground">Created</div>
              </div>
              <div>
                <div className="text-2xl text-amber-500" style={{ fontWeight: 600 }}>{result.skipped}</div>
                <div className="text-xs text-muted-foreground">Skipped</div>
              </div>
              <div>
                <div className="text-2xl text-red-500" style={{ fontWeight: 600 }}>{result.errors.length}</div>
                <div className="text-xs text-muted-foreground">Errors</div>
              </div>
            </div>
            {result.errors.length > 0 && (
              <div className="max-h-32 overflow-auto text-xs space-y-1">
                {result.errors.map((err, i) => (
                  <div key={i} className="flex items-start gap-2 text-destructive">
                    <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                    <span>Row {err.row} ({err.shotCode}): {err.error}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Footer with navigation */}
        <DialogFooter className="flex items-center gap-2">
          {step === 'upload' && (
            <>
              <Button variant="ghost" onClick={handleClose}>Cancel</Button>
              <Button
                onClick={() => setStep('mapping')}
                disabled={rawRows.length === 0}
              >
                Next: Map Columns
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </>
          )}
          {step === 'mapping' && (
            <>
              <Button variant="ghost" onClick={() => setStep('upload')}>
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                Back
              </Button>
              <div className="flex-1" />
              <Button
                onClick={proceedToPreview}
                disabled={!requiredFieldsMapped}
              >
                Next: Preview
                <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
              </Button>
            </>
          )}
          {step === 'preview' && (
            <>
              <Button variant="ghost" onClick={() => setStep('mapping')}>
                <ArrowLeft className="w-3.5 h-3.5 mr-1.5" />
                Back
              </Button>
              <div className="flex-1" />
              <Button onClick={handleImport} disabled={mappedRows.length === 0 || importing}>
                {importing ? 'Importing...' : `Import ${mappedRows.length} Shots`}
              </Button>
            </>
          )}
          {step === 'result' && (
            <Button onClick={handleClose}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
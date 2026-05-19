import { format } from 'date-fns';
import type { 
  ExportOptions, 
  ExportItem, 
  ExportResult, 
  EDLEntry 
} from '../../types/export.types';

/**
 * Export Service
 * Handles exporting comments, markers, and notes to various formats
 */

// Frame rate for timecode calculations (default 24fps)
const FRAME_RATE = 24;

/**
 * Convert seconds to timecode (HH:MM:SS:FF)
 */
function secondsToTimecode(seconds: number, frameRate: number = FRAME_RATE): string {
  const totalFrames = Math.floor(seconds * frameRate);
  const frames = totalFrames % frameRate;
  const totalSeconds = Math.floor(totalFrames / frameRate);
  const secs = totalSeconds % 60;
  const totalMinutes = Math.floor(totalSeconds / 60);
  const mins = totalMinutes % 60;
  const hours = Math.floor(totalMinutes / 60);

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

/**
 * Export to EDL (Edit Decision List)
 */
export function exportToEDL(items: ExportItem[], options: ExportOptions): ExportResult {
  try {
    const edlEntries: EDLEntry[] = [];
    let eventNumber = 1;

    // Sort items by timecode
    const sortedItems = [...items]
      .filter(item => item.timeInSeconds !== undefined)
      .sort((a, b) => (a.timeInSeconds || 0) - (b.timeInSeconds || 0));

    // Convert to EDL format
    sortedItems.forEach(item => {
      const timeInSeconds = item.timeInSeconds || 0;
      const timecode = secondsToTimecode(timeInSeconds);
      
      // Create EDL entry
      edlEntries.push({
        eventNumber: eventNumber++,
        reelName: 'AX',
        trackType: 'V',
        transitionType: 'C',
        sourceIn: timecode,
        sourceOut: timecode,
        recordIn: timecode,
        recordOut: timecode,
        comment: item.content,
        marker: item.type === 'marker' ? item.content : undefined,
        clipName: `${item.type.toUpperCase()}_${item.id}`,
      });
    });

    // Generate EDL content
    let edlContent = 'TITLE: PostFlow Export\n';
    edlContent += `FCM: NON-DROP FRAME\n\n`;

    edlEntries.forEach(entry => {
      edlContent += `${String(entry.eventNumber).padStart(3, '0')}  ${entry.reelName}       ${entry.trackType}     ${entry.transitionType}        `;
      edlContent += `${entry.sourceIn} ${entry.sourceOut} ${entry.recordIn} ${entry.recordOut}\n`;
      
      if (entry.clipName) {
        edlContent += `* FROM CLIP NAME: ${entry.clipName}\n`;
      }
      
      if (entry.comment) {
        edlContent += `* COMMENT: ${entry.comment}\n`;
      }
      
      if (entry.marker) {
        edlContent += `* MARKER: ${entry.marker}\n`;
      }
      
      edlContent += '\n';
    });

    const blob = new Blob([edlContent], { type: 'text/plain' });
    const filename = `postflow_export_${format(new Date(), 'yyyyMMdd_HHmmss')}.edl`;

    return {
      success: true,
      filename,
      format: 'edl',
      itemCount: edlEntries.length,
      blob,
    };
  } catch (error) {
    return {
      success: false,
      filename: '',
      format: 'edl',
      itemCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Export to CSV
 */
export function exportToCSV(items: ExportItem[], options: ExportOptions): ExportResult {
  try {
    // CSV Headers
    const headers = [
      'Type',
      'Timecode',
      'Content',
      'Author',
      'Role',
      'Workflow',
      'Status',
      'Resolved',
      'Created',
      'Updated',
      'Replies',
    ];

    // Escape CSV value
    const escapeCSV = (value: any): string => {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (str.includes(',') || str.includes('"') || str.includes('\n')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    // Build CSV rows
    const rows = [headers.join(',')];

    items.forEach(item => {
      const row = [
        escapeCSV(item.type),
        escapeCSV(item.timecode || (item.timeInSeconds ? secondsToTimecode(item.timeInSeconds) : '')),
        escapeCSV(item.content),
        escapeCSV(item.author),
        escapeCSV(item.authorRole || ''),
        escapeCSV(item.workflow || ''),
        escapeCSV(item.status || ''),
        escapeCSV(item.resolved ? 'Yes' : 'No'),
        escapeCSV(format(item.createdAt, 'yyyy-MM-dd HH:mm:ss')),
        escapeCSV(item.updatedAt ? format(item.updatedAt, 'yyyy-MM-dd HH:mm:ss') : ''),
        escapeCSV(item.replies?.length || 0),
      ];
      rows.push(row.join(','));

      // Include replies as separate rows
      if (options.includeMetadata && item.replies && item.replies.length > 0) {
        item.replies.forEach(reply => {
          const replyRow = [
            escapeCSV(`${item.type}-reply`),
            escapeCSV(reply.timecode || ''),
            escapeCSV(`  ↳ ${reply.content}`),
            escapeCSV(reply.author),
            escapeCSV(reply.authorRole || ''),
            escapeCSV(item.workflow || ''),
            escapeCSV(''),
            escapeCSV(''),
            escapeCSV(format(reply.createdAt, 'yyyy-MM-dd HH:mm:ss')),
            escapeCSV(''),
            escapeCSV(''),
          ];
          rows.push(replyRow.join(','));
        });
      }
    });

    const csvContent = rows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const filename = `postflow_export_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`;

    return {
      success: true,
      filename,
      format: 'csv',
      itemCount: items.length,
      blob,
    };
  } catch (error) {
    return {
      success: false,
      filename: '',
      format: 'csv',
      itemCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Export to PDF
 */
export function exportToPDF(items: ExportItem[], options: ExportOptions): ExportResult {
  try {
    // Generate HTML content for PDF
    let htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>PostFlow Export</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .header {
      border-bottom: 3px solid #3b82f6;
      padding-bottom: 20px;
      margin-bottom: 30px;
    }
    .header h1 {
      margin: 0;
      color: #1e40af;
      font-size: 32px;
    }
    .header .meta {
      color: #6b7280;
      font-size: 14px;
      margin-top: 10px;
    }
    .summary {
      background: #f3f4f6;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 30px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
    }
    .summary-item {
      text-align: center;
    }
    .summary-item .value {
      font-size: 28px;
      font-weight: bold;
      color: #1e40af;
    }
    .summary-item .label {
      font-size: 12px;
      color: #6b7280;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .item {
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
      break-inside: avoid;
    }
    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: start;
      margin-bottom: 15px;
      flex-wrap: wrap;
      gap: 10px;
    }
    .item-type {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .item-type.comment {
      background: #dbeafe;
      color: #1e40af;
    }
    .item-type.marker {
      background: #fef3c7;
      color: #92400e;
    }
    .item-type.note {
      background: #e0e7ff;
      color: #3730a3;
    }
    .item-type.task {
      background: #dcfce7;
      color: #14532d;
    }
    .item-type.approval {
      background: #fce7f3;
      color: #831843;
    }
    .timecode {
      font-family: 'Courier New', monospace;
      font-weight: bold;
      color: #059669;
      font-size: 14px;
    }
    .content {
      margin: 15px 0;
      line-height: 1.8;
      font-size: 15px;
    }
    .metadata {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
      font-size: 13px;
      color: #6b7280;
      border-top: 1px solid #e5e7eb;
      padding-top: 15px;
      margin-top: 15px;
    }
    .metadata-item {
      display: flex;
      align-items: center;
      gap: 5px;
    }
    .metadata-label {
      font-weight: 600;
    }
    .badge {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 12px;
      font-size: 11px;
      font-weight: 600;
    }
    .badge.resolved {
      background: #d1fae5;
      color: #065f46;
    }
    .badge.unresolved {
      background: #fee2e2;
      color: #991b1b;
    }
    .replies {
      margin-top: 15px;
      padding-left: 20px;
      border-left: 3px solid #e5e7eb;
    }
    .reply {
      background: #f9fafb;
      padding: 12px;
      border-radius: 6px;
      margin-top: 10px;
      font-size: 14px;
    }
    .reply-author {
      font-weight: 600;
      color: #4b5563;
      margin-bottom: 5px;
    }
    @media print {
      body {
        padding: 20px;
      }
      .item {
        page-break-inside: avoid;
      }
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>PostFlow Export</h1>
    <div class="meta">
      Generated on ${format(new Date(), 'MMMM dd, yyyy \'at\' h:mm a')}
    </div>
  </div>

  <div class="summary">
    <div class="summary-item">
      <div class="value">${items.length}</div>
      <div class="label">Total Items</div>
    </div>
    <div class="summary-item">
      <div class="value">${items.filter(i => i.type === 'comment').length}</div>
      <div class="label">Comments</div>
    </div>
    <div class="summary-item">
      <div class="value">${items.filter(i => i.type === 'marker').length}</div>
      <div class="label">Markers</div>
    </div>
    <div class="summary-item">
      <div class="value">${items.filter(i => i.type === 'note').length}</div>
      <div class="label">Notes</div>
    </div>
    <div class="summary-item">
      <div class="value">${items.filter(i => i.resolved).length}</div>
      <div class="label">Resolved</div>
    </div>
  </div>
`;

    // Add items
    items.forEach(item => {
      htmlContent += `
  <div class="item">
    <div class="item-header">
      <div>
        <span class="item-type ${item.type}">${item.type}</span>
        ${item.timecode || (item.timeInSeconds ? `<span class="timecode">${secondsToTimecode(item.timeInSeconds)}</span>` : '')}
      </div>
      ${item.resolved !== undefined ? `<span class="badge ${item.resolved ? 'resolved' : 'unresolved'}">${item.resolved ? '✓ Resolved' : 'Unresolved'}</span>` : ''}
    </div>

    <div class="content">${escapeHtml(item.content)}</div>

    <div class="metadata">
      <div class="metadata-item">
        <span class="metadata-label">Author:</span>
        <span>${escapeHtml(item.author)}</span>
      </div>
      ${item.authorRole ? `
      <div class="metadata-item">
        <span class="metadata-label">Role:</span>
        <span>${escapeHtml(item.authorRole)}</span>
      </div>
      ` : ''}
      ${item.workflow ? `
      <div class="metadata-item">
        <span class="metadata-label">Workflow:</span>
        <span>${escapeHtml(item.workflow)}</span>
      </div>
      ` : ''}
      ${item.status ? `
      <div class="metadata-item">
        <span class="metadata-label">Status:</span>
        <span>${escapeHtml(item.status)}</span>
      </div>
      ` : ''}
      <div class="metadata-item">
        <span class="metadata-label">Created:</span>
        <span>${format(item.createdAt, 'MMM dd, yyyy h:mm a')}</span>
      </div>
    </div>
`;

      // Add replies
      if (item.replies && item.replies.length > 0) {
        htmlContent += `
    <div class="replies">
      <div style="font-size: 12px; font-weight: 600; color: #6b7280; margin-bottom: 10px;">
        ${item.replies.length} ${item.replies.length === 1 ? 'Reply' : 'Replies'}
      </div>
`;
        item.replies.forEach(reply => {
          htmlContent += `
      <div class="reply">
        <div class="reply-author">${escapeHtml(reply.author)}</div>
        <div>${escapeHtml(reply.content)}</div>
        <div style="font-size: 12px; color: #9ca3af; margin-top: 5px;">
          ${format(reply.createdAt, 'MMM dd, yyyy h:mm a')}
        </div>
      </div>
`;
        });
        htmlContent += `
    </div>
`;
      }

      htmlContent += `
  </div>
`;
    });

    htmlContent += `
</body>
</html>
`;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const filename = `postflow_export_${format(new Date(), 'yyyyMMdd_HHmmss')}.html`;

    return {
      success: true,
      filename,
      format: 'pdf',
      itemCount: items.length,
      blob,
    };
  } catch (error) {
    return {
      success: false,
      filename: '',
      format: 'pdf',
      itemCount: 0,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Escape HTML entities
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Filter items based on export options
 */
export function filterExportItems(items: ExportItem[], options: ExportOptions): ExportItem[] {
  let filtered = [...items];

  // Filter by type
  if (!options.includeComments) {
    filtered = filtered.filter(i => i.type !== 'comment');
  }
  if (!options.includeMarkers) {
    filtered = filtered.filter(i => i.type !== 'marker');
  }
  if (!options.includeNotes) {
    filtered = filtered.filter(i => i.type !== 'note');
  }
  if (!options.includeTasks) {
    filtered = filtered.filter(i => i.type !== 'task');
  }
  if (!options.includeApprovals) {
    filtered = filtered.filter(i => i.type !== 'approval');
  }

  // Filter by resolved status
  if (!options.includeResolved) {
    filtered = filtered.filter(i => !i.resolved);
  }

  // Filter by workflow
  if (options.filterByWorkflow && options.filterByWorkflow.length > 0) {
    filtered = filtered.filter(i => 
      i.workflow && options.filterByWorkflow!.includes(i.workflow)
    );
  }

  // Filter by user
  if (options.filterByUser && options.filterByUser.length > 0) {
    filtered = filtered.filter(i => 
      options.filterByUser!.includes(i.author)
    );
  }

  // Filter by date range
  if (options.filterByDateRange) {
    const { start, end } = options.filterByDateRange;
    filtered = filtered.filter(i => {
      const itemDate = new Date(i.createdAt);
      return itemDate >= start && itemDate <= end;
    });
  }

  return filtered;
}

/**
 * Main export function
 */
export async function exportItems(
  items: ExportItem[], 
  options: ExportOptions
): Promise<ExportResult> {
  // Filter items
  const filteredItems = filterExportItems(items, options);

  if (filteredItems.length === 0) {
    return {
      success: false,
      filename: '',
      format: options.format,
      itemCount: 0,
      error: 'No items to export after filtering',
    };
  }

  // Export based on format
  switch (options.format) {
    case 'edl':
      return exportToEDL(filteredItems, options);
    case 'csv':
      return exportToCSV(filteredItems, options);
    case 'pdf':
      return exportToPDF(filteredItems, options);
    default:
      return {
        success: false,
        filename: '',
        format: options.format,
        itemCount: 0,
        error: 'Unsupported export format',
      };
  }
}

/**
 * Download exported file
 */
export function downloadExportFile(result: ExportResult): void {
  if (!result.success || !result.blob) {
    console.error('Export failed:', result.error);
    return;
  }

  const url = URL.createObjectURL(result.blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = result.filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

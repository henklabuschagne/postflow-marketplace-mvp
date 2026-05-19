/**
 * PostFlow AI Features — Client-side API
 *
 * Provides AI-powered feature endpoints that are only callable
 * when the AI provider is connected and the specific feature is enabled.
 *
 * .NET equivalent: AIFeaturesController.cs
 *   [Route("api/v1/ai/features")]
 *
 * Endpoints:
 *   POST /api/v1/ai/features/summarize-comments     → summarizeComments()
 *   POST /api/v1/ai/features/smart-search            → smartSearch()
 *   POST /api/v1/ai/features/comment-to-task          → commentToTask()
 *   POST /api/v1/ai/features/transcribe               → transcribe()
 *   POST /api/v1/ai/features/translate-subtitles      → translateSubtitles()
 *   POST /api/v1/ai/features/semantic-duplicates      → semanticDuplicates()
 *   POST /api/v1/ai/features/qc-analysis              → qcAnalysis()
 *   POST /api/v1/ai/features/version-changelog        → versionChangelog()
 *   POST /api/v1/ai/features/schedule-prediction      → schedulePrediction()
 *   POST /api/v1/ai/features/chat                     → chat()
 */

import type { ApiResult } from './types';
import { apiCall, successResponse } from './config';

// ─── Comment Summarization (#1) ─────────────────────────────────────

export interface CommentSummaryRequest {
  deliverableId: string;
  commentIds?: string[];  // if omitted, summarize all open comments for deliverable
}

export interface CommentSummaryResult {
  deliverableId: string;
  summary: string;
  keyThemes: CommentTheme[];
  sentimentBreakdown: SentimentBreakdown;
  actionItems: string[];
  commentCount: number;
  generatedAt: string;
}

export interface CommentTheme {
  theme: string;
  count: number;
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  exampleCommentIds: string[];
}

export interface SentimentBreakdown {
  positive: number;
  neutral: number;
  negative: number;
  overall: 'positive' | 'neutral' | 'negative' | 'mixed';
}

/** POST /api/v1/ai/features/summarize-comments */
export async function summarizeComments(req: CommentSummaryRequest): Promise<ApiResult<CommentSummaryResult>> {
  return apiCall('POST /api/v1/ai/features/summarize-comments', '/ai/features/summarize-comments', () => {
    // Simulated AI response — in production this calls the connected provider
    return successResponse<CommentSummaryResult>({
      deliverableId: req.deliverableId,
      summary: `Across ${req.commentIds?.length || 'all'} feedback comments, the primary concerns center around color grading consistency in the night scenes (Scenes 8-14) and audio level balancing in the dialogue tracks. Several stakeholders have flagged the transition at 01:23:15 as too abrupt. The VFX team has acknowledged 3 of 5 outstanding notes and marked them as in-progress. Client tone is generally constructive with specific, actionable requests.`,
      keyThemes: [
        { theme: 'Color Grading Consistency', count: 7, sentiment: 'negative', exampleCommentIds: ['c-1', 'c-4', 'c-9'] },
        { theme: 'Audio Level Balancing', count: 5, sentiment: 'negative', exampleCommentIds: ['c-2', 'c-7'] },
        { theme: 'VFX Quality Approval', count: 4, sentiment: 'positive', exampleCommentIds: ['c-3', 'c-6'] },
        { theme: 'Transition Timing', count: 3, sentiment: 'mixed', exampleCommentIds: ['c-5', 'c-8'] },
        { theme: 'Title Card Design', count: 2, sentiment: 'positive', exampleCommentIds: ['c-10'] },
      ],
      sentimentBreakdown: {
        positive: 35,
        neutral: 30,
        negative: 25,
        overall: 'mixed',
      },
      actionItems: [
        'Review and match color grading across night scenes (Scenes 8-14)',
        'Adjust dialogue audio levels in Scene 3 and Scene 12',
        'Smooth transition at 01:23:15 — add 6-frame dissolve',
        'Get client sign-off on VFX Shot 47B composite',
        'Finalize title card font and positioning',
      ],
      commentCount: req.commentIds?.length || 21,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── AI-Powered Search (#3) ────────��────────────────────────────────

export interface AISearchRequest {
  query: string;
  scope?: 'all' | 'comments' | 'tasks' | 'deliverables' | 'versions';
  projectId?: string;
  limit?: number;
}

export interface AISearchResult {
  query: string;
  interpretedIntent: string;
  results: AISearchHit[];
  suggestions: string[];
  totalCount: number;
  searchTimeMs: number;
}

export interface AISearchHit {
  id: string;
  type: 'comment' | 'task' | 'deliverable' | 'version' | 'approval';
  title: string;
  snippet: string;
  relevanceScore: number;
  metadata: Record<string, string>;
  highlightedTerms: string[];
}

// Pre-built semantic search mock results mapped to common queries
const MOCK_SEARCH_RESULTS: Record<string, AISearchHit[]> = {
  default: [
    { id: 'sr-1', type: 'comment', title: 'Color grading feedback on Scene 12', snippet: 'The night scenes need warmer tones — current grade feels too clinical...', relevanceScore: 0.95, metadata: { author: 'Jane Kim', deliverable: 'Night Runner EP3', timecode: '01:12:34' }, highlightedTerms: ['color', 'grading'] },
    { id: 'sr-2', type: 'task', title: 'Fix audio sync issues in Act 2', snippet: 'Dialogue track is 3 frames ahead of video starting at 00:45:12...', relevanceScore: 0.88, metadata: { assignee: 'Mike Torres', status: 'In Progress', priority: 'High' }, highlightedTerms: ['audio', 'sync'] },
    { id: 'sr-3', type: 'deliverable', title: 'VFX Composite — Shot 47B', snippet: 'Final composite with updated particle effects and sky replacement...', relevanceScore: 0.82, metadata: { status: 'In Review', version: 'v5' }, highlightedTerms: ['VFX', 'composite'] },
    { id: 'sr-4', type: 'approval', title: 'Client approval pending for Sound Mix v3', snippet: 'Awaiting sign-off from executive producer on final sound mix...', relevanceScore: 0.76, metadata: { reviewer: 'Sarah Chen', deadline: '2026-03-15' }, highlightedTerms: ['approval', 'sound'] },
    { id: 'sr-5', type: 'version', title: 'Theatrical Cut v5 — Final Grade', snippet: 'Updated color grade with HDR pass applied to all sequences...', relevanceScore: 0.71, metadata: { uploadedBy: 'Alex Park', size: '4.2 GB' }, highlightedTerms: ['grade', 'HDR'] },
  ],
};

/** POST /api/v1/ai/features/smart-search */
export async function smartSearch(req: AISearchRequest): Promise<ApiResult<AISearchResult>> {
  return apiCall('POST /api/v1/ai/features/smart-search', '/ai/features/smart-search', () => {
    const q = req.query.toLowerCase();

    // Generate contextual interpretations
    let interpretedIntent = `Searching for "${req.query}" across all project content`;
    if (q.includes('color') || q.includes('grade') || q.includes('grading'))
      interpretedIntent = `Finding color grading related feedback, tasks, and deliverables`;
    else if (q.includes('audio') || q.includes('sound') || q.includes('mix'))
      interpretedIntent = `Finding audio and sound-related items including comments, tasks, and versions`;
    else if (q.includes('approval') || q.includes('pending') || q.includes('review'))
      interpretedIntent = `Finding items pending review or approval`;
    else if (q.includes('deadline') || q.includes('overdue') || q.includes('late'))
      interpretedIntent = `Finding items that are at risk of missing deadlines`;
    else if (q.includes('vfx') || q.includes('effect'))
      interpretedIntent = `Finding VFX-related deliverables, comments, and tasks`;

    // Filter mock results by query relevance (simulate semantic search)
    const hits = MOCK_SEARCH_RESULTS.default
      .filter(hit => {
        if (!req.scope || req.scope === 'all') return true;
        if (req.scope === 'comments') return hit.type === 'comment';
        if (req.scope === 'tasks') return hit.type === 'task';
        if (req.scope === 'deliverables') return hit.type === 'deliverable';
        if (req.scope === 'versions') return hit.type === 'version';
        return true;
      })
      .slice(0, req.limit || 10);

    return successResponse<AISearchResult>({
      query: req.query,
      interpretedIntent,
      results: hits,
      suggestions: [
        `Try: "unresolved feedback from this week"`,
        `Try: "shots waiting for client approval"`,
        `Try: "who is working on audio?"`,
      ],
      totalCount: hits.length,
      searchTimeMs: 120 + Math.round(Math.random() * 200),
    });
  }, { method: 'POST', body: req });
}

// ─── Smart Comment-to-Task Conversion (#7) ──────────────────────────

export interface SmartCommentToTaskRequest {
  commentIds: string[];
  deliverableId: string;
  projectId: string;
  comments: { id: string; message: string; author: string; timecode?: string; priority?: string }[];
}

export interface SmartTaskSuggestion {
  sourceCommentId: string;
  suggestedTitle: string;
  suggestedDescription: string;
  suggestedPriority: 'low' | 'medium' | 'high' | 'critical';
  suggestedAssignee: string;
  suggestedDueDate: string;
  suggestedWorkflowType: string;
  confidence: number;
  reasoning: string;
}

export interface SmartCommentToTaskResult {
  suggestions: SmartTaskSuggestion[];
  generatedAt: string;
}

/** POST /api/v1/ai/features/comment-to-task */
export async function commentToTask(req: SmartCommentToTaskRequest): Promise<ApiResult<SmartCommentToTaskResult>> {
  return apiCall('POST /api/v1/ai/features/comment-to-task', '/ai/features/comment-to-task', () => {
    // Generate smart task suggestions from comments
    const suggestions: SmartTaskSuggestion[] = req.comments.map(comment => {
      const msg = comment.message.toLowerCase();

      // Infer workflow type
      let workflowType = 'editing';
      if (msg.includes('color') || msg.includes('grade') || msg.includes('lut')) workflowType = 'color';
      else if (msg.includes('audio') || msg.includes('sound') || msg.includes('mix') || msg.includes('dialogue')) workflowType = 'sound';
      else if (msg.includes('vfx') || msg.includes('effect') || msg.includes('composite')) workflowType = 'vfx';
      else if (msg.includes('title') || msg.includes('graphic') || msg.includes('text')) workflowType = 'graphics';

      // Infer priority
      let priority: 'low' | 'medium' | 'high' | 'critical' = (comment.priority as 'low' | 'medium' | 'high' | 'critical') || 'medium';
      if (msg.includes('urgent') || msg.includes('asap') || msg.includes('critical') || msg.includes('blocker')) priority = 'critical';
      else if (msg.includes('important') || msg.includes('must') || msg.includes('need')) priority = 'high';

      // Infer assignee based on workflow type
      const assigneeMap: Record<string, string> = {
        color: 'Alex Park', sound: 'Mike Torres', vfx: 'Lisa Wang',
        editing: 'Tom Reed', graphics: 'Nina Patel',
      };

      // Generate a clean task title from the comment
      const titlePrefix = workflowType.charAt(0).toUpperCase() + workflowType.slice(1);
      let title = comment.message.length > 60
        ? comment.message.substring(0, 57) + '...'
        : comment.message;
      // Clean up to be more task-like
      title = `[${titlePrefix}] ${title.replace(/^(please |can you |need to |we should )/i, '')}`;

      const dueDate = new Date(Date.now() + (priority === 'critical' ? 2 : priority === 'high' ? 5 : 7) * 86400000)
        .toISOString().split('T')[0];

      return {
        sourceCommentId: comment.id,
        suggestedTitle: title,
        suggestedDescription: `From feedback by ${comment.author}${comment.timecode ? ` at ${comment.timecode}` : ''}:\n\n"${comment.message}"\n\nAuto-generated task — please review and adjust details as needed.`,
        suggestedPriority: priority,
        suggestedAssignee: assigneeMap[workflowType] || 'Unassigned',
        suggestedDueDate: dueDate,
        suggestedWorkflowType: workflowType,
        confidence: 0.75 + Math.random() * 0.2,
        reasoning: `Detected ${workflowType} workflow from content keywords. Priority ${priority} based on ${comment.priority ? 'existing tag' : 'language analysis'}. Assigned to ${assigneeMap[workflowType] || 'default'} as the ${workflowType} lead.`,
      };
    });

    return successResponse<SmartCommentToTaskResult>({
      suggestions,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Transcription (#10) ────────────────────────────────────────────

export interface TranscriptionRequest {
  versionId: string;
  language?: string;
}

export interface TranscriptionSegment {
  startTime: number;
  endTime: number;
  text: string;
  speaker?: string;
  confidence: number;
}

export interface TranscriptionResult {
  versionId: string;
  language: string;
  duration: number;
  segments: TranscriptionSegment[];
  fullText: string;
  wordCount: number;
  confidence: number;
  generatedAt: string;
}

/** POST /api/v1/ai/features/transcribe */
export async function transcribe(req: TranscriptionRequest): Promise<ApiResult<TranscriptionResult>> {
  return apiCall('POST /api/v1/ai/features/transcribe', '/ai/features/transcribe', () => {
    const segments: TranscriptionSegment[] = [
      { startTime: 0.0, endTime: 3.4, text: 'Previously on Night Runner...', speaker: 'Narrator', confidence: 0.98 },
      { startTime: 4.2, endTime: 8.1, text: 'We need to move fast. The syndicate already knows we\'re here.', speaker: 'Marcus', confidence: 0.96 },
      { startTime: 8.8, endTime: 12.5, text: 'Then let\'s not give them time to think about it.', speaker: 'Kai', confidence: 0.94 },
      { startTime: 14.0, endTime: 18.3, text: 'Intel shows three entry points. North gate, service tunnel, and the rooftop.', speaker: 'Marcus', confidence: 0.97 },
      { startTime: 19.1, endTime: 22.8, text: 'Rooftop is compromised. I saw snipers on my last recon.', speaker: 'Yara', confidence: 0.93 },
      { startTime: 23.5, endTime: 27.0, text: 'Service tunnel it is. Kai, you take point.', speaker: 'Marcus', confidence: 0.95 },
      { startTime: 28.2, endTime: 31.6, text: 'Copy that. Radio silence from here.', speaker: 'Kai', confidence: 0.97 },
      { startTime: 33.0, endTime: 37.4, text: '[Ambient: rain, distant traffic, footsteps on concrete]', confidence: 0.91 },
      { startTime: 38.1, endTime: 42.8, text: 'Wait — do you hear that? Sounds like they changed the ventilation pattern.', speaker: 'Yara', confidence: 0.89 },
      { startTime: 43.5, endTime: 47.2, text: 'Stay sharp. We\'re almost at the server room.', speaker: 'Marcus', confidence: 0.96 },
    ];
    return successResponse<TranscriptionResult>({
      versionId: req.versionId,
      language: req.language || 'en-US',
      duration: 47.2,
      segments,
      fullText: segments.map(s => s.text).join(' '),
      wordCount: segments.reduce((c, s) => c + s.text.split(' ').length, 0),
      confidence: 0.95,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Subtitle Translation (#11) ─────────────────────────────────────

export interface SubtitleTranslationRequest {
  versionId: string;
  sourceLanguage: string;
  targetLanguage: string;
  segments: TranscriptionSegment[];
}

export interface TranslatedSegment {
  startTime: number;
  endTime: number;
  original: string;
  translated: string;
  confidence: number;
}

export interface SubtitleTranslationResult {
  versionId: string;
  sourceLanguage: string;
  targetLanguage: string;
  segments: TranslatedSegment[];
  generatedAt: string;
}

const TRANSLATION_MAP: Record<string, Record<string, string>> = {
  es: {
    'Previously on Night Runner...': 'Anteriormente en Night Runner...',
    'We need to move fast. The syndicate already knows we\'re here.': 'Necesitamos movernos rápido. El sindicato ya sabe que estamos aquí.',
    'Then let\'s not give them time to think about it.': 'Entonces no les demos tiempo para pensarlo.',
    'Intel shows three entry points. North gate, service tunnel, and the rooftop.': 'La información muestra tres puntos de entrada. Puerta norte, túnel de servicio y la azotea.',
    'Rooftop is compromised. I saw snipers on my last recon.': 'La azotea está comprometida. Vi francotiradores en mi último reconocimiento.',
    'Service tunnel it is. Kai, you take point.': 'Será el túnel de servicio. Kai, tú vas primero.',
    'Copy that. Radio silence from here.': 'Entendido. Silencio de radio desde aquí.',
    'Wait — do you hear that? Sounds like they changed the ventilation pattern.': 'Espera — ¿escuchas eso? Parece que cambiaron el patrón de ventilación.',
    'Stay sharp. We\'re almost at the server room.': 'Mantente alerta. Casi llegamos a la sala de servidores.',
  },
  fr: {
    'Previously on Night Runner...': 'Précédemment dans Night Runner...',
    'We need to move fast. The syndicate already knows we\'re here.': 'On doit bouger vite. Le syndicat sait déjà qu\'on est là.',
    'Then let\'s not give them time to think about it.': 'Alors ne leur laissons pas le temps d\'y réfléchir.',
    'Intel shows three entry points. North gate, service tunnel, and the rooftop.': 'Le renseignement montre trois points d\'entrée. Porte nord, tunnel de service et le toit.',
    'Rooftop is compromised. I saw snipers on my last recon.': 'Le toit est compromis. J\'ai vu des tireurs embusqués lors de ma dernière reconnaissance.',
    'Service tunnel it is. Kai, you take point.': 'Ce sera le tunnel de service. Kai, tu prends la tête.',
    'Copy that. Radio silence from here.': 'Bien reçu. Silence radio à partir d\'ici.',
    'Wait — do you hear that? Sounds like they changed the ventilation pattern.': 'Attendez — vous entendez ça ? On dirait qu\'ils ont changé le schéma de ventilation.',
    'Stay sharp. We\'re almost at the server room.': 'Restez vigilants. On est presque à la salle des serveurs.',
  },
  ja: {
    'Previously on Night Runner...': '前回のナイトランナー...',
    'We need to move fast. The syndicate already knows we\'re here.': '急がないと。シンジケートはもう我々がここにいるとを知っている。',
    'Then let\'s not give them time to think about it.': 'なら、考える時間を与えないようにしよう。',
    'Copy that. Radio silence from here.': '了解。ここからは無線封鎖だ。',
    'Stay sharp. We\'re almost at the server room.': '油断するな。もうすぐサーバールームだ。',
  },
};

/** POST /api/v1/ai/features/translate-subtitles */
export async function translateSubtitles(req: SubtitleTranslationRequest): Promise<ApiResult<SubtitleTranslationResult>> {
  return apiCall('POST /api/v1/ai/features/translate-subtitles', '/ai/features/translate-subtitles', () => {
    const langMap = TRANSLATION_MAP[req.targetLanguage] || TRANSLATION_MAP.es;
    const segments: TranslatedSegment[] = req.segments.map(s => ({
      startTime: s.startTime,
      endTime: s.endTime,
      original: s.text,
      translated: langMap[s.text] || `[${req.targetLanguage.toUpperCase()}] ${s.text}`,
      confidence: 0.85 + Math.random() * 0.12,
    }));
    return successResponse<SubtitleTranslationResult>({
      versionId: req.versionId,
      sourceLanguage: req.sourceLanguage,
      targetLanguage: req.targetLanguage,
      segments,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Semantic Duplicate Detection (#12) ─────────────────────────────

export interface SemanticDuplicatesRequest {
  deliverableId: string;
  commentTexts: { id: string; message: string; author: string }[];
}

export interface SemanticDuplicateGroup {
  canonicalCommentId: string;
  canonicalText: string;
  duplicates: { commentId: string; text: string; author: string; similarity: number; explanation: string }[];
  suggestedMerge: string;
}

export interface SemanticDuplicatesResult {
  deliverableId: string;
  groups: SemanticDuplicateGroup[];
  totalDuplicatesFound: number;
  generatedAt: string;
}

/** POST /api/v1/ai/features/semantic-duplicates */
export async function semanticDuplicates(req: SemanticDuplicatesRequest): Promise<ApiResult<SemanticDuplicatesResult>> {
  return apiCall('POST /api/v1/ai/features/semantic-duplicates', '/ai/features/semantic-duplicates', () => {
    const groups: SemanticDuplicateGroup[] = [
      {
        canonicalCommentId: 'c-1',
        canonicalText: 'The color grading in the night scenes feels too cold and clinical.',
        duplicates: [
          { commentId: 'c-4', text: 'Night scenes need warmer tones, the current grade looks sterile.', author: 'Alex Park', similarity: 0.92, explanation: 'Both reference cold/clinical color grading in night scenes' },
          { commentId: 'c-9', text: 'Scenes 8-14 color palette is inconsistent with the warm look we approved in Scene 3.', author: 'Sarah Chen', similarity: 0.78, explanation: 'References the same night scene color issue, with additional scene-specific detail' },
        ],
        suggestedMerge: 'Night scene color grading needs warmer, less clinical tones (Scenes 8-14) to match the approved look from Scene 3.',
      },
      {
        canonicalCommentId: 'c-2',
        canonicalText: 'Audio levels in the dialogue track are uneven, especially in Scene 12.',
        duplicates: [
          { commentId: 'c-7', text: 'I can barely hear the dialogue at 00:45:12 and then it spikes at 00:46:30.', author: 'Mike Torres', similarity: 0.85, explanation: 'Both describe dialogue audio level inconsistency with overlapping timecodes' },
        ],
        suggestedMerge: 'Dialogue audio levels need normalization between 00:45:00-00:47:00 in Scene 12 — currently too quiet then spikes.',
      },
      {
        canonicalCommentId: 'c-5',
        canonicalText: 'The cut at 01:23:15 is too abrupt, needs a smoother transition.',
        duplicates: [
          { commentId: 'c-8', text: 'Jarring edit at the 1:23 mark — can we add a dissolve or cross-fade?', author: 'Tom Reed', similarity: 0.88, explanation: 'Both describe the same abrupt transition at the same timecode, one suggests a dissolve' },
        ],
        suggestedMerge: 'Add a dissolve or cross-fade at 01:23:15 to smooth the currently abrupt transition.',
      },
    ];
    return successResponse<SemanticDuplicatesResult>({
      deliverableId: req.deliverableId,
      groups,
      totalDuplicatesFound: groups.reduce((s, g) => s + g.duplicates.length, 0),
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── AI QC Analysis (#13) ───────────────────────────────────────────

export interface QCAnalysisRequest {
  deliverableId: string;
  versionId: string;
}

export interface QCIssue {
  id: string;
  category: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  timecode?: string;
  description: string;
  recommendation: string;
  autoFixable: boolean;
}

export interface QCAnalysisResult {
  deliverableId: string;
  versionId: string;
  overallScore: number;
  issues: QCIssue[];
  passedChecks: number;
  totalChecks: number;
  categories: { name: string; score: number; issueCount: number }[];
  generatedAt: string;
}

/** POST /api/v1/ai/features/qc-analysis */
export async function qcAnalysis(req: QCAnalysisRequest): Promise<ApiResult<QCAnalysisResult>> {
  return apiCall('POST /api/v1/ai/features/qc-analysis', '/ai/features/qc-analysis', () => {
    const issues: QCIssue[] = [
      { id: 'qc-1', category: 'Video', severity: 'error', timecode: '00:22:14', description: 'Black frame detected (2 frames)', recommendation: 'Insert freeze frame from adjacent content or add a transition', autoFixable: false },
      { id: 'qc-2', category: 'Video', severity: 'warning', timecode: '01:05:32', description: 'Luminance exceeds broadcast safe (108 IRE peak)', recommendation: 'Apply limiter to bring luminance within 100 IRE', autoFixable: true },
      { id: 'qc-3', category: 'Audio', severity: 'warning', timecode: '00:45:12', description: 'Dialogue loudness dips to -35 LUFS (target: -24 LUFS)', recommendation: 'Apply dynamic compression or manual gain boost on dialogue stem', autoFixable: true },
      { id: 'qc-4', category: 'Audio', severity: 'error', timecode: '01:12:05', description: 'Audio clipping detected on left channel (3 instances)', recommendation: 'Reduce input gain by 3dB and re-bounce the affected section', autoFixable: false },
      { id: 'qc-5', category: 'Subtitles', severity: 'warning', timecode: '00:33:20', description: 'Subtitle reading speed exceeds 25 CPS (current: 31 CPS)', recommendation: 'Split into two subtitle blocks or shorten text', autoFixable: false },
      { id: 'qc-6', category: 'Subtitles', severity: 'info', timecode: '00:15:00', description: 'Subtitle line break creates orphan word ("the")', recommendation: 'Adjust line break position for better readability', autoFixable: true },
      { id: 'qc-7', category: 'Sync', severity: 'warning', timecode: '00:45:12', description: 'A/V lip sync drift: 3 frames ahead (dialogue)', recommendation: 'Slip dialogue track by -3 frames', autoFixable: true },
      { id: 'qc-8', category: 'Format', severity: 'info', description: 'HDR metadata present but Dolby Vision RPU not detected', recommendation: 'Add Dolby Vision RPU if targeting DV-capable platforms', autoFixable: false },
    ];
    const categories = [
      { name: 'Video Quality', score: 82, issueCount: 2 },
      { name: 'Audio Quality', score: 75, issueCount: 2 },
      { name: 'Subtitles/Captions', score: 88, issueCount: 2 },
      { name: 'A/V Sync', score: 85, issueCount: 1 },
      { name: 'Delivery Format', score: 95, issueCount: 1 },
    ];
    return successResponse<QCAnalysisResult>({
      deliverableId: req.deliverableId,
      versionId: req.versionId,
      overallScore: 84,
      issues,
      passedChecks: 38,
      totalChecks: 46,
      categories,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Auto Version Changelog (#14) ──────────────────────────────────

export interface VersionChangelogRequest {
  versionId: string;
  previousVersionId?: string;
}

export interface ChangelogEntry {
  type: 'added' | 'changed' | 'fixed' | 'removed';
  category: string;
  description: string;
  sourceCommentIds?: string[];
}

export interface VersionChangelogResult {
  versionId: string;
  previousVersionId: string | null;
  entries: ChangelogEntry[];
  summary: string;
  resolvedComments: number;
  generatedAt: string;
}

/** POST /api/v1/ai/features/version-changelog */
export async function versionChangelog(req: VersionChangelogRequest): Promise<ApiResult<VersionChangelogResult>> {
  return apiCall('POST /api/v1/ai/features/version-changelog', '/ai/features/version-changelog', () => {
    const entries: ChangelogEntry[] = [
      { type: 'fixed', category: 'Color', description: 'Corrected night scene color temperature (Scenes 8-11) — warmer palette per client feedback', sourceCommentIds: ['c-1', 'c-4'] },
      { type: 'fixed', category: 'Audio', description: 'Normalized dialogue levels in Scene 12 (was -35 LUFS, now -24 LUFS target)', sourceCommentIds: ['c-2'] },
      { type: 'changed', category: 'Edit', description: 'Replaced hard cut at 01:23:15 with 6-frame dissolve transition', sourceCommentIds: ['c-5', 'c-8'] },
      { type: 'fixed', category: 'VFX', description: 'Updated particle density in Shot 47B sky replacement composite' },
      { type: 'added', category: 'Audio', description: 'Added room tone fill in silence gap at 00:38:22 (was dead air)' },
      { type: 'changed', category: 'Color', description: 'Applied HDR pass to all sequences — Dolby Vision RPU now included' },
      { type: 'removed', category: 'Graphics', description: 'Removed placeholder title card (to be replaced with final design in v6)' },
      { type: 'fixed', category: 'Sync', description: 'Corrected 3-frame A/V lip sync drift in dialogue track starting at 00:45:12', sourceCommentIds: ['c-7'] },
    ];
    return successResponse<VersionChangelogResult>({
      versionId: req.versionId,
      previousVersionId: req.previousVersionId || null,
      entries,
      summary: `Version addresses 5 client feedback items and 3 internal QC findings. Key changes include color grading corrections for night scenes, dialogue level normalization, transition smoothing, and VFX composite updates. 8 changes total across Color, Audio, Edit, VFX, and Graphics workflows.`,
      resolvedComments: 5,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Schedule Risk Prediction (#15) ─────────────────────────────────

export interface SchedulePredictionRequest {
  projectId: string;
  tasks: { id: string; title: string; status: string; endDate: string; assignedTo: string[]; dependencies?: string[] }[];
}

export interface TaskRiskAssessment {
  taskId: string;
  taskTitle: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  predictedDelay: number; // days
  confidence: number;
  factors: string[];
  recommendation: string;
}

export interface SchedulePredictionResult {
  projectId: string;
  overallRisk: 'low' | 'medium' | 'high' | 'critical';
  predictedCompletionDate: string;
  originalDeadline: string;
  slippage: number; // days
  taskRisks: TaskRiskAssessment[];
  bottlenecks: string[];
  recommendations: string[];
  generatedAt: string;
}

/** POST /api/v1/ai/features/schedule-prediction */
export async function schedulePrediction(req: SchedulePredictionRequest): Promise<ApiResult<SchedulePredictionResult>> {
  return apiCall('POST /api/v1/ai/features/schedule-prediction', '/ai/features/schedule-prediction', () => {
    const overdueTasks = req.tasks.filter(t => new Date(t.endDate) < new Date() && t.status !== 'completed');
    const inProgressTasks = req.tasks.filter(t => t.status === 'in_progress' || t.status === 'in-progress');
    const taskRisks: TaskRiskAssessment[] = [
      ...overdueTasks.slice(0, 3).map(t => ({
        taskId: t.id,
        taskTitle: t.title,
        riskLevel: 'high' as const,
        predictedDelay: Math.ceil((Date.now() - new Date(t.endDate).getTime()) / 86400000) + 2,
        confidence: 0.88,
        factors: ['Task is already overdue', `Assigned to ${t.assignedTo[0] || 'unassigned'} who has ${Math.floor(Math.random() * 3) + 2} concurrent tasks`],
        recommendation: `Escalate or reassign. Consider splitting into smaller subtasks.`,
      })),
      ...inProgressTasks.slice(0, 2).map(t => ({
        taskId: t.id,
        taskTitle: t.title,
        riskLevel: 'medium' as const,
        predictedDelay: Math.floor(Math.random() * 3) + 1,
        confidence: 0.72,
        factors: ['Historical velocity suggests slower-than-planned progress', t.dependencies?.length ? `Depends on ${t.dependencies.length} other task(s)` : 'No blocking dependencies'],
        recommendation: `Monitor progress daily. Flag if no update in 48 hours.`,
      })),
    ];
    const slippage = taskRisks.reduce((s, t) => Math.max(s, t.predictedDelay), 0);
    return successResponse<SchedulePredictionResult>({
      projectId: req.projectId,
      overallRisk: slippage > 5 ? 'high' : slippage > 2 ? 'medium' : 'low',
      predictedCompletionDate: new Date(Date.now() + (14 + slippage) * 86400000).toISOString().split('T')[0],
      originalDeadline: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      slippage,
      taskRisks,
      bottlenecks: [
        'Color grading pipeline — single colorist with 3 concurrent deliverables',
        'Client approval cycle — avg. 4.2 days turnaround (target: 2 days)',
        'VFX team at 95% capacity — limited bandwidth for revisions',
      ],
      recommendations: [
        'Bring in a second colorist for night scene grades to parallelize work',
        'Schedule a dedicated client review session to batch pending approvals',
        'Pre-prioritize VFX shots by client visibility to optimize limited bandwidth',
        'Add 2-day buffer to milestone dates for the final delivery phase',
      ],
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── AI Chat Assistant (#16) ────────────────────────────────────────

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface ChatRequest {
  message: string;
  history: ChatMessage[];
  projectContext?: { projectId?: string; deliverableId?: string };
}

export interface ChatResult {
  response: string;
  sources: { type: string; title: string; id: string }[];
  suggestedActions: { label: string; action: string }[];
  generatedAt: string;
}

const CHAT_RESPONSES: Record<string, { response: string; sources: { type: string; title: string; id: string }[]; suggestedActions: { label: string; action: string }[] }> = {
  status: {
    response: `Here's the current project status:\n\n**Night Runner EP3 — Theatrical Cut**\n- **Overall progress:** 72% complete\n- **Overdue tasks:** 3 (color grading for Scenes 8-14, audio normalization, VFX Shot 47B)\n- **Pending approvals:** 2 (Sound Mix v3, Final Grade v5)\n- **Open comments:** 21 across all workflows\n\nThe biggest risk right now is the color grading pipeline — there are 7 comments flagging consistency issues in the night scenes, and the single colorist is at capacity.`,
    sources: [
      { type: 'schedule', title: 'Project Schedule', id: 'schedule-1' },
      { type: 'comments', title: 'Open Comments (21)', id: 'comments-summary' },
    ],
    suggestedActions: [
      { label: 'View overdue tasks', action: 'navigate:schedule?filter=overdue' },
      { label: 'Summarize open comments', action: 'ai:summarize-comments' },
    ],
  },
  default: {
    response: `I can help with questions about your project. Here are some things I can do:\n\n- **Project status** — "What's the current status?"\n- **Task lookup** — "What tasks are assigned to Alex?"\n- **Comment search** — "Show me unresolved color grading feedback"\n- **Schedule insights** — "Are we on track for the deadline?"\n- **Version info** — "What changed in the latest version?"`,
    sources: [],
    suggestedActions: [
      { label: 'Show project status', action: 'ai:project-status' },
      { label: 'View open comments', action: 'navigate:comments' },
    ],
  },
};

/** POST /api/v1/ai/features/chat */
export async function chat(req: ChatRequest): Promise<ApiResult<ChatResult>> {
  return apiCall('POST /api/v1/ai/features/chat', '/ai/features/chat', () => {
    const msg = req.message.toLowerCase();
    let matched = CHAT_RESPONSES.default;
    if (msg.includes('status') || msg.includes('progress') || msg.includes('overview'))
      matched = CHAT_RESPONSES.status;
    else if (msg.includes('deadline') || msg.includes('schedule') || msg.includes('on track'))
      matched = {
        response: `Based on current velocity, the project is **at medium risk** of a 3-day schedule slip.\n\n**Key risk factors:**\n1. Color grading pipeline bottleneck (1 colorist, 3 deliverables)\n2. Client approval cycle averaging 4.2 days (target: 2 days)\n3. VFX team at 95% capacity\n\n**Recommended actions:**\n- Bring in a second colorist for night scene grades\n- Schedule a batch client review session\n- Pre-prioritize VFX shots by client visibility`,
        sources: [{ type: 'schedule', title: 'Risk Analysis', id: 'risk-1' }],
        suggestedActions: [
          { label: 'View risk prediction', action: 'ai:schedule-prediction' },
          { label: 'View schedule', action: 'navigate:schedule' },
        ],
      };
    else if (msg.includes('version') || msg.includes('changelog') || msg.includes('change'))
      matched = {
        response: `The latest version (v5) includes 8 changes:\n\n✅ **Fixed:** Night scene color temperature (Scenes 8-11)\n✅ **Fixed:** Dialogue levels in Scene 12\n✅ **Fixed:** A/V lip sync drift at 00:45:12\n🔄 **Changed:** Hard cut → dissolve at 01:23:15\n🔄 **Changed:** HDR pass applied, Dolby Vision RPU added\n➕ **Added:** Room tone fill at 00:38:22\n🔄 **Updated:** VFX particle density in Shot 47B\n❌ **Removed:** Placeholder title card\n\n5 client feedback items were addressed.`,
        sources: [{ type: 'version', title: 'Version 5 Changelog', id: 'version-5' }],
        suggestedActions: [
          { label: 'View version history', action: 'navigate:versions' },
          { label: 'Generate changelog', action: 'ai:version-changelog' },
        ],
      };
    else if (msg.includes('comment') || msg.includes('feedback') || msg.includes('review'))
      matched = {
        response: `There are **21 open comments** across all workflows:\n\n- 🔴 **Critical:** 2 (VFX composite quality, audio clipping)\n- 🟠 **High:** 5 (color grading ×3, dialogue levels, transition)\n- 🟠 **Medium:** 8 (various notes across workflows)\n- 🔵 **Low:** 6 (minor polish items)\n\nThe AI summary identified **5 key themes:** Color Grading Consistency (7), Audio Balancing (5), VFX Quality (4), Transition Timing (3), and Title Card Design (2).`,
        sources: [{ type: 'comments', title: 'Feedback Summary', id: 'feedback-summary' }],
        suggestedActions: [
          { label: 'View triage panel', action: 'navigate:triage' },
          { label: 'AI summarize all', action: 'ai:summarize-comments' },
        ],
      };

    return successResponse<ChatResult>({
      ...matched,
      generatedAt: new Date().toISOString(),
    });
  }, { method: 'POST', body: req });
}

// ─── Client-side Usage Recording (#17) ──────────────────────────────

export interface RecordUsageRequest {
  featureId: string;
  inputTokens: number;
  outputTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  success: boolean;
}

/**
 * POST /api/v1/ai/usage/record
 * Supplementary client-side usage recording.
 * The backend already records server-side via RecordUsage(),
 * but this provides client-side timing and real-time dashboard updates.
 */
export async function recordUsage(req: RecordUsageRequest): Promise<ApiResult<{ recorded: boolean }>> {
  return apiCall('POST /api/v1/ai/usage/record', '/ai/usage/record', () => {
    // In mock mode, just acknowledge the recording
    return successResponse<{ recorded: boolean }>({ recorded: true });
  }, { method: 'POST', body: req });
}
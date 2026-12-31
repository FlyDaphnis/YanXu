export type WorkflowStep = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type SpeakerRole = '决策者' | '汇报人' | '技术负责' | '评审/客户' | '参会成员'

export interface ApiConfig {
  mode: 'mock' | 'cloud'
  asrProvider: 'aliyun_tingwu' | 'volcengine' | 'deepgram'
  aliyunAsrEndpoint: string
  aliyunAsrWsUrl: string
  aliyunAppKey: string
  aliyunAccessToken: string
  llmBaseUrl: string
  llmApiKey: string
  llmReasoningModel: string
  llmFastModel: string
  pptxBackendUrl: string
}

export interface Speaker {
  id: string
  name: string
  originalLabel: string
  role: SpeakerRole
  color: string
  avatarText: string
}

export interface WordToken {
  id: string
  text: string
  startSec: number
  endSec: number
  suspectedTypo?: {
    suggested: string
    reason: string
    resolved?: boolean
  }
}

export interface TranscriptTurn {
  id: string
  speakerId: string
  startSec: number
  endSec: number
  bookmarked?: boolean
  bookmarkNote?: string
  tokens: WordToken[]
}

export interface UncertainItem {
  id: string
  type: 'ambiguous_data' | 'decision_conflict' | 'missing_info'
  title: string
  description: string
  timestampSec: number
  secondaryTimestampSec?: number
  options?: string[]
  resolvedValue: string
  status: 'pending' | 'resolved' | 'ignored'
}

export interface SupplementalAsset {
  id: string
  name: string
  type: 'image' | 'document' | 'table'
  note: string
  dataUrl?: string
  sizeText: string
}

export interface ActionItemRow {
  id: string
  task: string
  owner: string
  ddl: string
  priority: '高' | '中' | '低'
}

export interface ExtractedTopic {
  id: string
  title: string
  summary: string
  timestampSec: number
  included: boolean
  category: '结论' | '数据' | '方案' | '风险' | '闲聊/废案'
}

export interface MeetingMinutes {
  title: string
  summary: string
  keywords: string[]
  narrativeArc: string
  sections: {
    id: string
    heading: string
    points: { text: string; timestampSec: number }[]
  }[]
  consensus: string[]
  actionItems: ActionItemRow[]
  extractedTopics: ExtractedTopic[]
}

export interface ClarificationQuestion {
  id: string
  question: string
  whyItMatters: string
  multiSelect?: boolean
  options: string[]
  selected: string[]
  customText: string
}

export interface PreferenceRound {
  id: string
  roundNumber: number
  aiReasoning: string
  questions: ClarificationQuestion[]
  attachedAssetIds: string[]
  completed: boolean
  skipped?: boolean
}

export interface ThemePreset {
  id: string
  name: string
  description: string
  bg: string
  surface: string
  primary: string
  accent: string
  text: string
  muted: string
  palette: string[]
  fontHeading: string
  fontBody: string
  isDark?: boolean
}

export interface ParsedMasterTemplate {
  id: string
  fileName: string
  brandName: string
  colors: {
    primary: string
    accent: string
    bg: string
    surface: string
    text: string
    muted: string
    palette: string[]
  }
  fonts: {
    heading: string
    body: string
  }
  detectedLayouts: {
    name: string
    role: string
    mapped: boolean
  }[]
  logoDataUrl?: string
  footerText: string
  isSample?: boolean
}

export type ImageSourceMode = 'hybrid' | 'diagram_only' | 'ai_generated'

export interface ImageStrategy {
  mode: ImageSourceMode
  styleCategory: 'photo' | 'illustration'
  stylePreset: string
  customPrompt: string
}

export type SlideLogicType =
  | 'cover'
  | 'key_points'
  | 'comparison'
  | 'process'
  | 'timeline'
  | 'metrics'
  | 'problem_solution'
  | 'action_items'
  | 'image_text'

export interface LayoutVariantOption {
  id: string
  name: string
  desc: string
}

export interface MetricCardItem {
  label: string
  value: string
  delta?: string
  trend?: 'up' | 'down' | 'flat'
  barPercent?: number
}

export interface FreeformBlock {
  id: string
  kind: 'title' | 'text' | 'card' | 'badge' | 'image'
  label: string
  content: string
  x: number // percentage 0..100
  y: number // percentage 0..100
  w: number // percentage 10..100
  h: number // percentage 8..100
  bg?: string
  color?: string
  zIndex: number
}

export interface SlideIR {
  id: string
  logicType: SlideLogicType
  layoutVariant: string
  title: string
  subtitle?: string
  outlineContent?: string
  bullets: string[]
  leftTitle?: string
  leftPoints?: string[]
  rightTitle?: string
  rightPoints?: string[]
  steps?: { label: string; detail: string; time?: string }[]
  metrics?: MetricCardItem[]
  actionRows?: ActionItemRow[]
  visualHint: string
  linkedAssetId?: string
  sourceTimestampSec?: number
  speakerNotes: string
  collapsed?: boolean
  justUpdated?: boolean
  // Dual-mode support: Smart Card (default) vs PPTist Freeform Canvas
  editorMode: 'smart' | 'freeform'
  freeformBlocks?: FreeformBlock[]
  snapshotBeforeFreeform?: string
}

export interface ProjectRecord {
  id: string
  title: string
  presetId: string
  currentStep: WorkflowStep
  updatedAt: string
  slideCount: number
  snapshot: string
}

export interface ChecklistItem {
  id: string
  stage: 'outline' | 'slide'
  severity: 'pass' | 'warn' | 'error'
  category: string
  slideId?: string
  slideIndex?: number
  message: string
  fixLabel?: string
  fixType?:
    | 'condense_bullets'
    | 'action_title'
    | 'switch_layout'
    | 'fill_tbd'
    | 'add_action_slide'
    | 'resolve_conflict'
    | 'split_slide'
  ignored?: boolean
}

export interface ChatMessage {
  id: string
  role: 'assistant' | 'user'
  content: string
  timestamp: string
  affectedSlideIds?: string[]
  canUndo?: boolean
}

export interface MeetingPreset {
  id: string
  badge: string
  name: string
  subtitle: string
  durationSec: number
  fileName: string
  hotwords: string[]
  speakers: Speaker[]
  turns: TranscriptTurn[]
  uncertainItems: UncertainItem[]
  defaultNotes: string
  minutes: MeetingMinutes
  questions: ClarificationQuestion[]
  defaultSlides: SlideIR[]
}

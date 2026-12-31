import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import {
  LOGIC_TYPE_META,
  MEETING_PRESETS,
  SAMPLE_CORPORATE_MASTER,
  THEME_PRESETS
} from '@/data/presets'
import {
  compileSlideToFreeformBlocks,
  createDefaultSlideByLogic,
  runOutlineChatCommand,
  runSingleSlideAiCommand
} from '@/services/aiAssistant'
import { buildNextPreferenceRound, createSampleDiagramDataUrl } from '@/services/preferenceEngine'
import { runOutlineChecklist, runSlideQualityChecklist } from '@/services/qualityChecker'
import type {
  ApiConfig,
  ChatMessage,
  ChecklistItem,
  ClarificationQuestion,
  ImageStrategy,
  MeetingMinutes,
  MeetingPreset,
  ParsedMasterTemplate,
  PreferenceRound,
  ProjectRecord,
  SlideIR,
  SlideLogicType,
  Speaker,
  SpeakerRole,
  SupplementalAsset,
  TranscriptTurn,
  UncertainItem,
  WorkflowStep
} from '@/types'

const STORAGE_KEY = 'voice2ppt_projects_v1'

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val))
}

function nowTimeStr(): string {
  const d = new Date()
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`
}

function buildSnapshotFromPreset(preset: MeetingPreset, step: WorkflowStep = 1) {
  return {
    activePresetId: preset.id,
    currentStep: step,
    audioFileName: preset.fileName,
    audioDurationSec: preset.durationSec,
    audioSourceType: 'import' as const,
    hotwords: [...preset.hotwords],
    speakers: deepClone(preset.speakers),
    turns: deepClone(preset.turns),
    uncertainItems: deepClone(preset.uncertainItems),
    userExtraContext: preset.defaultNotes,
    minutes: deepClone(preset.minutes),
    questions: deepClone(preset.questions),
    durationChoice: 'standard' as const,
    customSlideCount: 10,
    selectedThemeId: preset.id === 'preset-academic' ? 'academic-minimal' : 'deep-business',
    templateMode: 'builtin' as const,
    activeMasterId: null as string | null,
    deckTitle: preset.defaultSlides[0].title,
    slides: deepClone(preset.defaultSlides)
  }
}

function createInitialProjects(): ProjectRecord[] {
  return MEETING_PRESETS.map((preset, idx) => {
    const snap = buildSnapshotFromPreset(preset, 1)
    return {
      id: `proj-init-${idx + 1}`,
      title: preset.name,
      presetId: preset.id,
      currentStep: 1,
      updatedAt: nowTimeStr(),
      slideCount: preset.defaultSlides.length,
      snapshot: JSON.stringify(snap)
    }
  })
}

export const useWorkflowStore = defineStore('workflow', () => {
  // Load persisted projects or initialize defaults
  let initialProjects: ProjectRecord[] = []
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) initialProjects = parsed
    }
  } catch {
    // ignore storage errors
  }
  if (initialProjects.length === 0) {
    initialProjects = createInitialProjects()
  }

  // Project Management State
  const projects = ref<ProjectRecord[]>(initialProjects)
  const activeProjectId = ref<string>(initialProjects[0].id)
  const projectTitle = ref<string>(initialProjects[0].title)
  const lastSavedAt = ref<string>(initialProjects[0].updatedAt || nowTimeStr())

  // Navigation & Global State
  const currentStep = ref<WorkflowStep>(1)
  const maxUnlockedStep = ref<WorkflowStep>(7)
  const activePresetId = ref<string>(MEETING_PRESETS[0].id)
  const showApiModal = ref(false)
  const showMaterialsDrawer = ref(false)
  const materialPickerSlideId = ref<string | null>(null)
  const toastMessage = ref<string | null>(null)
  let toastTimer: number | null = null

  function notify(msg: string) {
    toastMessage.value = msg
    if (toastTimer) window.clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => {
      toastMessage.value = null
    }, 2200)
  }

  // Cloud API Configuration
  const apiConfig = ref<ApiConfig>({
    mode: (import.meta.env.VITE_APP_MODE as 'mock' | 'cloud') || 'mock',
    asrProvider: 'aliyun_tingwu',
    aliyunAsrEndpoint: import.meta.env.VITE_ALIYUN_ASR_ENDPOINT || 'https://tingwu.cn-beijing.aliyuncs.com',
    aliyunAsrWsUrl:
      import.meta.env.VITE_ALIYUN_ASR_WS_URL || 'wss://nls-gateway-cn-shanghai.aliyuncs.com/ws/v1',
    aliyunAppKey: import.meta.env.VITE_ALIYUN_APP_KEY || '',
    aliyunAccessToken: import.meta.env.VITE_ALIYUN_ACCESS_TOKEN || '',
    llmBaseUrl:
      import.meta.env.VITE_LLM_BASE_URL || 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    llmApiKey: import.meta.env.VITE_LLM_API_KEY || '',
    llmReasoningModel: import.meta.env.VITE_LLM_REASONING_MODEL || 'qwen-max',
    llmFastModel: import.meta.env.VITE_LLM_FAST_MODEL || 'qwen-plus',
    pptxBackendUrl: import.meta.env.VITE_PPTX_BACKEND_URL || 'http://localhost:8000/api'
  })

  // Step 1: Audio Source
  const audioFileName = ref<string>(MEETING_PRESETS[0].fileName)
  const audioDurationSec = ref<number>(MEETING_PRESETS[0].durationSec)
  const audioObjectUrl = ref<string | null>(null)
  const audioSourceType = ref<'import' | 'live'>('import')
  const hotwords = ref<string[]>([...MEETING_PRESETS[0].hotwords])

  // Step 2: Transcript & Calibration
  const speakers = ref<Speaker[]>(deepClone(MEETING_PRESETS[0].speakers))
  const turns = ref<TranscriptTurn[]>(deepClone(MEETING_PRESETS[0].turns))
  const uncertainItems = ref<UncertainItem[]>(deepClone(MEETING_PRESETS[0].uncertainItems))
  const userExtraContext = ref<string>(MEETING_PRESETS[0].defaultNotes)
  const supplementalAssets = ref<SupplementalAsset[]>([])
  const playbackTimeSec = ref<number>(5)
  const isPlayingAudio = ref<boolean>(false)

  // Step 3: Minutes & Extracted Materials
  const minutes = ref<MeetingMinutes>(deepClone(MEETING_PRESETS[0].minutes))

  // Step 4: Goal-Driven Multi-Round Preferences (Master & Theme moved to Step 6 Style panel)
  const questions = ref<ClarificationQuestion[]>(deepClone(MEETING_PRESETS[0].questions))
  const userGoal = ref<string>('')
  const preferenceRounds = ref<PreferenceRound[]>([])
  const isThinkingPreference = ref<boolean>(false)
  const preferencesReady = ref<boolean>(false)
  const durationChoice = ref<'short' | 'standard' | 'deep' | 'custom'>('standard')
  const customSlideCount = ref<number>(10)
  const selectedThemeId = ref<string>(THEME_PRESETS[0].id)
  const templateMode = ref<'builtin' | 'custom_master'>('builtin')
  const uploadedMasters = ref<ParsedMasterTemplate[]>([deepClone(SAMPLE_CORPORATE_MASTER)])
  const activeMasterId = ref<string | null>(null)
  const imageStrategy = ref<ImageStrategy>({
    mode: 'hybrid',
    styleCategory: 'illustration',
    stylePreset: 'vector',
    customPrompt: '现代简洁扁平商务风格，高对比度信息图，干净留白'
  })

  // Step 5 & 6: Outline, Slides, Chat, Undo/Redo, Overflow Tracking
  const deckTitle = ref<string>(MEETING_PRESETS[0].defaultSlides[0].title)
  const slides = ref<SlideIR[]>(deepClone(MEETING_PRESETS[0].defaultSlides))
  const selectedSlideId = ref<string>(MEETING_PRESETS[0].defaultSlides[0].id)
  const strictFaithful = ref<boolean>(true)
  const outputLanguage = ref<string>('中文（简体）')
  const isGeneratingSlides = ref<boolean>(false)
  const revealedSlideCount = ref<number>(MEETING_PRESETS[0].defaultSlides.length)
  const overflowSlideIds = ref<Set<string>>(new Set())

  const historyStack = ref<string[]>([])
  const redoStack = ref<string[]>([])

  const outlineChat = ref<ChatMessage[]>([
    {
      id: 'msg-init-1',
      role: 'assistant',
      content:
        '已生成结构化大纲。你可以直接在左侧改写标题、整块大纲内容和视觉呈现方式，也可以在这里告诉我需要合并、增删或精简的页面。',
      timestamp: nowTimeStr()
    }
  ])

  const slideChat = ref<ChatMessage[]>([
    {
      id: 'smsg-init-1',
      role: 'assistant',
      content:
        '选中任意幻灯片即可让我精简字数、切换同逻辑版式或转为对比/指标卡结构。',
      timestamp: nowTimeStr()
    }
  ])

  // Ensure every slide has outlineContent populated
  function hydrateOutlineContents(list: SlideIR[]) {
    list.forEach((s) => {
      if (s.outlineContent === undefined) {
        s.outlineContent = s.bullets.join('\n')
      }
    })
  }
  hydrateOutlineContents(slides.value)

  function captureCurrentSnapshot() {
    return JSON.stringify({
      activePresetId: activePresetId.value,
      currentStep: currentStep.value,
      audioFileName: audioFileName.value,
      audioDurationSec: audioDurationSec.value,
      audioSourceType: audioSourceType.value,
      hotwords: hotwords.value,
      speakers: speakers.value,
      turns: turns.value,
      uncertainItems: uncertainItems.value,
      userExtraContext: userExtraContext.value,
      minutes: minutes.value,
      questions: questions.value,
      userGoal: userGoal.value,
      preferenceRounds: preferenceRounds.value,
      preferencesReady: preferencesReady.value,
      supplementalAssets: supplementalAssets.value,
      durationChoice: durationChoice.value,
      customSlideCount: customSlideCount.value,
      selectedThemeId: selectedThemeId.value,
      templateMode: templateMode.value,
      activeMasterId: activeMasterId.value,
      deckTitle: deckTitle.value,
      slides: slides.value
    })
  }

  function applySnapshot(snapshotStr: string) {
    try {
      const snap = JSON.parse(snapshotStr)
      activePresetId.value = snap.activePresetId || MEETING_PRESETS[0].id
      currentStep.value = snap.currentStep || 1
      audioFileName.value = snap.audioFileName || ''
      audioDurationSec.value = snap.audioDurationSec || 180
      audioObjectUrl.value = null
      audioSourceType.value = snap.audioSourceType || 'import'
      hotwords.value = snap.hotwords || []
      speakers.value = snap.speakers || []
      turns.value = snap.turns || []
      uncertainItems.value = snap.uncertainItems || []
      userExtraContext.value = snap.userExtraContext || ''
      minutes.value = snap.minutes || deepClone(MEETING_PRESETS[0].minutes)
      questions.value = snap.questions || []
      userGoal.value = snap.userGoal || ''
      preferenceRounds.value = snap.preferenceRounds || []
      preferencesReady.value = !!snap.preferencesReady
      supplementalAssets.value = snap.supplementalAssets || []
      durationChoice.value = snap.durationChoice || 'standard'
      customSlideCount.value = snap.customSlideCount || 10
      selectedThemeId.value = snap.selectedThemeId || THEME_PRESETS[0].id
      templateMode.value = snap.templateMode || 'builtin'
      activeMasterId.value = snap.activeMasterId || null
      deckTitle.value = snap.deckTitle || projectTitle.value
      slides.value = snap.slides || []
      hydrateOutlineContents(slides.value)
      selectedSlideId.value = slides.value[0]?.id || ''
      revealedSlideCount.value = slides.value.length
      historyStack.value = []
      redoStack.value = []
      playbackTimeSec.value = turns.value[0]?.startSec || 0
      isPlayingAudio.value = false
    } catch {
      // ignore invalid snapshot
    }
  }

  // Restore active project on boot
  if (initialProjects[0]?.snapshot) {
    applySnapshot(initialProjects[0].snapshot)
    projectTitle.value = initialProjects[0].title
  }

  function persistProjectsToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects.value))
    } catch {
      // ignore quota issues
    }
  }

  function saveCurrentProject(silent = false) {
    const idx = projects.value.findIndex((p) => p.id === activeProjectId.value)
    const savedTime = nowTimeStr()
    const record: ProjectRecord = {
      id: activeProjectId.value,
      title: projectTitle.value.trim() || '未命名会议项目',
      presetId: activePresetId.value,
      currentStep: currentStep.value,
      updatedAt: savedTime,
      slideCount: slides.value.length,
      snapshot: captureCurrentSnapshot()
    }
    if (idx !== -1) {
      projects.value.splice(idx, 1, record)
    } else {
      projects.value.unshift(record)
    }
    lastSavedAt.value = savedTime
    persistProjectsToStorage()
    if (!silent) notify(`已保存项目「${record.title}」`)
  }

  function renameProject(newTitle: string) {
    const trimmed = newTitle.trim()
    if (!trimmed) return
    projectTitle.value = trimmed
    deckTitle.value = trimmed
    if (slides.value[0]?.logicType === 'cover') {
      slides.value[0].title = trimmed
    }
    saveCurrentProject(true)
    notify(`已重命名项目为「${trimmed}」`)
  }

  function switchProject(projectId: string) {
    if (projectId === activeProjectId.value) return
    saveCurrentProject(true)
    const target = projects.value.find((p) => p.id === projectId)
    if (!target) return
    activeProjectId.value = target.id
    projectTitle.value = target.title
    lastSavedAt.value = target.updatedAt
    applySnapshot(target.snapshot)
    outlineChat.value = [
      {
        id: `msg-sw-${Date.now()}`,
        role: 'assistant',
        content: `已切换到项目《${target.title}》（${slides.value.length} 页）。可以直接改写左侧大纲内容与呈现方式，或在右侧对话调整。`,
        timestamp: nowTimeStr()
      }
    ]
    notify(`已切换至「${target.title}」`)
  }

  function createNewProject(title?: string) {
    saveCurrentProject(true)
    const num = projects.value.length + 1
    const newTitle = title?.trim() || `新会议演示项目 ${num}`
    const basePreset = MEETING_PRESETS[0]
    const snap = buildSnapshotFromPreset(basePreset, 1)
    snap.deckTitle = newTitle
    if (snap.slides[0]) snap.slides[0].title = newTitle

    const newProj: ProjectRecord = {
      id: `proj-${Date.now()}`,
      title: newTitle,
      presetId: basePreset.id,
      currentStep: 1,
      updatedAt: nowTimeStr(),
      slideCount: snap.slides.length,
      snapshot: JSON.stringify(snap)
    }

    projects.value.unshift(newProj)
    activeProjectId.value = newProj.id
    projectTitle.value = newTitle
    lastSavedAt.value = newProj.updatedAt
    applySnapshot(newProj.snapshot)
    currentStep.value = 1
    persistProjectsToStorage()
    notify(`已新建项目「${newTitle}」`)
  }

  function deleteProject(projectId: string) {
    if (projects.value.length <= 1) {
      notify('至少保留一个项目')
      return
    }
    const target = projects.value.find((p) => p.id === projectId)
    projects.value = projects.value.filter((p) => p.id !== projectId)
    if (activeProjectId.value === projectId && projects.value[0]) {
      const next = projects.value[0]
      activeProjectId.value = next.id
      projectTitle.value = next.title
      lastSavedAt.value = next.updatedAt
      applySnapshot(next.snapshot)
    }
    persistProjectsToStorage()
    if (target) notify(`已删除项目「${target.title}」`)
  }

  // Auto-save quietly when switching steps or changing slide count
  watch([currentStep, () => slides.value.length], () => {
    saveCurrentProject(true)
  })

  // Sync block outlineContent edits back into bullets for Step 6 & PPTX export
  function updateSlideOutlineContent(slideId: string, content: string) {
    const s = slides.value.find((sl) => sl.id === slideId)
    if (!s) return
    s.outlineContent = content
    const parsed = content
      .split(/[\n；;。]+/)
      .map((line) => line.replace(/^[\s•\-·\d.、]+/, '').trim())
      .filter(Boolean)
    if (parsed.length > 0) {
      s.bullets = parsed.slice(0, 5)
    }
  }

  // Computed helpers
  const activeTheme = computed(
    () => THEME_PRESETS.find((t) => t.id === selectedThemeId.value) || THEME_PRESETS[0]
  )

  const activeMaster = computed<ParsedMasterTemplate | null>(() => {
    if (templateMode.value !== 'custom_master' || !activeMasterId.value) return null
    return uploadedMasters.value.find((m) => m.id === activeMasterId.value) || null
  })

  const effectiveColors = computed(() => {
    if (activeMaster.value) {
      return {
        ...activeMaster.value.colors,
        fontHeading: activeMaster.value.fonts.heading,
        fontBody: activeMaster.value.fonts.body,
        isDark: false
      }
    }
    const t = activeTheme.value
    return {
      bg: t.bg,
      surface: t.surface,
      primary: t.primary,
      accent: t.accent,
      text: t.text,
      muted: t.muted,
      palette: t.palette,
      fontHeading: t.fontHeading,
      fontBody: t.fontBody,
      isDark: !!t.isDark
    }
  })

  const selectedSlide = computed(
    () => slides.value.find((s) => s.id === selectedSlideId.value) || slides.value[0]
  )

  const suspectedTypoCount = computed(() => {
    let count = 0
    turns.value.forEach((turn) => {
      turn.tokens.forEach((tk) => {
        if (tk.suspectedTypo && !tk.suspectedTypo.resolved) count++
      })
    })
    return count
  })

  const pendingUncertainCount = computed(
    () => uncertainItems.value.filter((u) => u.status === 'pending').length
  )

  const outlineChecklist = computed<ChecklistItem[]>(() =>
    runOutlineChecklist(slides.value, uncertainItems.value, strictFaithful.value)
  )

  const slideChecklist = computed<ChecklistItem[]>(() =>
    runSlideQualityChecklist(slides.value, overflowSlideIds.value)
  )

  // Snapshot / Undo / Redo
  function pushHistory() {
    historyStack.value.push(JSON.stringify(slides.value))
    if (historyStack.value.length > 30) historyStack.value.shift()
    redoStack.value = []
  }

  function undo() {
    const prev = historyStack.value.pop()
    if (!prev) return
    redoStack.value.push(JSON.stringify(slides.value))
    slides.value = JSON.parse(prev)
    hydrateOutlineContents(slides.value)
    if (!slides.value.some((s) => s.id === selectedSlideId.value) && slides.value[0]) {
      selectedSlideId.value = slides.value[0].id
    }
    notify('已撤销上一步修改')
  }

  function redo() {
    const next = redoStack.value.pop()
    if (!next) return
    historyStack.value.push(JSON.stringify(slides.value))
    slides.value = JSON.parse(next)
    hydrateOutlineContents(slides.value)
    notify('已恢复修改')
  }

  // Load Demo Preset into current project (or matching existing project)
  function loadPreset(presetId: string, jumpToStep?: WorkflowStep) {
    const preset = MEETING_PRESETS.find((p) => p.id === presetId) || MEETING_PRESETS[0]
    activePresetId.value = preset.id
    projectTitle.value = preset.name
    audioFileName.value = preset.fileName
    audioDurationSec.value = preset.durationSec
    audioObjectUrl.value = null
    audioSourceType.value = 'import'
    hotwords.value = [...preset.hotwords]
    speakers.value = deepClone(preset.speakers)
    turns.value = deepClone(preset.turns)
    uncertainItems.value = deepClone(preset.uncertainItems)
    userExtraContext.value = preset.defaultNotes
    minutes.value = deepClone(preset.minutes)
    questions.value = deepClone(preset.questions)
    userGoal.value = ''
    preferenceRounds.value = []
    preferencesReady.value = false
    slides.value = deepClone(preset.defaultSlides)
    hydrateOutlineContents(slides.value)
    deckTitle.value = preset.defaultSlides[0].title
    selectedSlideId.value = preset.defaultSlides[0].id
    revealedSlideCount.value = preset.defaultSlides.length
    selectedThemeId.value = preset.id === 'preset-academic' ? 'academic-minimal' : 'deep-business'
    playbackTimeSec.value = preset.turns[0]?.startSec || 0
    isPlayingAudio.value = false
    historyStack.value = []
    redoStack.value = []
    outlineChat.value = [
      {
        id: `msg-init-${Date.now()}`,
        role: 'assistant',
        content: `已载入《${preset.name}》（共 ${preset.defaultSlides.length} 页）。你可以直接修改左侧标题、大纲内容与视觉呈现方式，或在这里下达调整指令。`,
        timestamp: nowTimeStr()
      }
    ]
    if (jumpToStep) currentStep.value = jumpToStep
    saveCurrentProject(true)
    notify(`已加载：${preset.name}`)
  }

  // Step 1: Import custom audio file or recorded blob
  function setCustomAudio(
    fileName: string,
    url: string | null,
    durationSec: number,
    source: 'import' | 'live',
    customLiveTurns?: TranscriptTurn[]
  ) {
    audioFileName.value = fileName
    audioObjectUrl.value = url
    audioDurationSec.value = Math.max(durationSec, 30)
    audioSourceType.value = source
    if (customLiveTurns && customLiveTurns.length > 0) {
      turns.value = customLiveTurns
    }
    const cleanTitle = fileName.replace(/\.[^.]+$/, '')
    if (projectTitle.value.startsWith('新会议演示项目')) {
      projectTitle.value = cleanTitle
      deckTitle.value = cleanTitle
    }
    currentStep.value = 2
    saveCurrentProject(true)
    notify(source === 'live' ? '实时录音已完成转写' : `已转写「${fileName}」`)
  }

  // Step 2: Typo fix
  function fixTypo(turnId: string, tokenId: string, replacement: string, batchAll: boolean) {
    let fixedCount = 0
    const targetTurn = turns.value.find((t) => t.id === turnId)
    const targetToken = targetTurn?.tokens.find((tk) => tk.id === tokenId)
    if (!targetToken) return
    const originalText = targetToken.text

    if (batchAll) {
      turns.value.forEach((turn) => {
        turn.tokens.forEach((tk) => {
          if (tk.text === originalText) {
            tk.text = replacement
            if (tk.suspectedTypo) tk.suspectedTypo.resolved = true
            fixedCount++
          }
        })
      })
    } else {
      targetToken.text = replacement
      if (targetToken.suspectedTypo) targetToken.suspectedTypo.resolved = true
      fixedCount = 1
    }

    if (replacement && !hotwords.value.includes(replacement)) {
      hotwords.value.push(replacement)
    }
    notify(`已替换 ${fixedCount} 处「${originalText} → ${replacement}」`)
  }

  function updateSpeaker(speakerId: string, name: string, role: SpeakerRole) {
    const sp = speakers.value.find((s) => s.id === speakerId)
    if (!sp) return
    sp.name = name
    sp.role = role
    sp.avatarText = name.replace(/^发言人\s*\d*\s*[（(]?/, '').slice(0, 1) || sp.avatarText
    notify(`已更新发言人：${name}`)
  }

  function resolveUncertain(itemId: string, value: string, status: 'resolved' | 'ignored') {
    const item = uncertainItems.value.find((u) => u.id === itemId)
    if (!item) return
    item.resolvedValue = value
    item.status = status

    if (status === 'resolved' && value) {
      if (item.id === 'unc-1') {
        const cleanVal = value.match(/\d+%/)?.[0] || value
        const mSlide = slides.value.find((s) => s.logicType === 'metrics')
        if (mSlide?.metrics?.[1]) mSlide.metrics[1].value = `-${cleanVal}`
      }
      if (item.id === 'unc-3') {
        const aSlide = slides.value.find((s) => s.logicType === 'action_items')
        if (aSlide?.actionRows) {
          const tbdRow = aSlide.actionRows.find((r) => r.ddl.includes('TBD'))
          if (tbdRow) tbdRow.ddl = value
        }
        const mAct = minutes.value.actionItems.find((a) => a.ddl.includes('TBD'))
        if (mAct) mAct.ddl = value
      }
      notify(`已确认：${value}`)
    }
  }

  function addSupplementalAsset(asset: SupplementalAsset) {
    supplementalAssets.value.push(asset)
    saveCurrentProject(true)
    notify(`已添加参考材料：${asset.name}`)
  }

  function removeSupplementalAsset(assetId: string) {
    supplementalAssets.value = supplementalAssets.value.filter((a) => a.id !== assetId)
    slides.value.forEach((s) => {
      if (s.linkedAssetId === assetId) s.linkedAssetId = undefined
    })
    saveCurrentProject(true)
  }

  function openMaterialsDrawer(targetSlideId: string | null = null) {
    materialPickerSlideId.value = targetSlideId
    showMaterialsDrawer.value = true
  }

  function closeMaterialsDrawer() {
    showMaterialsDrawer.value = false
    materialPickerSlideId.value = null
  }

  function bindAssetToSlide(slideId: string, assetId: string, switchToImageLayout = false) {
    const s = slides.value.find((sl) => sl.id === slideId)
    if (!s) return
    pushHistory()
    s.linkedAssetId = assetId
    if (switchToImageLayout && s.logicType !== 'image_text') {
      s.logicType = 'image_text'
      s.layoutVariant = 'img_left'
      s.visualHint = '左右 1:1 黄金图文分割，左侧高清完整展示参考图片，右侧竖排精简解读块，保持充裕留白。'
    }
    const asset = supplementalAssets.value.find((a) => a.id === assetId)
    saveCurrentProject(true)
    notify(`已将「${asset?.name || '参考材料'}」关联至该页`)
  }

  function loadSampleDiagramAsset(): SupplementalAsset {
    const existing = supplementalAssets.value.find((a) => a.id === 'sample-arch-diagram')
    if (existing) return existing
    const sample: SupplementalAsset = {
      id: 'sample-arch-diagram',
      name: '智能客服路由与护栏架构图.svg',
      type: 'image',
      note: '系统架构与指标对比示意图',
      dataUrl: createSampleDiagramDataUrl(),
      sizeText: '18 KB'
    }
    supplementalAssets.value.unshift(sample)
    saveCurrentProject(true)
    notify('已载入示例架构图至参考材料库')
    return sample
  }

  // Step 4: Goal-Driven Multi-Round Dynamic Clarification
  async function submitUserGoal(goalText: string) {
    const clean = goalText.trim()
    if (!clean) return
    userGoal.value = clean
    preferenceRounds.value = []
    preferencesReady.value = false
    isThinkingPreference.value = true

    await new Promise((r) => setTimeout(r, 380))
    const r1 = buildNextPreferenceRound(1, clean, minutes.value, uncertainItems.value, [])
    if (r1) {
      preferenceRounds.value = [r1]
    } else {
      preferencesReady.value = true
    }
    isThinkingPreference.value = false
    saveCurrentProject(true)
  }

  async function submitPreferenceRound(roundId: string, skipped = false) {
    const idx = preferenceRounds.value.findIndex((r) => r.id === roundId)
    if (idx === -1) return
    const current = preferenceRounds.value[idx]
    current.completed = true
    current.skipped = skipped

    // Sync duration / gap answers if answered in this round
    if (!skipped) {
      current.questions.forEach((q) => {
        const answer = q.customText.trim() || q.selected[0] || ''
        if (q.id === 'pr2-duration') {
          if (answer.includes('3–5')) durationChoice.value = 'short'
          else if (answer.includes('15–25')) durationChoice.value = 'deep'
          else durationChoice.value = 'standard'
        }
        if (q.id === 'pr3-gap' && answer) {
          const pending = uncertainItems.value.find((u) => u.status === 'pending')
          if (pending) resolveUncertain(pending.id, answer, 'resolved')
        }
      })
    }

    // Truncate any subsequent rounds if user re-submitted an earlier round
    preferenceRounds.value = preferenceRounds.value.slice(0, idx + 1)

    isThinkingPreference.value = true
    await new Promise((r) => setTimeout(r, 360))
    const nextRound = buildNextPreferenceRound(
      current.roundNumber + 1,
      userGoal.value,
      minutes.value,
      uncertainItems.value,
      preferenceRounds.value
    )
    if (nextRound) {
      preferenceRounds.value.push(nextRound)
      preferencesReady.value = false
    } else {
      preferencesReady.value = true
    }
    isThinkingPreference.value = false
    saveCurrentProject(true)
  }

  function resetPreferences() {
    preferenceRounds.value = []
    preferencesReady.value = false
  }

  // Step 4 -> Step 5
  function proceedToOutlineFromClarify() {
    if (durationChoice.value === 'short' && slides.value.length > 6) {
      pushHistory()
      slides.value = [slides.value[0], ...slides.value.slice(1, 5), slides.value[slides.value.length - 1]]
    }
    hydrateOutlineContents(slides.value)
    currentStep.value = 5
    notify('已生成结构化大纲')
  }

  // Step 5: Outline mutations & Chat
  function addOutlineSlide(logicType: SlideLogicType = 'key_points', insertAfterIndex?: number) {
    pushHistory()
    const idx = insertAfterIndex !== undefined ? insertAfterIndex + 1 : slides.value.length
    const newSlide = createDefaultSlideByLogic(logicType, idx + 1)
    newSlide.justUpdated = true
    slides.value.splice(idx, 0, newSlide)
    selectedSlideId.value = newSlide.id
    window.setTimeout(() => {
      newSlide.justUpdated = false
    }, 1600)
  }

  function deleteSlide(slideId: string) {
    if (slides.value.length <= 2) {
      notify('至少保留 2 页幻灯片')
      return
    }
    pushHistory()
    const idx = slides.value.findIndex((s) => s.id === slideId)
    slides.value = slides.value.filter((s) => s.id !== slideId)
    if (selectedSlideId.value === slideId) {
      selectedSlideId.value = slides.value[Math.max(0, idx - 1)].id
    }
  }

  function reorderSlides(fromIdx: number, toIdx: number) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return
    pushHistory()
    const [moved] = slides.value.splice(fromIdx, 1)
    slides.value.splice(toIdx, 0, moved)
  }

  function changeSlideLogicType(slideId: string, newLogic: SlideLogicType) {
    const s = slides.value.find((sl) => sl.id === slideId)
    if (!s) return
    pushHistory()
    s.logicType = newLogic
    s.layoutVariant = LOGIC_TYPE_META[newLogic].variants[0].id
    const sample = createDefaultSlideByLogic(newLogic, 1)
    s.visualHint = sample.visualHint
    if ((newLogic === 'comparison' || newLogic === 'problem_solution') && !s.leftPoints?.length) {
      s.leftTitle = sample.leftTitle
      s.leftPoints = s.bullets.slice(0, 2).length ? s.bullets.slice(0, 2) : sample.leftPoints
      s.rightTitle = sample.rightTitle
      s.rightPoints = s.bullets.slice(2).length ? s.bullets.slice(2) : sample.rightPoints
    }
    if ((newLogic === 'process' || newLogic === 'timeline') && !s.steps?.length) {
      s.steps = s.bullets.slice(0, 3).map((b, i) => ({
        time: newLogic === 'timeline' ? `阶段 0${i + 1}` : undefined,
        label: b.slice(0, 10) || `步骤 ${i + 1}`,
        detail: b
      }))
    }
    if (newLogic === 'metrics' && !s.metrics?.length) {
      s.metrics = sample.metrics
    }
    if (newLogic === 'action_items' && !s.actionRows?.length) {
      s.actionRows = sample.actionRows
    }
  }

  async function sendOutlineChat(prompt: string) {
    if (!prompt.trim()) return
    outlineChat.value.push({
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt.trim(),
      timestamp: nowTimeStr()
    })

    pushHistory()
    const res = await runOutlineChatCommand(prompt, slides.value, strictFaithful.value, apiConfig.value)
    slides.value = res.updatedSlides.map((s) => ({
      ...s,
      justUpdated: res.affectedSlideIds.includes(s.id)
    }))
    hydrateOutlineContents(slides.value)

    outlineChat.value.push({
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: res.reply,
      timestamp: nowTimeStr(),
      affectedSlideIds: res.affectedSlideIds,
      canUndo: true
    })

    window.setTimeout(() => {
      slides.value.forEach((s) => {
        s.justUpdated = false
      })
    }, 1700)
  }

  function applyChecklistFix(item: ChecklistItem) {
    if (!item.fixType) return
    pushHistory()

    if (item.fixType === 'resolve_conflict') {
      uncertainItems.value.forEach((u) => {
        if (u.status === 'pending') {
          u.resolvedValue = u.options?.[0] || '[TBD 待确认]'
          u.status = 'resolved'
        }
      })
      notify('已自动标记剩余存疑项')
      return
    }

    if (item.fixType === 'add_action_slide') {
      addOutlineSlide('action_items', slides.value.length - 1)
      notify('已补齐行动项页')
      return
    }

    const slide = slides.value.find((s) => s.id === item.slideId)
    if (!slide) return

    if (item.fixType === 'fill_tbd') {
      slide.bullets = slide.bullets.map((b) => b.replace(/\[?TBD[^\]]*\]?|待确认/g, '2027-03-25'))
      if (slide.outlineContent) {
        slide.outlineContent = slide.outlineContent.replace(/\[?TBD[^\]]*\]?|待确认/g, '2027-03-25')
      }
      slide.actionRows?.forEach((r) => {
        if (r.ddl.includes('TBD') || r.ddl.includes('待确认')) r.ddl = '2027-03-25'
      })
      notify(`已补全 P${(item.slideIndex || 0) + 1} 排期`)
    } else if (item.fixType === 'condense_bullets') {
      slide.bullets = slide.bullets.slice(0, 3).map((b) => (b.length > 28 ? `${b.slice(0, 26)}…` : b))
      slide.outlineContent = slide.bullets.join('；')
      if (slide.leftPoints) slide.leftPoints = slide.leftPoints.slice(0, 3).map((b) => (b.length > 24 ? `${b.slice(0, 22)}…` : b))
      if (slide.rightPoints) slide.rightPoints = slide.rightPoints.slice(0, 3).map((b) => (b.length > 24 ? `${b.slice(0, 22)}…` : b))
      overflowSlideIds.value.delete(slide.id)
      notify(`已精简 P${(item.slideIndex || 0) + 1} 文案`)
    } else if (item.fixType === 'action_title') {
      slide.title =
        slide.title.length > 24
          ? `${slide.title.slice(0, 22)}`
          : `核心结论：${slide.title}达成预期目标`
      notify(`已优化 P${(item.slideIndex || 0) + 1} 标题`)
    } else if (item.fixType === 'switch_layout') {
      const variants = LOGIC_TYPE_META[slide.logicType].variants
      const idx = variants.findIndex((v) => v.id === slide.layoutVariant)
      slide.layoutVariant = variants[(idx + 1) % variants.length].id
      notify(`已切换 P${(item.slideIndex || 0) + 1} 版式`)
    }
  }

  // Step 5 -> Step 6
  function startGenerateSlides() {
    currentStep.value = 6
    selectedSlideId.value = slides.value[0]?.id || ''
    isGeneratingSlides.value = true
    revealedSlideCount.value = 1

    const timer = window.setInterval(() => {
      if (revealedSlideCount.value < slides.value.length) {
        revealedSlideCount.value++
      } else {
        window.clearInterval(timer)
        isGeneratingSlides.value = false
        notify(`已生成 ${slides.value.length} 页幻灯片`)
      }
    }, 240)
  }

  // Step 6: Dual-mode toggle
  function toggleSlideEditorMode(slideId: string, targetMode: 'smart' | 'freeform') {
    const idx = slides.value.findIndex((s) => s.id === slideId)
    if (idx === -1) return
    const slide = slides.value[idx]
    if (slide.editorMode === targetMode) return
    pushHistory()

    if (targetMode === 'freeform') {
      const updated: SlideIR = {
        ...slide,
        snapshotBeforeFreeform: JSON.stringify({
          title: slide.title,
          subtitle: slide.subtitle,
          bullets: slide.bullets,
          layoutVariant: slide.layoutVariant
        }),
        freeformBlocks: compileSlideToFreeformBlocks(slide),
        editorMode: 'freeform'
      }
      slides.value.splice(idx, 1, updated)
      notify('已切换至自由画布')
    } else {
      const updated: SlideIR = {
        ...slide,
        editorMode: 'smart'
      }
      slides.value.splice(idx, 1, updated)
      notify('已恢复智能卡片版式')
    }
  }

  async function sendSlideChat(prompt: string) {
    if (!prompt.trim() || !selectedSlide.value) return
    slideChat.value.push({
      id: `su-${Date.now()}`,
      role: 'user',
      content: prompt.trim(),
      timestamp: nowTimeStr()
    })

    pushHistory()
    const targetId = selectedSlide.value.id
    const res = await runSingleSlideAiCommand(prompt, selectedSlide.value)
    const idx = slides.value.findIndex((s) => s.id === targetId)
    if (idx !== -1) {
      slides.value[idx] = res.updatedSlide
      slides.value[idx].outlineContent = res.updatedSlide.bullets.join('；')
      if (slides.value[idx].editorMode === 'freeform') {
        slides.value[idx].freeformBlocks = compileSlideToFreeformBlocks(slides.value[idx])
      }
    }

    slideChat.value.push({
      id: `sa-${Date.now()}`,
      role: 'assistant',
      content: res.reply,
      timestamp: nowTimeStr(),
      canUndo: true
    })
  }

  function addBlockToSelectedSlide(blockKind: 'bullet' | 'metric' | 'step' | 'action') {
    const s = selectedSlide.value
    if (!s) return
    pushHistory()
    if (blockKind === 'bullet') {
      s.bullets.push('新增结构化论点')
      s.outlineContent = s.bullets.join('；')
    } else if (blockKind === 'metric') {
      s.logicType = 'metrics'
      s.layoutVariant = 'metrics_kpi_chart'
      if (!s.metrics) s.metrics = []
      s.metrics.push({
        label: '新增指标',
        value: '92%',
        delta: '+12%',
        trend: 'up',
        barPercent: 92
      })
    } else if (blockKind === 'step') {
      if (s.logicType !== 'process' && s.logicType !== 'timeline') {
        s.logicType = 'process'
        s.layoutVariant = 'process_flow'
      }
      if (!s.steps) s.steps = []
      s.steps.push({
        time: s.logicType === 'timeline' ? `阶段 ${s.steps.length + 1}` : undefined,
        label: `步骤 0${s.steps.length + 1}`,
        detail: '补充该环节核心交付物'
      })
    } else if (blockKind === 'action') {
      s.logicType = 'action_items'
      s.layoutVariant = 'action_table'
      if (!s.actionRows) s.actionRows = []
      s.actionRows.push({
        id: `ar-${Date.now()}`,
        task: '新增待办任务',
        owner: '待指派',
        ddl: '2027-03-31',
        priority: '中'
      })
    }
    notify('已添加新版块')
  }

  function setSlideOverflow(slideId: string, isOverflow: boolean) {
    const next = new Set(overflowSlideIds.value)
    if (isOverflow) next.add(slideId)
    else next.delete(slideId)
    overflowSlideIds.value = next
  }

  function addParsedMaster(master: ParsedMasterTemplate) {
    uploadedMasters.value.unshift(master)
    templateMode.value = 'custom_master'
    activeMasterId.value = master.id
    notify(`已解析母版：${master.fileName}`)
  }

  return {
    projects,
    activeProjectId,
    projectTitle,
    lastSavedAt,
    saveCurrentProject,
    renameProject,
    switchProject,
    createNewProject,
    deleteProject,
    updateSlideOutlineContent,
    currentStep,
    maxUnlockedStep,
    activePresetId,
    showApiModal,
    showMaterialsDrawer,
    materialPickerSlideId,
    openMaterialsDrawer,
    closeMaterialsDrawer,
    bindAssetToSlide,
    loadSampleDiagramAsset,
    userGoal,
    preferenceRounds,
    isThinkingPreference,
    preferencesReady,
    submitUserGoal,
    submitPreferenceRound,
    resetPreferences,
    toastMessage,
    notify,
    apiConfig,
    audioFileName,
    audioDurationSec,
    audioObjectUrl,
    audioSourceType,
    hotwords,
    speakers,
    turns,
    uncertainItems,
    userExtraContext,
    supplementalAssets,
    playbackTimeSec,
    isPlayingAudio,
    minutes,
    questions,
    durationChoice,
    customSlideCount,
    selectedThemeId,
    templateMode,
    uploadedMasters,
    activeMasterId,
    imageStrategy,
    deckTitle,
    slides,
    selectedSlideId,
    strictFaithful,
    outputLanguage,
    isGeneratingSlides,
    revealedSlideCount,
    overflowSlideIds,
    historyStack,
    redoStack,
    outlineChat,
    slideChat,
    activeTheme,
    activeMaster,
    effectiveColors,
    selectedSlide,
    suspectedTypoCount,
    pendingUncertainCount,
    outlineChecklist,
    slideChecklist,
    pushHistory,
    undo,
    redo,
    loadPreset,
    setCustomAudio,
    fixTypo,
    updateSpeaker,
    resolveUncertain,
    addSupplementalAsset,
    removeSupplementalAsset,
    proceedToOutlineFromClarify,
    addOutlineSlide,
    deleteSlide,
    reorderSlides,
    changeSlideLogicType,
    sendOutlineChat,
    applyChecklistFix,
    startGenerateSlides,
    toggleSlideEditorMode,
    sendSlideChat,
    addBlockToSelectedSlide,
    setSlideOverflow,
    addParsedMaster
  }
})

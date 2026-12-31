<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Download,
  FileUp,
  GitCommitHorizontal,
  Headphones,
  ImagePlus,
  Layers,
  LayoutGrid,
  ListPlus,
  MessageSquare,
  Palette,
  Play,
  Plus,
  Redo2,
  Send,
  ShieldAlert,
  StickyNote,
  Trash2,
  Undo2,
  Zap
} from 'lucide-vue-next'
import ContentSkeleton from '@/components/ContentSkeleton.vue'
import InfoTooltip from '@/components/InfoTooltip.vue'
import SlideCanvasRenderer from '@/components/SlideCanvasRenderer.vue'
import {
  ILLUSTRATION_STYLE_PRESETS,
  LOGIC_TYPE_META,
  PHOTO_STYLE_PRESETS,
  THEME_PRESETS
} from '@/data/presets'
import { parsePptxMasterFile } from '@/services/pptxMasterParser'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { SlideLogicType } from '@/types'

const store = useWorkflowStore()

const rightPanelTab = ref<'ai' | 'style' | 'check'>('ai')
const showAddMenu = ref(false)
const showLayoutMenu = ref(false)
const showNewSlideMenu = ref(false)
const showNotesBar = ref(true)
const aiInput = ref('')
const isRunningAi = ref(false)
const isParsingMaster = ref(false)

const currentSlide = computed(() => store.selectedSlide)
const isFreeformMode = computed(() => currentSlide.value?.editorMode === 'freeform')
const currentIndex = computed(() =>
  Math.max(
    0,
    store.slides.findIndex((s) => s.id === store.selectedSlideId)
  )
)

const isCurrentSlideRevealed = computed(() => currentIndex.value < store.revealedSlideCount)

const currentLogicMeta = computed(() =>
  currentSlide.value ? LOGIC_TYPE_META[currentSlide.value.logicType] : LOGIC_TYPE_META.key_points
)

const checkIssueCount = computed(
  () => store.slideChecklist.filter((c) => c.severity !== 'pass').length
)

const SLIDE_AI_CHIPS = [
  '精简字数',
  '切换同族布局',
  '转为双栏对比',
  '转为指标卡',
  '改为时间轴'
]

function formatSec(sec?: number): string {
  if (sec === undefined) return ''
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

function selectLayoutVariant(variantId: string) {
  if (!currentSlide.value) return
  store.pushHistory()
  currentSlide.value.layoutVariant = variantId
  showLayoutMenu.value = false
  store.notify('已切换同逻辑版式')
}

function handleAddBlock(kind: 'bullet' | 'metric' | 'step' | 'action') {
  store.addBlockToSelectedSlide(kind)
  showAddMenu.value = false
}

function handleAddSlide(logic: SlideLogicType) {
  store.addOutlineSlide(logic, currentIndex.value)
  store.revealedSlideCount = store.slides.length
  showNewSlideMenu.value = false
}

async function handleSlideAiSend(preset?: string) {
  const txt = (preset ?? aiInput.value).trim()
  if (!txt || isRunningAi.value) return
  aiInput.value = ''
  isRunningAi.value = true
  try {
    await store.sendSlideChat(txt)
  } finally {
    isRunningAi.value = false
  }
}

async function onQuickMasterUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  isParsingMaster.value = true
  try {
    const parsed = await parsePptxMasterFile(file)
    await new Promise((r) => setTimeout(r, 300))
    store.addParsedMaster(parsed)
  } catch {
    store.notify('母版解析失败，请检查文件格式')
  } finally {
    isParsingMaster.value = false
    input.value = ''
  }
}

function selectSampleMaster() {
  const sample = store.uploadedMasters.find((m) => m.isSample) || store.uploadedMasters[0]
  if (sample) {
    store.templateMode = 'custom_master'
    store.activeMasterId = sample.id
    store.notify(`已套用母版：${sample.brandName}`)
  }
}

function openImagePickerForCurrentSlide() {
  showAddMenu.value = false
  if (currentSlide.value) {
    store.openMaterialsDrawer(currentSlide.value.id)
  }
}
</script>

<template>
  <div class="mx-auto flex h-[calc(100vh-5.75rem)] max-w-[1600px] flex-col px-3 py-2.5">
    <!-- Top Editing Toolbar -->
    <div class="mb-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2">
      <!-- Left: Back & History -->
      <div class="flex items-center gap-1.5">
        <button
          class="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
          @click="store.currentStep = 5"
        >
          <ArrowLeft class="h-3.5 w-3.5" /> 返回大纲
        </button>
        <div class="h-4 w-px bg-slate-200" />
        <button
          class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          :disabled="store.historyStack.length === 0"
          title="撤销"
          @click="store.undo"
        >
          <Undo2 class="h-4 w-4" />
        </button>
        <button
          class="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
          :disabled="store.redoStack.length === 0"
          title="重做"
          @click="store.redo"
        >
          <Redo2 class="h-4 w-4" />
        </button>
      </div>

      <!-- Center: Add / Layout / Style / QA / Dual Mode -->
      <div class="relative flex flex-wrap items-center gap-1.5">
        <!-- Add Block -->
        <div class="relative">
          <button
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
            @click="
              showAddMenu = !showAddMenu;
              showLayoutMenu = false
            "
          >
            <Plus class="h-3.5 w-3.5" />
            添加版块
          </button>
          <div
            v-if="showAddMenu"
            class="absolute top-10 left-0 z-40 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
          >
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
              @click="handleAddBlock('bullet')"
            >
              <ListPlus class="h-3.5 w-3.5 text-slate-500" /> 添加要点
            </button>
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
              @click="handleAddBlock('metric')"
            >
              <BarChart3 class="h-3.5 w-3.5 text-slate-500" /> 添加指标卡
            </button>
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
              @click="handleAddBlock('step')"
            >
              <GitCommitHorizontal class="h-3.5 w-3.5 text-slate-500" /> 添加流程节点
            </button>
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100"
              @click="handleAddBlock('action')"
            >
              <CheckSquare class="h-3.5 w-3.5 text-slate-500" /> 添加待办行
            </button>
            <div class="my-1 h-px bg-slate-100" />
            <button
              class="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-blue-600 hover:bg-blue-50"
              @click="openImagePickerForCurrentSlide"
            >
              <ImagePlus class="h-3.5 w-3.5" /> 插入参考图
            </button>
          </div>
        </div>

        <!-- Logic-Constrained Layout Switcher -->
        <div class="relative">
          <button
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
            @click="
              showLayoutMenu = !showLayoutMenu;
              showAddMenu = false
            "
          >
            <LayoutGrid class="h-3.5 w-3.5" />
            切换布局
            <span class="text-slate-400">· {{ currentLogicMeta.label }}</span>
            <ChevronDown class="h-3 w-3 text-slate-400" />
          </button>

          <div
            v-if="showLayoutMenu && currentSlide"
            class="absolute top-10 left-0 z-40 w-68 rounded-xl border border-slate-200 bg-white p-2 shadow-xl"
          >
            <div class="mb-1 flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-500">
              <span>同逻辑版式</span>
              <InfoTooltip align="left" text="仅推荐与当前内容逻辑匹配的版式，防止生成无意义色块。" />
            </div>
            <button
              v-for="v in currentLogicMeta.variants"
              :key="v.id"
              class="mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition"
              :class="
                currentSlide.layoutVariant === v.id
                  ? 'bg-slate-100 font-semibold text-slate-900'
                  : 'text-slate-700 hover:bg-slate-50'
              "
              @click="selectLayoutVariant(v.id)"
            >
              <span class="text-xs">{{ v.name }}</span>
              <Check v-if="currentSlide.layoutVariant === v.id" class="h-3.5 w-3.5 text-slate-900" />
            </button>

            <div class="mt-2 border-t border-slate-100 pt-2">
              <div class="mb-1.5 px-2 text-[11px] font-semibold text-slate-400">更换逻辑类型</div>
              <div class="flex flex-wrap gap-1 px-1">
                <button
                  v-for="lt in (['key_points', 'comparison', 'process', 'timeline', 'metrics', 'problem_solution', 'action_items', 'image_text'] as SlideLogicType[])"
                  :key="lt"
                  class="rounded border px-2 py-0.5 text-[11px] transition"
                  :class="
                    currentSlide.logicType === lt
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 text-slate-600 hover:border-slate-400'
                  "
                  @click="
                    store.changeSlideLogicType(currentSlide.id, lt);
                    showLayoutMenu = false
                  "
                >
                  {{ LOGIC_TYPE_META[lt].label }}
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            rightPanelTab === 'style'
              ? 'border-slate-900 bg-slate-900 text-white'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          "
          @click="rightPanelTab = 'style'"
        >
          <Palette class="h-3.5 w-3.5" /> 样式
        </button>

        <button
          class="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition"
          :class="
            rightPanelTab === 'check'
              ? 'border-slate-900 bg-slate-900 text-white'
              : checkIssueCount > 0
                ? 'border-amber-300 bg-amber-50 text-amber-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          "
          @click="rightPanelTab = 'check'"
        >
          <ShieldAlert class="h-3.5 w-3.5" />
          质检
          <span
            v-if="checkIssueCount > 0"
            class="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white"
          >
            {{ checkIssueCount }}
          </span>
        </button>

        <div class="mx-1 hidden h-4 w-px bg-slate-200 xl:block" />

        <!-- Dual-Mode Toggle -->
        <div v-if="currentSlide" class="flex items-center gap-1">
          <div class="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
            <button
              type="button"
              :aria-pressed="!isFreeformMode"
              class="inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition"
              :style="
                !isFreeformMode
                  ? { backgroundColor: '#0F172A', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#475569' }
              "
              @click="store.toggleSlideEditorMode(currentSlide.id, 'smart')"
            >
              <Zap class="h-3 w-3" /> 智能卡片
            </button>
            <button
              type="button"
              :aria-pressed="isFreeformMode"
              class="inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition"
              :style="
                isFreeformMode
                  ? { backgroundColor: '#0F172A', color: '#FFFFFF' }
                  : { backgroundColor: 'transparent', color: '#475569' }
              "
              @click="store.toggleSlideEditorMode(currentSlide.id, 'freeform')"
            >
              <Layers class="h-3 w-3" /> 自由画布
            </button>
          </div>
          <InfoTooltip
            align="right"
            text="智能卡片自动对齐防乱版；切换自由画布（PPTist 挂载位）可单页解锁拖拽微调坐标并随时恢复。"
          />
        </div>
      </div>

      <!-- Right: Present & Export -->
      <div class="flex items-center gap-1.5">
        <button
          class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          @click="store.currentStep = 7"
        >
          <Play class="h-3.5 w-3.5" /> 演示
        </button>
        <button
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          @click="store.currentStep = 7"
        >
          <Download class="h-3.5 w-3.5" /> 前往导出
          <ArrowRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Main 3-Column Editor -->
    <div class="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
      <!-- LEFT: Slide Filmstrip (With Content-Matched Slide Skeletons!) -->
      <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-2">
        <div class="flex items-center justify-between border-b border-slate-100 px-3 py-2">
          <span class="text-xs font-bold text-slate-700">页面</span>
          <div class="relative">
            <button
              class="inline-flex items-center gap-0.5 rounded-md border border-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              @click="showNewSlideMenu = !showNewSlideMenu"
            >
              <Plus class="h-3 w-3" /> 新建页
            </button>
            <div
              v-if="showNewSlideMenu"
              class="absolute top-7 right-0 z-40 w-36 rounded-xl border border-slate-200 bg-white p-1 shadow-xl"
            >
              <button
                v-for="lt in (['key_points', 'comparison', 'metrics', 'process', 'timeline', 'action_items'] as SlideLogicType[])"
                :key="lt"
                class="block w-full rounded-lg px-2.5 py-1.5 text-left text-[11px] text-slate-700 hover:bg-slate-100"
                @click="handleAddSlide(lt)"
              >
                {{ LOGIC_TYPE_META[lt].label }}
              </button>
            </div>
          </div>
        </div>

        <div class="flex-1 space-y-2.5 overflow-y-auto p-2.5">
          <div
            v-for="(sl, idx) in store.slides"
            :key="sl.id"
            class="group relative cursor-pointer rounded-xl border-2 p-1.5 transition"
            :class="
              store.selectedSlideId === sl.id
                ? 'border-slate-900 bg-slate-50'
                : 'border-transparent hover:border-slate-200 hover:bg-slate-50/50'
            "
            @click="store.selectedSlideId = sl.id"
          >
            <div class="mb-1 flex items-center justify-between px-0.5 text-[10px]">
              <span class="font-semibold text-slate-600">{{ idx + 1 }} · {{ LOGIC_TYPE_META[sl.logicType].label }}</span>
              <div class="flex items-center gap-1">
                <span v-if="sl.editorMode === 'freeform'" class="text-[9px] font-semibold text-slate-500">
                  自由
                </span>
                <button
                  class="text-slate-300 opacity-0 hover:text-rose-600 group-hover:opacity-100"
                  title="删除"
                  @click.stop="store.deleteSlide(sl.id)"
                >
                  <Trash2 class="h-3 w-3" />
                </button>
              </div>
            </div>

            <ContentSkeleton
              v-if="idx >= store.revealedSlideCount"
              variant="slide"
              :logic-type="sl.logicType"
            />
            <SlideCanvasRenderer
              v-else
              :slide="sl"
              :slide-index="idx"
              :total-slides="store.slides.length"
              :thumbnail="true"
            />
          </div>
        </div>
      </div>

      <!-- CENTER: Live 16:9 Stage + Speaker Notes -->
      <div class="flex min-h-0 flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-slate-100/70 lg:col-span-7">
        <div class="flex min-h-0 flex-1 flex-col items-center justify-center overflow-auto p-4 md:p-6">
          <div v-if="currentSlide" class="w-full max-w-[920px]">
            <ContentSkeleton
              v-if="!isCurrentSlideRevealed"
              variant="slide"
              :logic-type="currentSlide.logicType"
            />
            <SlideCanvasRenderer
              v-else
              :slide="currentSlide"
              :slide-index="currentIndex"
              :total-slides="store.slides.length"
              :interactive="true"
            />
          </div>

          <div
            v-if="currentSlide?.sourceTimestampSec !== undefined"
            class="mt-2.5 flex justify-end"
          >
            <button
              class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-slate-500 hover:bg-white hover:text-slate-900"
              @click="
                store.playbackTimeSec = currentSlide.sourceTimestampSec || 0;
                store.currentStep = 2
              "
            >
              <Headphones class="h-3 w-3" /> 听原声 {{ formatSec(currentSlide.sourceTimestampSec) }}
            </button>
          </div>
        </div>

        <!-- Bottom Speaker Notes -->
        <div v-if="currentSlide" class="border-t border-slate-200 bg-white">
          <div class="flex items-center justify-between px-4 py-2">
            <button
              class="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
              @click="showNotesBar = !showNotesBar"
            >
              <StickyNote class="h-3.5 w-3.5 text-slate-400" />
              演讲备注
            </button>
            <div class="flex items-center gap-2">
              <InfoTooltip align="right" text="导出 .pptx 时自动写入 PowerPoint 备注栏，并保留原声时间戳。" />
              <button class="text-slate-400 hover:text-slate-700" @click="showNotesBar = !showNotesBar">
                <ChevronDown v-if="showNotesBar" class="h-3.5 w-3.5" />
                <ChevronUp v-else class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
          <div v-if="showNotesBar" class="px-4 pb-2.5">
            <textarea
              v-model="currentSlide.speakerNotes"
              rows="2"
              placeholder="输入本页口播备注"
              class="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/50 p-2 text-xs text-slate-700 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      <!-- RIGHT: Companion Panel (对话 / 样式 / 质检) -->
      <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-3">
        <div class="grid grid-cols-3 border-b border-slate-100 text-xs font-semibold">
          <button
            class="flex items-center justify-center gap-1 border-b-2 py-2.5 transition"
            :class="
              rightPanelTab === 'ai'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            "
            @click="rightPanelTab = 'ai'"
          >
            <MessageSquare class="h-3.5 w-3.5" /> 对话
          </button>
          <button
            class="flex items-center justify-center gap-1 border-b-2 py-2.5 transition"
            :class="
              rightPanelTab === 'style'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            "
            @click="rightPanelTab = 'style'"
          >
            <Palette class="h-3.5 w-3.5" /> 样式
          </button>
          <button
            class="flex items-center justify-center gap-1 border-b-2 py-2.5 transition"
            :class="
              rightPanelTab === 'check'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            "
            @click="rightPanelTab = 'check'"
          >
            <ShieldAlert class="h-3.5 w-3.5" /> 质检
            <span
              v-if="checkIssueCount > 0"
              class="rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white"
            >
              {{ checkIssueCount }}
            </span>
          </button>
        </div>

        <!-- TAB 1: Single-Slide Chat -->
        <div v-if="rightPanelTab === 'ai'" class="flex min-h-0 flex-1 flex-col">
          <div class="flex-1 space-y-2.5 overflow-y-auto p-3">
            <div
              v-for="msg in store.slideChat"
              :key="msg.id"
              class="flex flex-col"
              :class="msg.role === 'user' ? 'items-end' : 'items-start'"
            >
              <div
                class="max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed"
                :class="
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-800'
                "
              >
                {{ msg.content }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap gap-1 border-t border-slate-100 px-3 pt-2.5 pb-1">
            <button
              v-for="chip in SLIDE_AI_CHIPS"
              :key="chip"
              class="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:border-slate-400"
              @click="handleSlideAiSend(chip)"
            >
              {{ chip }}
            </button>
          </div>

          <div class="p-3">
            <div class="flex items-center gap-1.5 rounded-xl border border-slate-200 px-2.5 py-1.5 focus-within:border-slate-900">
              <input
                v-model="aiInput"
                type="text"
                :placeholder="`修改 P${currentIndex + 1} 内容或版式`"
                class="flex-1 bg-transparent text-xs focus:outline-none"
                @keyup.enter="handleSlideAiSend()"
              />
              <button
                class="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-35"
                :disabled="!aiInput.trim() || isRunningAi"
                @click="handleSlideAiSend()"
              >
                <Send class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- TAB 2: Full Theme, Custom .pptx Master & Visual Style Panel -->
        <div v-else-if="rightPanelTab === 'style'" class="flex-1 space-y-4 overflow-y-auto p-3.5">
          <!-- Builtin Themes -->
          <div>
            <div class="mb-2 text-xs font-bold text-slate-800">内置主题</div>
            <div class="space-y-1.5">
              <button
                v-for="t in THEME_PRESETS"
                :key="t.id"
                class="flex w-full items-center justify-between rounded-xl border p-2.5 text-left transition"
                :class="
                  store.templateMode === 'builtin' && store.selectedThemeId === t.id
                    ? 'border-slate-900 bg-slate-50 font-semibold'
                    : 'border-slate-200 hover:border-slate-300'
                "
                @click="
                  store.templateMode = 'builtin';
                  store.selectedThemeId = t.id
                "
              >
                <span class="text-xs text-slate-900">{{ t.name }}</span>
                <div class="flex shrink-0 gap-1">
                  <span
                    v-for="(c, i) in t.palette.slice(0, 4)"
                    :key="i"
                    class="h-3.5 w-3.5 rounded-full border border-black/10"
                    :style="{ backgroundColor: c }"
                  />
                </div>
              </button>
            </div>
          </div>

          <!-- Custom .pptx Master Templates (Full Capability Moved Here from Step 4) -->
          <div class="border-t border-slate-100 pt-3.5">
            <div class="mb-2 flex items-center justify-between">
              <div class="flex items-center gap-1">
                <span class="text-xs font-bold text-slate-800">.pptx 母版</span>
                <InfoTooltip
                  align="right"
                  text="上传个人或公司 .pptx 母版，自动解析配色、字体、Logo 与版式用于套壳。"
                />
              </div>
              <label class="inline-flex cursor-pointer items-center gap-1 rounded-md bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700">
                <FileUp class="h-3 w-3" /> 上传母版
                <input type="file" accept=".pptx,.potx" class="hidden" @change="onQuickMasterUpload" />
              </label>
            </div>

            <ContentSkeleton v-if="isParsingMaster" variant="master" />

            <div v-else class="space-y-2">
              <button
                v-for="m in store.uploadedMasters"
                :key="m.id"
                class="flex w-full flex-col rounded-xl border p-2.5 text-left transition"
                :class="
                  store.templateMode === 'custom_master' && store.activeMasterId === m.id
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-300'
                "
                @click="
                  store.templateMode = 'custom_master';
                  store.activeMasterId = m.id
                "
              >
                <div class="flex w-full items-center justify-between gap-2">
                  <span class="truncate text-xs font-semibold text-slate-900">{{ m.brandName }}</span>
                  <Check
                    v-if="store.templateMode === 'custom_master' && store.activeMasterId === m.id"
                    class="h-3.5 w-3.5 shrink-0 text-slate-900"
                  />
                </div>
                <div class="mt-0.5 truncate text-[10px] text-slate-400">
                  {{ m.fonts.heading }} · {{ m.detectedLayouts.length }} 个版式
                </div>
                <div class="mt-1.5 flex gap-1">
                  <span
                    v-for="(c, i) in m.colors.palette.slice(0, 6)"
                    :key="i"
                    class="h-3 w-3 rounded-full border border-black/10"
                    :style="{ backgroundColor: c }"
                  />
                </div>
              </button>

              <button
                v-if="store.templateMode !== 'custom_master'"
                class="w-full rounded-lg border border-slate-200 py-1.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                @click="selectSampleMaster"
              >
                套用示例企业母版
              </button>
            </div>
          </div>

          <!-- Image Style Strategy (Moved Here alongside Visual Style) -->
          <div class="border-t border-slate-100 pt-3.5">
            <div class="mb-2 text-xs font-bold text-slate-800">配图风格</div>
            <select
              v-model="store.imageStrategy.mode"
              class="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
            >
              <option value="hybrid">智能混合（优先参考图与信息图）</option>
              <option value="diagram_only">仅逻辑图示与数据图表</option>
              <option value="ai_generated">AI 生成图像</option>
            </select>

            <div v-if="store.imageStrategy.mode === 'ai_generated'" class="mt-2.5 space-y-2.5">
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="st in [...PHOTO_STYLE_PRESETS.slice(0, 2), ...ILLUSTRATION_STYLE_PRESETS.slice(0, 2)]"
                  :key="st.id"
                  class="overflow-hidden rounded-lg border text-left transition"
                  :class="
                    store.imageStrategy.stylePreset === st.id
                      ? 'border-slate-900'
                      : 'border-slate-200 hover:border-slate-300'
                  "
                  @click="store.imageStrategy.stylePreset = st.id"
                >
                  <div class="h-7 w-full bg-gradient-to-br" :class="st.gradient" />
                  <div class="bg-white py-1 text-center text-[10px] font-medium text-slate-700">
                    {{ st.name }}
                  </div>
                </button>
              </div>
              <input
                v-model="store.imageStrategy.customPrompt"
                type="text"
                placeholder="图像风格提示词"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] text-slate-700 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <!-- TAB 3: Quality Checklist (Whole Row Clickable; Color ONLY on Abnormal Items!) -->
        <div v-else class="flex-1 space-y-2 overflow-y-auto p-3.5">
          <div
            v-for="chk in store.slideChecklist"
            :key="chk.id"
            class="cursor-pointer rounded-xl border p-3 text-xs transition"
            :class="
              chk.severity === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100/70'
                : chk.severity === 'warn'
                  ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/70'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            "
            @click="chk.slideId && (store.selectedSlideId = chk.slideId)"
          >
            <div class="flex items-start gap-2">
              <Check v-if="chk.severity === 'pass'" class="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
              <AlertTriangle v-else class="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <div class="min-w-0 flex-1">
                <div class="font-semibold" :class="chk.severity === 'pass' ? 'text-slate-800' : ''">
                  {{ chk.category }}
                </div>
                <p class="mt-0.5 text-[11px] leading-relaxed">{{ chk.message }}</p>
                <div v-if="chk.fixLabel" class="mt-2">
                  <button
                    class="rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                    @click.stop="store.applyChecklistFix(chk)"
                  >
                    {{ chk.fixLabel }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

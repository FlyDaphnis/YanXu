<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  GripVertical,
  Headphones,
  ImagePlus,
  Paperclip,
  Plus,
  Redo2,
  Send,
  ShieldAlert,
  Trash2,
  Undo2,
  X
} from 'lucide-vue-next'
import ContentSkeleton from '@/components/ContentSkeleton.vue'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { LOGIC_TYPE_META } from '@/data/presets'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { SlideLogicType } from '@/types'

const store = useWorkflowStore()

const chatInput = ref('')
const isSendingChat = ref(false)
const showChecklistDrawer = ref(false)
const allCollapsed = ref(false)
const dragFromIdx = ref<number | null>(null)
const dragOverIdx = ref<number | null>(null)
const chatScrollEl = ref<HTMLElement | null>(null)

const QUICK_PROMPTS = [
  '合并第 3 和第 4 页',
  '增加一页风险与兜底',
  '精简所有页字数',
  '把标题优化为结论句'
]

const logicOptions = Object.entries(LOGIC_TYPE_META) as [
  SlideLogicType,
  (typeof LOGIC_TYPE_META)[SlideLogicType]
][]

const abnormalCount = computed(
  () => store.outlineChecklist.filter((i) => i.severity !== 'pass').length
)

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

function toggleAllCollapse() {
  allCollapsed.value = !allCollapsed.value
  store.slides.forEach((s) => {
    s.collapsed = allCollapsed.value
  })
}

function onDragStart(idx: number) {
  dragFromIdx.value = idx
}

function onDragOver(idx: number) {
  dragOverIdx.value = idx
}

function onDrop(idx: number) {
  if (dragFromIdx.value !== null && dragFromIdx.value !== idx) {
    store.reorderSlides(dragFromIdx.value, idx)
  }
  dragFromIdx.value = null
  dragOverIdx.value = null
}

async function handleSendChat(presetPrompt?: string) {
  const text = (presetPrompt ?? chatInput.value).trim()
  if (!text || isSendingChat.value) return
  chatInput.value = ''
  isSendingChat.value = true
  try {
    await store.sendOutlineChat(text)
    await nextTick()
    if (chatScrollEl.value) {
      chatScrollEl.value.scrollTop = chatScrollEl.value.scrollHeight
    }
  } finally {
    isSendingChat.value = false
  }
}

function onQuickAttach(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const isImage = file.type.startsWith('image/')
  if (isImage) {
    const reader = new FileReader()
    reader.onload = () => {
      store.addSupplementalAsset({
        id: `asset-${Date.now()}`,
        name: file.name,
        type: 'image',
        note: '',
        dataUrl: reader.result as string,
        sizeText: `${Math.max(1, Math.round(file.size / 1024))} KB`
      })
    }
    reader.readAsDataURL(file)
  } else {
    store.addSupplementalAsset({
      id: `asset-${Date.now()}`,
      name: file.name,
      type: 'document',
      note: '',
      sizeText: `${Math.max(1, Math.round(file.size / 1024))} KB`
    })
  }
  input.value = ''
}

function jumpToAudio(sec?: number) {
  if (sec === undefined) return
  store.playbackTimeSec = sec
  store.currentStep = 2
}

function focusSlideCard(slideId?: string) {
  if (!slideId) return
  const el = document.getElementById(`outline-card-${slideId}`)
  el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function slideHasIssue(slideId: string) {
  return store.outlineChecklist.find((c) => c.slideId === slideId && c.severity !== 'pass')
}

function getLinkedAsset(assetId?: string) {
  if (!assetId) return null
  return store.supplementalAssets.find((a) => a.id === assetId) || null
}
</script>

<template>
  <!-- Edge-to-Edge Flat Split Pane: NO outer wrapper cards, Light-mode right chat -->
  <div class="flex h-[calc(100vh-5.75rem)] w-full overflow-hidden">
    <!-- LEFT PANE (64%): Flat Workspace with Clean 3-Section Outline Items -->
    <section class="flex min-h-0 flex-1 flex-col border-r border-slate-200 bg-slate-50/70">
      <!-- Flat Toolbar Strip -->
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-6 py-2.5">
        <div class="flex items-center gap-2.5">
          <h2 class="text-sm font-bold text-slate-900">大纲</h2>
          <span class="text-xs text-slate-400">{{ store.slides.length }} 页</span>
          <span v-if="store.activeMaster" class="hidden text-xs text-slate-400 md:inline">
            · {{ store.activeMaster.brandName }}
          </span>
        </div>

        <div class="flex items-center gap-1.5">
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
          <div class="mx-1 h-4 w-px bg-slate-200" />
          <button
            class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
            @click="toggleAllCollapse"
          >
            {{ allCollapsed ? '展开全部' : '折叠全部' }}
          </button>
          <button
            class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition"
            :class="
              abnormalCount > 0
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            "
            @click="showChecklistDrawer = !showChecklistDrawer"
          >
            <ShieldAlert class="h-3.5 w-3.5" />
            质检
            <span v-if="abnormalCount > 0" class="rounded bg-amber-500 px-1 text-[10px] text-white">
              {{ abnormalCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- Optional Expandable Stage 1 Checklist Strip (Flat, no card-in-card) -->
      <div
        v-if="showChecklistDrawer"
        class="border-b border-slate-200 bg-white px-6 py-3"
      >
        <div class="mb-2 flex items-center justify-between">
          <div class="flex items-center gap-1.5">
            <span class="text-xs font-semibold text-slate-700">大纲质检</span>
            <InfoTooltip align="left" text="生成前检查要素完整性、事实依据、冲突结论与文案密度。" />
          </div>
          <button
            class="text-xs text-slate-400 hover:text-slate-700"
            @click="showChecklistDrawer = false"
          >
            收起
          </button>
        </div>

        <div class="grid max-h-36 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
          <div
            v-for="chk in store.outlineChecklist"
            :key="chk.id"
            class="flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] transition"
            :class="
              chk.severity === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100/70'
                : chk.severity === 'warn'
                  ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/70'
                  : 'border-slate-200/80 bg-slate-50/70 text-slate-600 hover:bg-slate-100/70'
            "
            @click="focusSlideCard(chk.slideId)"
          >
            <div class="flex min-w-0 items-center gap-1.5">
              <Check v-if="chk.severity === 'pass'" class="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <AlertTriangle v-else class="h-3.5 w-3.5 shrink-0" />
              <span class="truncate" :title="chk.message">{{ chk.message }}</span>
            </div>
            <button
              v-if="chk.fixLabel"
              class="shrink-0 rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-800 shadow-2xs ring-1 ring-slate-200 hover:bg-slate-50"
              @click.stop="store.applyChecklistFix(chk)"
            >
              {{ chk.fixLabel }}
            </button>
          </div>
        </div>
      </div>

      <!-- Scrollable Outline Slides List (Directly on canvas — NO outer wrapper card!) -->
      <div class="flex-1 overflow-y-auto px-6 py-5">
        <div class="mx-auto max-w-4xl space-y-3.5">
          <ContentSkeleton v-if="isSendingChat" variant="outline" />

          <template v-else>
            <div
              v-for="(slide, idx) in store.slides"
              :id="`outline-card-${slide.id}`"
              :key="slide.id"
              draggable="true"
              class="group rounded-xl border bg-white p-4 transition"
              :class="[
                slide.justUpdated ? 'outline-updated' : '',
                dragOverIdx === idx ? 'border-blue-500 ring-1 ring-blue-500' : 'border-slate-200 hover:border-slate-300'
              ]"
              @dragstart="onDragStart(idx)"
              @dragover.prevent="onDragOver(idx)"
              @dragleave="dragOverIdx = null"
              @drop.prevent="onDrop(idx)"
            >
              <!-- PART 1: 标题 (Kept crisp & clean exactly as liked in screenshot 2!) -->
              <div class="flex flex-col gap-1.5">
                <div class="flex items-center gap-2">
                  <span class="cursor-grab text-slate-300 hover:text-slate-600 active:cursor-grabbing">
                    <GripVertical class="h-4 w-4" />
                  </span>
                  <button
                    class="text-slate-400 hover:text-slate-700"
                    @click="slide.collapsed = !slide.collapsed"
                  >
                    <ChevronRight v-if="slide.collapsed" class="h-4 w-4" />
                    <ChevronDown v-else class="h-4 w-4" />
                  </button>
                  <span class="w-5 shrink-0 text-center font-mono text-xs font-semibold text-slate-400">
                    {{ idx + 1 }}
                  </span>

                  <input
                    v-model="slide.title"
                    type="text"
                    class="min-w-0 flex-1 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-bold text-slate-900 hover:border-slate-200 focus:border-blue-500 focus:outline-none"
                  />

                  <button
                    class="shrink-0 rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                    title="删除此页"
                    @click="store.deleteSlide(slide.id)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>

                <!-- Logic Type + Audio Timestamp + Abnormal Flag -->
                <div class="flex flex-wrap items-center gap-2 pl-11">
                  <select
                    :value="slide.logicType"
                    class="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                    @change="
                      store.changeSlideLogicType(
                        slide.id,
                        ($event.target as HTMLSelectElement).value as SlideLogicType
                      )
                    "
                  >
                    <option v-for="[val, meta] in logicOptions" :key="val" :value="val">
                      {{ meta.label }}
                    </option>
                  </select>

                  <button
                    v-if="slide.sourceTimestampSec !== undefined"
                    class="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    @click="jumpToAudio(slide.sourceTimestampSec)"
                  >
                    <Headphones class="h-3 w-3" /> {{ formatSec(slide.sourceTimestampSec) }}
                  </button>

                  <span
                    v-if="slideHasIssue(slide.id)"
                    class="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                    :title="slideHasIssue(slide.id)?.message"
                  >
                    需优化
                  </span>
                </div>
              </div>

              <!-- PART 2 & PART 3 (Collapsible Body) -->
              <div v-if="!slide.collapsed" class="mt-3.5 space-y-3.5 pl-11">
                <!-- PART 2: 大纲内容 (Single unified block text area, NO bullet lists!) -->
                <div>
                  <label class="mb-1 block text-[11px] font-semibold text-slate-500">
                    大纲内容
                  </label>
                  <textarea
                    :value="slide.outlineContent ?? slide.bullets.join('\n')"
                    rows="3"
                    placeholder="输入本页需要表达的核心内容..."
                    class="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2 text-[13px] leading-relaxed text-slate-800 transition hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:outline-none"
                    @input="
                      store.updateSlideOutlineContent(
                        slide.id,
                        ($event.target as HTMLTextAreaElement).value
                      )
                    "
                  />
                </div>

                <!-- PART 3: 呈现方式 (Visual communication design direction ONLY + Reference Image Binding) -->
                <div class="border-t border-slate-100 pt-3">
                  <div class="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5">
                      <label class="text-[11px] font-semibold text-slate-500">呈现方式</label>
                      <InfoTooltip
                        align="left"
                        text="仅描述视觉传达方案（构图、视觉焦点、图表形态与留白节奏），不包含正文文案，可直接补充或关联参考图。"
                      />
                    </div>

                    <!-- Linked Reference Material Pill OR Clear Pick/Upload Button -->
                    <div class="flex items-center gap-1.5">
                      <div
                        v-if="getLinkedAsset(slide.linkedAssetId)"
                        class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        <img
                          v-if="getLinkedAsset(slide.linkedAssetId)?.dataUrl"
                          :src="getLinkedAsset(slide.linkedAssetId)?.dataUrl"
                          class="h-4 w-6 rounded object-cover"
                        />
                        <span class="max-w-[140px] truncate font-medium">
                          {{ getLinkedAsset(slide.linkedAssetId)?.name }}
                        </span>
                        <button
                          class="text-blue-600 hover:underline"
                          @click="store.openMaterialsDrawer(slide.id)"
                        >
                          更换
                        </button>
                        <button
                          class="text-slate-400 hover:text-rose-600"
                          title="解除关联"
                          @click="slide.linkedAssetId = undefined"
                        >
                          <X class="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        v-else
                        class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-blue-400 hover:text-blue-600"
                        @click="store.openMaterialsDrawer(slide.id)"
                      >
                        <ImagePlus class="h-3.5 w-3.5" />
                        关联参考图
                      </button>
                    </div>
                  </div>
                  <textarea
                    v-model="slide.visualHint"
                    rows="2"
                    placeholder="描述构图、层级对比、图表形式、留白与配色重心..."
                    class="w-full resize-y rounded-lg border border-slate-200/80 bg-white px-3 py-2 text-xs leading-relaxed text-slate-600 transition hover:border-slate-300 focus:border-blue-500 focus:text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              class="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white/60 py-2.5 text-xs font-semibold text-slate-600 transition hover:border-slate-400 hover:bg-white hover:text-slate-900"
              @click="store.addOutlineSlide('key_points')"
            >
              <Plus class="h-3.5 w-3.5" /> 添加页面
            </button>
          </template>
        </div>
      </div>

      <!-- Flat Bottom Navigation Strip -->
      <div class="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-2.5">
        <button
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          @click="store.currentStep = 4"
        >
          <ArrowLeft class="h-3.5 w-3.5" /> 返回偏好
        </button>
        <button
          class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700"
          @click="store.startGenerateSlides"
        >
          生成幻灯片
          <ArrowRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </section>

    <!-- RIGHT PANE (36%): Light-Mode Flat Chat Panel (NO dark theme, NO outer rounded card!) -->
    <aside class="flex min-h-0 w-[360px] shrink-0 flex-col bg-white xl:w-[420px]">
      <div class="flex items-center justify-between border-b border-slate-200 px-4 py-2.5">
        <span class="text-sm font-bold text-slate-900">大纲对话</span>
      </div>

      <!-- Light Chat Messages -->
      <div ref="chatScrollEl" class="flex-1 space-y-3 overflow-y-auto p-4">
        <div
          v-for="msg in store.outlineChat"
          :key="msg.id"
          class="flex flex-col"
          :class="msg.role === 'user' ? 'items-end' : 'items-start'"
        >
          <div
            class="max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
            :class="
              msg.role === 'user'
                ? 'bg-blue-600 text-white'
                : 'border border-slate-200/80 bg-slate-50 text-slate-800'
            "
          >
            {{ msg.content }}
            <div v-if="msg.canUndo" class="mt-2 border-t border-slate-200 pt-1.5">
              <button
                class="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
                @click="store.undo"
              >
                <Undo2 class="h-3 w-3" /> 撤销修改
              </button>
            </div>
          </div>
          <span class="mt-1 px-1 text-[10px] text-slate-400">{{ msg.timestamp }}</span>
        </div>
      </div>

      <!-- Light Quick Action Chips -->
      <div class="flex flex-wrap gap-1.5 border-t border-slate-100 px-4 pt-3 pb-1">
        <button
          v-for="qp in QUICK_PROMPTS"
          :key="qp"
          class="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 transition hover:border-blue-400 hover:bg-blue-50/40 hover:text-blue-700"
          @click="handleSendChat(qp)"
        >
          {{ qp }}
        </button>
      </div>

      <!-- Light Input Dock -->
      <div class="p-4 pt-2.5">
        <div class="rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 transition focus-within:border-blue-500 focus-within:bg-white">
          <textarea
            v-model="chatInput"
            rows="2"
            placeholder="输入修改指令"
            class="w-full resize-none bg-transparent px-1 text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
            @keydown.enter.exact.prevent="handleSendChat()"
          />
          <div class="mt-1.5 flex items-center justify-between">
            <label class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] text-slate-500 hover:bg-slate-100 hover:text-slate-900">
              <Paperclip class="h-3.5 w-3.5" />
              添加附件
              <input type="file" accept="image/*,.pdf,.docx" class="hidden" @change="onQuickAttach" />
            </label>
            <button
              class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white transition hover:bg-blue-700 disabled:opacity-35"
              :disabled="!chatInput.trim() || isSendingChat"
              @click="handleSendChat()"
            >
              <Send class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div class="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
          <div class="flex items-center gap-1.5">
            <label class="flex cursor-pointer items-center gap-1.5">
              <input
                v-model="store.strictFaithful"
                type="checkbox"
                class="h-3.5 w-3.5 accent-blue-600"
              />
              <span>严格忠实原文</span>
            </label>
            <InfoTooltip
              align="left"
              text="开启后禁止 AI 脑补会议未提及的数据与结论，缺口以 [TBD] 标出。"
            />
          </div>
          <select
            v-model="store.outputLanguage"
            class="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option>中文（简体）</option>
            <option>English</option>
            <option>中英双语</option>
          </select>
        </div>
      </div>
    </aside>
  </div>
</template>

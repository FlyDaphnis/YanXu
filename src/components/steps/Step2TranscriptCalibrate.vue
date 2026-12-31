<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  FileImage,
  FileText,
  Flag,
  Headphones,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Trash2,
  Upload,
  X
} from 'lucide-vue-next'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { Speaker, SpeakerRole, WordToken } from '@/types'

const store = useWorkflowStore()

const filterMode = ref<'all' | 'typo' | 'bookmark'>('all')
const rightTab = ref<'uncertain' | 'context'>('uncertain')
const playbackRate = ref<number>(1)
const audioEl = ref<HTMLAudioElement | null>(null)
let simTimer: number | null = null

// Inline Typo Correction Strip
const activeTypo = ref<{ turnId: string; token: WordToken } | null>(null)
const customTypoText = ref('')

// Inline Speaker Editor (No nested modal!)
const editingSpeakerId = ref<string | null>(null)
const editSpeakerName = ref('')
const editSpeakerRole = ref<SpeakerRole>('参会成员')
const ROLES: SpeakerRole[] = ['决策者', '汇报人', '技术负责', '评审/客户', '参会成员']

const customResolutions = ref<Record<string, string>>({})

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

function getSpeaker(speakerId: string): Speaker {
  return (
    store.speakers.find((s) => s.id === speakerId) || {
      id: speakerId,
      name: '未知发言人',
      originalLabel: '未知',
      role: '参会成员',
      color: '#64748B',
      avatarText: '?'
    }
  )
}

const filteredTurns = computed(() => {
  if (filterMode.value === 'bookmark') return store.turns.filter((t) => t.bookmarked)
  if (filterMode.value === 'typo') {
    return store.turns.filter((t) => t.tokens.some((tk) => tk.suspectedTypo && !tk.suspectedTypo.resolved))
  }
  return store.turns
})

function togglePlay() {
  if (store.audioObjectUrl && audioEl.value) {
    if (store.isPlayingAudio) {
      audioEl.value.pause()
      store.isPlayingAudio = false
    } else {
      audioEl.value.playbackRate = playbackRate.value
      audioEl.value.play()
      store.isPlayingAudio = true
    }
    return
  }

  store.isPlayingAudio = !store.isPlayingAudio
  if (store.isPlayingAudio) {
    simTimer = window.setInterval(() => {
      store.playbackTimeSec += 0.25 * playbackRate.value
      if (store.playbackTimeSec >= store.audioDurationSec) {
        store.playbackTimeSec = 0
        store.isPlayingAudio = false
        if (simTimer) window.clearInterval(simTimer)
      }
    }, 250)
  } else if (simTimer) {
    window.clearInterval(simTimer)
  }
}

function seekTo(sec: number) {
  store.playbackTimeSec = Math.max(0, Math.min(store.audioDurationSec, sec))
  if (store.audioObjectUrl && audioEl.value) {
    audioEl.value.currentTime = store.playbackTimeSec
  }
}

function cycleRate() {
  const rates = [0.75, 1, 1.5, 2]
  const nextIdx = (rates.indexOf(playbackRate.value) + 1) % rates.length
  playbackRate.value = rates[nextIdx]
  if (audioEl.value) audioEl.value.playbackRate = playbackRate.value
}

function onTokenClick(turnId: string, token: WordToken) {
  seekTo(token.startSec)
  if (token.suspectedTypo && !token.suspectedTypo.resolved) {
    activeTypo.value = { turnId, token }
    customTypoText.value = token.suspectedTypo.suggested
  } else {
    activeTypo.value = null
  }
}

function countOccurrences(text: string): number {
  let c = 0
  store.turns.forEach((t) =>
    t.tokens.forEach((tk) => {
      if (tk.text === text) c++
    })
  )
  return c
}

function applyTypoFix(batchAll: boolean) {
  if (!activeTypo.value || !customTypoText.value.trim()) return
  store.fixTypo(
    activeTypo.value.turnId,
    activeTypo.value.token.id,
    customTypoText.value.trim(),
    batchAll
  )
  activeTypo.value = null
}

function openInlineSpeakerEdit(sp: Speaker) {
  if (editingSpeakerId.value === sp.id) {
    editingSpeakerId.value = null
    return
  }
  editingSpeakerId.value = sp.id
  editSpeakerName.value = sp.name
  editSpeakerRole.value = sp.role
}

function saveSpeakerEdit() {
  if (!editingSpeakerId.value || !editSpeakerName.value.trim()) return
  store.updateSpeaker(editingSpeakerId.value, editSpeakerName.value.trim(), editSpeakerRole.value)
  editingSpeakerId.value = null
}

function onAssetUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  const isImage = file.type.startsWith('image/')
  const sizeKb = Math.max(1, Math.round(file.size / 1024))
  const sizeText = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`

  if (isImage) {
    const reader = new FileReader()
    reader.onload = () => {
      store.addSupplementalAsset({
        id: `asset-${Date.now()}`,
        name: file.name,
        type: 'image',
        note: '',
        dataUrl: reader.result as string,
        sizeText
      })
    }
    reader.readAsDataURL(file)
  } else {
    store.addSupplementalAsset({
      id: `asset-${Date.now()}`,
      name: file.name,
      type: file.name.endsWith('.xlsx') || file.name.endsWith('.csv') ? 'table' : 'document',
      note: '',
      sizeText
    })
  }
  input.value = ''
}

function fixAllTyposAtOnce() {
  let fixed = 0
  store.turns.forEach((turn) => {
    turn.tokens.forEach((tk) => {
      if (tk.suspectedTypo && !tk.suspectedTypo.resolved) {
        tk.text = tk.suspectedTypo.suggested
        tk.suspectedTypo.resolved = true
        fixed++
      }
    })
  })
  activeTypo.value = null
  if (fixed > 0) store.notify(`已修正 ${fixed} 处误听`)
}

onBeforeUnmount(() => {
  if (simTimer) window.clearInterval(simTimer)
  store.isPlayingAudio = false
})
</script>

<template>
  <div class="mx-auto flex h-[calc(100vh-5.75rem)] max-w-[1600px] flex-col px-4 py-4">
    <!-- Clean Header (No paraphrasing subtitle) -->
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2.5">
        <h2 class="text-base font-bold text-slate-900">转写校准</h2>
        <span class="text-xs text-slate-400">{{ store.audioFileName }}</span>
        <InfoTooltip
          align="left"
          text="点击逐字稿中任意词语可同步定位音频；点击发言人可全稿改名并标注角色。"
        />
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="store.suspectedTypoCount > 0"
          class="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          @click="fixAllTyposAtOnce"
        >
          修正全部误听 ({{ store.suspectedTypoCount }})
        </button>
        <button
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          @click="store.currentStep = 3"
        >
          生成会议纪要
          <ArrowRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <!-- Split Workbench -->
    <div class="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
      <!-- LEFT: Audio + Word-Sync Turns -->
      <div class="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-7">
        <!-- Audio Controls & Speaker Strip -->
        <div class="border-b border-slate-100 px-4 py-3">
          <audio
            v-if="store.audioObjectUrl"
            ref="audioEl"
            :src="store.audioObjectUrl"
            class="hidden"
            @timeupdate="store.playbackTimeSec = audioEl?.currentTime || 0"
            @ended="store.isPlayingAudio = false"
          />
          <div class="flex items-center gap-2.5">
            <button
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white hover:bg-slate-800"
              @click="togglePlay"
            >
              <Pause v-if="store.isPlayingAudio" class="h-3.5 w-3.5" />
              <Play v-else class="ml-0.5 h-3.5 w-3.5" />
            </button>
            <button
              class="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              title="快退 5 秒"
              @click="seekTo(store.playbackTimeSec - 5)"
            >
              <RotateCcw class="h-3.5 w-3.5" />
            </button>
            <button
              class="rounded-md p-1 text-slate-500 hover:bg-slate-100"
              title="快进 5 秒"
              @click="seekTo(store.playbackTimeSec + 5)"
            >
              <RotateCw class="h-3.5 w-3.5" />
            </button>

            <div class="flex flex-1 items-center gap-2">
              <span class="w-10 font-mono text-[11px] font-semibold text-slate-700">
                {{ formatSec(store.playbackTimeSec) }}
              </span>
              <input
                type="range"
                :min="0"
                :max="store.audioDurationSec"
                step="0.5"
                :value="store.playbackTimeSec"
                class="h-1.5 flex-1 cursor-pointer accent-slate-900"
                @input="seekTo(Number(($event.target as HTMLInputElement).value))"
              />
              <span class="w-10 font-mono text-[11px] text-slate-400">
                {{ formatSec(store.audioDurationSec) }}
              </span>
            </div>

            <button
              class="rounded-md border border-slate-200 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 hover:bg-slate-50"
              @click="cycleRate"
            >
              {{ playbackRate }}x
            </button>
          </div>

          <!-- Speakers & Filter -->
          <div class="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-xs font-medium text-slate-500">发言人</span>
              <InfoTooltip
                align="left"
                text="标注为「决策者」的发言将在后续提炼 PPT 结论时获得更高权重。"
              />
              <button
                v-for="sp in store.speakers"
                :key="sp.id"
                class="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition"
                :class="
                  editingSpeakerId === sp.id
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                "
                @click="openInlineSpeakerEdit(sp)"
              >
                <span class="font-medium">{{ sp.name }}</span>
                <span
                  class="text-[11px]"
                  :class="editingSpeakerId === sp.id ? 'text-slate-300' : 'text-slate-400'"
                >
                  {{ sp.role }}
                </span>
              </button>
            </div>

            <div class="flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                class="rounded-md px-2 py-1 font-medium transition"
                :class="filterMode === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'"
                @click="filterMode = 'all'"
              >
                全部
              </button>
              <button
                class="rounded-md px-2 py-1 font-medium transition"
                :class="
                  filterMode === 'typo'
                    ? 'bg-white text-amber-800 shadow-2xs'
                    : store.suspectedTypoCount > 0
                      ? 'text-amber-700'
                      : 'text-slate-500'
                "
                @click="filterMode = 'typo'"
              >
                误听<span v-if="store.suspectedTypoCount > 0" class="ml-0.5">({{ store.suspectedTypoCount }})</span>
              </button>
              <button
                class="rounded-md px-2 py-1 font-medium transition"
                :class="filterMode === 'bookmark' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500'"
                @click="filterMode = 'bookmark'"
              >
                重点
              </button>
            </div>
          </div>

          <!-- Inline Speaker Rename Bar (Replaces nested modal!) -->
          <div
            v-if="editingSpeakerId"
            class="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
          >
            <div class="flex flex-wrap items-center gap-2">
              <input
                v-model="editSpeakerName"
                type="text"
                class="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                @keyup.enter="saveSpeakerEdit"
              />
              <div class="flex flex-wrap gap-1">
                <button
                  v-for="r in ROLES"
                  :key="r"
                  class="rounded-md px-2 py-1 text-[11px] font-medium transition"
                  :class="
                    editSpeakerRole === r
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  "
                  @click="editSpeakerRole = r"
                >
                  {{ r }}
                </button>
              </div>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                class="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                @click="saveSpeakerEdit"
              >
                <Check class="h-3 w-3" /> 保存
              </button>
              <button
                class="rounded-lg p-1 text-slate-400 hover:text-slate-700"
                @click="editingSpeakerId = null"
              >
                <X class="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <!-- Inline Typo Correction Strip -->
        <div
          v-if="activeTypo"
          class="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs"
        >
          <div class="flex items-center gap-2">
            <AlertTriangle class="h-3.5 w-3.5 shrink-0 text-amber-600" />
            <span class="text-amber-900">
              「<strong>{{ activeTypo.token.text }}</strong>」→
            </span>
            <input
              v-model="customTypoText"
              type="text"
              class="w-32 rounded-md border border-amber-300 bg-white px-2 py-1 text-xs font-semibold text-slate-900 focus:border-slate-900 focus:outline-none"
              @keyup.enter="applyTypoFix(true)"
            />
          </div>
          <div class="flex items-center gap-1.5">
            <button
              class="rounded-md border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-medium text-amber-900 hover:bg-amber-100"
              @click="applyTypoFix(false)"
            >
              仅替换此处
            </button>
            <button
              class="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
              @click="applyTypoFix(true)"
            >
              替换全部 ({{ countOccurrences(activeTypo.token.text) }})
            </button>
            <button
              class="p-1 text-amber-700/70 hover:text-amber-900"
              @click="activeTypo = null"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <!-- Transcript Turns -->
        <div class="flex-1 space-y-2.5 overflow-y-auto p-4">
          <!-- Empty state when filter yields 0 -->
          <div
            v-if="filteredTurns.length === 0"
            class="flex h-full flex-col items-center justify-center gap-3 py-12 text-center"
          >
            <p class="text-xs text-slate-400">没有匹配的转写片段</p>
            <button
              class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              @click="filterMode = 'all'"
            >
              查看全部
            </button>
          </div>

          <div
            v-for="turn in filteredTurns"
            :key="turn.id"
            class="rounded-xl border p-3.5 transition"
            :class="
              store.playbackTimeSec >= turn.startSec && store.playbackTimeSec <= turn.endSec
                ? 'border-slate-900 bg-slate-50/70'
                : 'border-slate-100 bg-white hover:border-slate-200'
            "
          >
            <div class="mb-2 flex items-center justify-between">
              <div class="flex items-center gap-2">
                <button
                  class="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-[11px] font-semibold text-white"
                  @click="openInlineSpeakerEdit(getSpeaker(turn.speakerId))"
                >
                  {{ getSpeaker(turn.speakerId).avatarText }}
                </button>
                <button
                  class="text-xs font-semibold text-slate-900 hover:underline"
                  @click="openInlineSpeakerEdit(getSpeaker(turn.speakerId))"
                >
                  {{ getSpeaker(turn.speakerId).name }}
                </button>
                <span class="text-[11px] text-slate-400">{{ getSpeaker(turn.speakerId).role }}</span>
                <button
                  class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  @click="seekTo(turn.startSec)"
                >
                  <Headphones class="h-3 w-3" />
                  {{ formatSec(turn.startSec) }}
                </button>
              </div>
              <button
                class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium transition"
                :class="
                  turn.bookmarked
                    ? 'bg-amber-100 text-amber-800'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
                "
                @click="turn.bookmarked = !turn.bookmarked"
              >
                <Flag class="h-3 w-3" />
                {{ turn.bookmarked ? '已标记' : '标记重点' }}
              </button>
            </div>

            <p class="text-[13.5px] leading-7 text-slate-800">
              <span
                v-for="tk in turn.tokens"
                :key="tk.id"
                class="cursor-pointer rounded px-0.5 transition"
                :class="[
                  tk.suspectedTypo && !tk.suspectedTypo.resolved ? 'asr-typo font-medium' : '',
                  store.playbackTimeSec >= tk.startSec && store.playbackTimeSec < tk.endSec
                    ? 'bg-slate-900 text-white'
                    : 'hover:bg-slate-100'
                ]"
                @click="onTokenClick(turn.id, tk)"
              >{{ tk.text }}</span>
            </p>

            <div
              v-if="turn.bookmarkNote"
              class="mt-2 text-[11px] font-medium text-amber-800"
            >
              批注：{{ turn.bookmarkNote }}
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: Uncertain Info & Supplemental Materials -->
      <div class="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5">
        <div class="flex border-b border-slate-100 px-3 pt-2">
          <button
            class="flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition"
            :class="
              rightTab === 'uncertain'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            "
            @click="rightTab = 'uncertain'"
          >
            存疑信息
            <span
              v-if="store.pendingUncertainCount > 0"
              class="rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white"
            >
              {{ store.pendingUncertainCount }}
            </span>
          </button>
          <button
            class="flex items-center gap-1.5 border-b-2 px-3 pb-2.5 text-xs font-semibold transition"
            :class="
              rightTab === 'context'
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            "
            @click="rightTab = 'context'"
          >
            补充素材
            <span v-if="store.supplementalAssets.length > 0" class="text-[11px] text-slate-400">
              {{ store.supplementalAssets.length }}
            </span>
          </button>
        </div>

        <!-- Tab 1: Uncertain Items (Whole Card Clickable to Jump Audio) -->
        <div v-if="rightTab === 'uncertain'" class="flex-1 space-y-3 overflow-y-auto p-4">
          <div
            v-for="item in store.uncertainItems"
            :key="item.id"
            class="cursor-pointer rounded-xl border p-3.5 transition"
            :class="
              item.status === 'resolved'
                ? 'border-slate-200 bg-slate-50/70'
                : item.status === 'ignored'
                  ? 'border-slate-100 bg-slate-50/40 opacity-55'
                  : 'border-amber-200 bg-amber-50/35 hover:border-amber-300'
            "
            @click="seekTo(item.timestampSec)"
          >
            <div class="mb-1.5 flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5">
                <!-- Alert pill ONLY when pending abnormal -->
                <span
                  v-if="item.status === 'pending'"
                  class="rounded px-1.5 py-0.5 text-[10px] font-bold"
                  :class="
                    item.type === 'decision_conflict'
                      ? 'bg-rose-100 text-rose-700'
                      : 'bg-amber-100 text-amber-800'
                  "
                >
                  {{
                    item.type === 'decision_conflict'
                      ? '结论冲突'
                      : item.type === 'ambiguous_data'
                        ? '模糊数据'
                        : '缺失信息'
                  }}
                </span>
                <span v-else class="text-[11px] font-medium text-slate-500">
                  {{ item.status === 'resolved' ? '已确认' : '已忽略' }}
                </span>

                <span class="font-mono text-[11px] text-slate-400">
                  {{ formatSec(item.timestampSec) }}
                </span>
                <button
                  v-if="item.secondaryTimestampSec"
                  class="rounded px-1 font-mono text-[11px] text-slate-500 hover:bg-slate-200/70"
                  @click.stop="seekTo(item.secondaryTimestampSec)"
                >
                  vs {{ formatSec(item.secondaryTimestampSec) }}
                </button>
              </div>
            </div>

            <div class="text-xs font-semibold text-slate-900">{{ item.title }}</div>

            <!-- Option Chips -->
            <div v-if="item.options?.length" class="mt-2.5 flex flex-wrap gap-1.5">
              <button
                v-for="opt in item.options"
                :key="opt"
                class="rounded-lg border px-2.5 py-1 text-left text-[11px] font-medium transition"
                :class="
                  item.resolvedValue === opt && item.status === 'resolved'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                "
                @click.stop="store.resolveUncertain(item.id, opt, 'resolved')"
              >
                {{ opt }}
              </button>
            </div>

            <!-- Custom Resolution -->
            <div class="mt-2.5 flex items-center gap-1.5" @click.stop>
              <input
                v-model="customResolutions[item.id]"
                type="text"
                placeholder="输入确定内容"
                class="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] focus:border-slate-900 focus:outline-none"
                @keyup.enter="
                  customResolutions[item.id] &&
                    store.resolveUncertain(item.id, customResolutions[item.id], 'resolved')
                "
              />
              <button
                class="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
                @click="
                  customResolutions[item.id] &&
                    store.resolveUncertain(item.id, customResolutions[item.id], 'resolved')
                "
              >
                采用
              </button>
              <button
                class="rounded-lg px-2 py-1 text-[11px] text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                @click="store.resolveUncertain(item.id, '', 'ignored')"
              >
                跳过
              </button>
            </div>
          </div>
        </div>

        <!-- Tab 2: Context & Supplemental Assets (No grey paragraphs; crisp empty state) -->
        <div v-else class="flex-1 space-y-5 overflow-y-auto p-4">
          <div>
            <div class="mb-2 flex items-center gap-1.5">
              <label class="text-xs font-semibold text-slate-800">补充背景</label>
              <InfoTooltip
                align="left"
                text="补充录音未提及但你掌握的背景（如汇报人、日期、受众诉求、脱敏口径）。"
              />
            </div>
            <textarea
              v-model="store.userExtraContext"
              rows="5"
              placeholder="输入会议背景、汇报对象或额外结论"
              class="w-full rounded-xl border border-slate-200 p-3 text-xs leading-relaxed text-slate-800 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <div class="flex items-center gap-1.5">
                <label class="text-xs font-semibold text-slate-800">图表与文档</label>
                <InfoTooltip
                  align="left"
                  text="上传真实架构图、实验曲线或数据表，生成大纲和 PPT 时可直接引用。"
                />
              </div>
              <label
                v-if="store.supplementalAssets.length > 0"
                class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Upload class="h-3 w-3" />
                上传素材
                <input
                  type="file"
                  accept="image/*,.pdf,.docx,.xlsx,.csv"
                  class="hidden"
                  @change="onAssetUpload"
                />
              </label>
            </div>

            <!-- Empty state: 1 sentence + 1 action button -->
            <div
              v-if="store.supplementalAssets.length === 0"
              class="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 py-8 text-center"
            >
              <p class="text-xs text-slate-400">暂无补充素材</p>
              <label
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                <Upload class="h-3.5 w-3.5" />
                上传素材
                <input
                  type="file"
                  accept="image/*,.pdf,.docx,.xlsx,.csv"
                  class="hidden"
                  @change="onAssetUpload"
                />
              </label>
            </div>

            <div v-else class="space-y-2">
              <div
                v-for="asset in store.supplementalAssets"
                :key="asset.id"
                class="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5"
              >
                <img
                  v-if="asset.dataUrl"
                  :src="asset.dataUrl"
                  class="h-10 w-14 rounded-lg border border-slate-200 object-cover"
                />
                <div
                  v-else
                  class="flex h-10 w-14 items-center justify-center rounded-lg bg-slate-100 text-slate-600"
                >
                  <FileImage v-if="asset.type === 'image'" class="h-4 w-4" />
                  <FileText v-else class="h-4 w-4" />
                </div>
                <div class="min-w-0 flex-1">
                  <div class="truncate text-xs font-semibold text-slate-800">{{ asset.name }}</div>
                  <input
                    v-model="asset.note"
                    type="text"
                    placeholder="添加用途备注"
                    class="mt-1 w-full rounded border border-transparent bg-slate-50 px-1.5 py-0.5 text-[11px] text-slate-600 focus:border-slate-300 focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  class="p-1 text-slate-400 hover:text-rose-600"
                  @click="store.removeSupplementalAsset(asset.id)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

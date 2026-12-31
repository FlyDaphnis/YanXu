<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import {
  ArrowRight,
  FileAudio,
  Flag,
  Mic,
  Monitor,
  Pause,
  Play,
  Plus,
  Square,
  Upload,
  X
} from 'lucide-vue-next'
import ContentSkeleton from '@/components/ContentSkeleton.vue'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { MEETING_PRESETS } from '@/data/presets'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { TranscriptTurn } from '@/types'

const store = useWorkflowStore()

const activeTab = ref<'import' | 'live'>('import')
const newHotword = ref('')
const showHotwords = ref(false)
const isDraggingFile = ref(false)
const isTranscribing = ref(false)
const uploadingFileName = ref('')

// Live Recording State
const isRecording = ref(false)
const isPaused = ref(false)
const recordSec = ref(0)
const audioSourceMode = ref<'mic' | 'tab'>('mic')
const liveNote = ref('')
const liveLines = ref<{ id: string; sec: number; speaker: string; text: string; bookmarked?: boolean; note?: string }[]>([])

let mediaRecorder: MediaRecorder | null = null
let recordedChunks: Blob[] = []
let recordTimer: number | null = null
let streamMockTimer: number | null = null

const MOCK_LIVE_UTTERANCES = [
  { speaker: '发言人 1', text: '各位好，今天我们快速对齐一下本季度核心交付进展和下阶段风险。' },
  { speaker: '发言人 2', text: '目前上线后的自助拦截率已经从 42% 提到了 68%，人工响应缩短超过三成。' },
  { speaker: '发言人 3', text: '方向很好，Q1 我们不再重资产自研微调，直接采用轻量云端 API 加规则护栏方案。' },
  { speaker: '发言人 1', text: '收到，那我把 1 到 3 月的排期里程碑和待办负责人整理成汇报 PPT。' }
]

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

function addHotword() {
  const w = newHotword.value.trim()
  if (!w) return
  if (!store.hotwords.includes(w)) store.hotwords.push(w)
  newHotword.value = ''
}

function removeHotword(word: string) {
  store.hotwords = store.hotwords.filter((w) => w !== word)
}

function handleFileSelect(file: File) {
  uploadingFileName.value = file.name
  isTranscribing.value = true
  const url = URL.createObjectURL(file)

  window.setTimeout(() => {
    isTranscribing.value = false
    store.setCustomAudio(file.name, url, 180, 'import')
  }, 1100)
}

function onFileInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) handleFileSelect(file)
}

function onDropFile(e: DragEvent) {
  isDraggingFile.value = false
  const file = e.dataTransfer?.files?.[0]
  if (file) handleFileSelect(file)
}

async function startLiveRecording(simulated = false) {
  isRecording.value = true
  isPaused.value = false
  recordSec.value = 0
  liveLines.value = []
  recordedChunks = []

  if (!simulated && navigator.mediaDevices?.getUserMedia) {
    try {
      const stream =
        audioSourceMode.value === 'tab' && navigator.mediaDevices.getDisplayMedia
          ? await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true })
          : await navigator.mediaDevices.getUserMedia({ audio: true })
      mediaRecorder = new MediaRecorder(stream)
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) recordedChunks.push(ev.data)
      }
      mediaRecorder.start()
    } catch {
      store.notify('未获取麦克风权限，已切换为模拟实时转写')
    }
  }

  recordTimer = window.setInterval(() => {
    if (!isPaused.value) recordSec.value++
  }, 1000)

  let lineIdx = 0
  streamMockTimer = window.setInterval(() => {
    if (isPaused.value) return
    if (lineIdx < MOCK_LIVE_UTTERANCES.length) {
      const u = MOCK_LIVE_UTTERANCES[lineIdx]
      liveLines.value.push({
        id: `live-${Date.now()}-${lineIdx}`,
        sec: recordSec.value,
        speaker: u.speaker,
        text: u.text
      })
      lineIdx++
    }
  }, 2200)
}

function togglePause() {
  isPaused.value = !isPaused.value
  if (mediaRecorder) {
    if (isPaused.value && mediaRecorder.state === 'recording') mediaRecorder.pause()
    else if (!isPaused.value && mediaRecorder.state === 'paused') mediaRecorder.resume()
  }
}

function bookmarkLatestLine() {
  const last = liveLines.value[liveLines.value.length - 1]
  if (last) {
    last.bookmarked = true
    if (liveNote.value.trim()) {
      last.note = liveNote.value.trim()
      liveNote.value = ''
    }
    store.notify(`已在 ${formatSec(last.sec)} 标记重点`)
  }
}

function finishLiveRecording() {
  if (recordTimer) window.clearInterval(recordTimer)
  if (streamMockTimer) window.clearInterval(streamMockTimer)
  isRecording.value = false
  isPaused.value = false

  let audioUrl: string | null = null
  if (mediaRecorder && mediaRecorder.state !== 'inactive') {
    mediaRecorder.stop()
    mediaRecorder.stream.getTracks().forEach((t) => t.stop())
    if (recordedChunks.length > 0) {
      audioUrl = URL.createObjectURL(new Blob(recordedChunks, { type: 'audio/webm' }))
    }
  }

  let customTurns: TranscriptTurn[] | undefined
  if (liveLines.value.length >= 2) {
    const firstSp = store.speakers[0]?.id || 'sp-1'
    customTurns = store.turns.map((t, i) => ({
      ...t,
      bookmarked: liveLines.value[i]?.bookmarked ?? t.bookmarked,
      bookmarkNote: liveLines.value[i]?.note ?? t.bookmarkNote,
      speakerId: t.speakerId || firstSp
    }))
  }

  store.setCustomAudio(
    `实时会议录音_${new Date().toISOString().slice(0, 10)}.webm`,
    audioUrl,
    Math.max(recordSec.value, 180),
    'live',
    customTurns
  )
}

onBeforeUnmount(() => {
  if (recordTimer) window.clearInterval(recordTimer)
  if (streamMockTimer) window.clearInterval(streamMockTimer)
})
</script>

<template>
  <div class="mx-auto max-w-4xl px-4 py-10">
    <!-- Clean Title (No redundant pill, no paraphrasing subtitle) -->
    <div class="mb-7 text-center">
      <h1 class="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        从会议录音生成可编辑 PPT
      </h1>
    </div>

    <!-- Mode Switch -->
    <div class="mx-auto mb-5 flex max-w-xs rounded-xl border border-slate-200 bg-white p-1">
      <button
        class="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition"
        :class="
          activeTab === 'import'
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:text-slate-900'
        "
        @click="activeTab = 'import'"
      >
        <FileAudio class="h-3.5 w-3.5" />
        导入文件
      </button>
      <button
        class="flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition"
        :class="
          activeTab === 'live'
            ? 'bg-slate-900 text-white'
            : 'text-slate-600 hover:text-slate-900'
        "
        @click="activeTab = 'live'"
      >
        <Mic class="h-3.5 w-3.5" />
        实时录音
      </button>
    </div>

    <!-- Content-Matched Skeleton During Audio Transcription -->
    <div v-if="isTranscribing" class="space-y-3">
      <div class="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>正在转写：{{ uploadingFileName }}</span>
        <span>发言人分离与时间戳对齐中</span>
      </div>
      <ContentSkeleton variant="transcript" />
    </div>

    <!-- Tab 1: Import Audio File -->
    <div
      v-else-if="activeTab === 'import'"
      class="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
    >
      <label
        class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-11 text-center transition"
        :class="
          isDraggingFile
            ? 'border-slate-900 bg-slate-50'
            : 'border-slate-200 bg-slate-50/50 hover:border-slate-400 hover:bg-slate-50'
        "
        @dragover.prevent="isDraggingFile = true"
        @dragleave.prevent="isDraggingFile = false"
        @drop.prevent="onDropFile"
      >
        <input
          type="file"
          accept="audio/*,video/*,.mp3,.m4a,.wav,.mp4,.webm"
          class="hidden"
          @change="onFileInputChange"
        />
        <div class="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700">
          <Upload class="h-5 w-5" />
        </div>
        <div class="text-sm font-semibold text-slate-900">上传音视频文件</div>
        <div class="mt-1 text-xs text-slate-400">MP3 / M4A / WAV / MP4 / WebM</div>
      </label>

      <!-- Demo Presets (Whole Row Clickable) -->
      <div>
        <div class="mb-2.5 text-xs font-semibold text-slate-500">示例会议</div>
        <div class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
          <button
            v-for="preset in MEETING_PRESETS"
            :key="preset.id"
            class="group flex w-full items-center justify-between gap-4 bg-white px-4 py-3.5 text-left transition hover:bg-slate-50"
            @click="store.loadPreset(preset.id, 2)"
          >
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-2">
                <span class="truncate text-sm font-semibold text-slate-900">{{ preset.name }}</span>
                <span class="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {{ preset.badge }}
                </span>
              </div>
              <div class="mt-0.5 truncate text-xs text-slate-400">{{ preset.fileName }}</div>
            </div>

            <div class="flex shrink-0 items-center gap-3">
              <div class="hidden -space-x-1.5 sm:flex">
                <span
                  v-for="sp in preset.speakers"
                  :key="sp.id"
                  class="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-[10px] font-semibold text-white"
                  :title="sp.name"
                >
                  {{ sp.avatarText }}
                </span>
              </div>
              <span class="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 group-hover:text-slate-900">
                打开
                <ArrowRight class="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </div>
          </button>
        </div>
      </div>
    </div>

    <!-- Tab 2: Live Recording -->
    <div v-else class="rounded-2xl border border-slate-200 bg-white p-6">
      <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <!-- Controls -->
        <div class="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4 lg:col-span-5">
          <div>
            <div class="mb-3 flex items-center justify-between">
              <span class="text-xs font-semibold text-slate-700">收音来源</span>
              <span
                v-if="isRecording"
                class="inline-flex items-center gap-1.5 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700"
              >
                <span class="h-1.5 w-1.5 rounded-full bg-rose-600" :class="!isPaused ? 'animate-pulse' : ''" />
                {{ isPaused ? '已暂停' : '录音中' }}
              </span>
            </div>

            <div class="mb-4 grid grid-cols-2 gap-2">
              <button
                class="flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition"
                :class="
                  audioSourceMode === 'mic'
                    ? 'border-slate-900 bg-white text-slate-900'
                    : 'border-slate-200 text-slate-500 hover:bg-white'
                "
                :disabled="isRecording"
                @click="audioSourceMode = 'mic'"
              >
                <Mic class="h-3.5 w-3.5" />
                麦克风
              </button>
              <button
                class="flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-medium transition"
                :class="
                  audioSourceMode === 'tab'
                    ? 'border-slate-900 bg-white text-slate-900'
                    : 'border-slate-200 text-slate-500 hover:bg-white'
                "
                :disabled="isRecording"
                @click="audioSourceMode = 'tab'"
              >
                <Monitor class="h-3.5 w-3.5" />
                标签页音频
              </button>
            </div>

            <div class="flex flex-col items-center rounded-xl border border-slate-200/80 bg-white py-6">
              <div class="font-mono text-3xl font-bold tracking-wider text-slate-900">
                {{ formatSec(recordSec) }}
              </div>
              <div class="mt-4 flex h-7 items-center gap-1">
                <span
                  v-for="bar in 18"
                  :key="bar"
                  class="w-1 rounded-full transition-all duration-150"
                  :class="isRecording && !isPaused ? 'bg-slate-900' : 'bg-slate-200'"
                  :style="{
                    height:
                      isRecording && !isPaused
                        ? `${6 + ((bar * 13 + recordSec * 7) % 22)}px`
                        : '5px'
                  }"
                />
              </div>
            </div>
          </div>

          <div class="mt-4 flex gap-2">
            <template v-if="!isRecording">
              <button
                class="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
                @click="startLiveRecording(false)"
              >
                <Mic class="h-3.5 w-3.5" />
                开始录音
              </button>
              <button
                class="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                @click="startLiveRecording(true)"
              >
                模拟演示
              </button>
            </template>
            <template v-else>
              <button
                class="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                @click="togglePause"
              >
                <Play v-if="isPaused" class="h-3.5 w-3.5" />
                <Pause v-else class="h-3.5 w-3.5" />
                {{ isPaused ? '继续录音' : '暂停' }}
              </button>
              <button
                class="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-700"
                @click="finishLiveRecording"
              >
                <Square class="h-3 w-3 fill-current" />
                结束并转写
              </button>
            </template>
          </div>
        </div>

        <!-- Live Transcript Feed -->
        <div class="flex flex-col rounded-xl border border-slate-200 bg-white lg:col-span-7">
          <div class="border-b border-slate-100 px-4 py-3 text-xs font-semibold text-slate-700">
            实时转写
          </div>

          <div class="h-64 flex-1 space-y-2.5 overflow-y-auto p-4">
            <!-- Empty state: 1 sentence + 1 action button -->
            <div
              v-if="liveLines.length === 0"
              class="flex h-full flex-col items-center justify-center gap-3 text-center"
            >
              <p class="text-xs text-slate-400">尚未开始录音</p>
              <button
                v-if="!isRecording"
                class="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                @click="startLiveRecording(true)"
              >
                开始模拟录音
              </button>
            </div>

            <div
              v-for="line in liveLines"
              :key="line.id"
              class="rounded-xl border p-3 text-xs"
              :class="
                line.bookmarked
                  ? 'border-amber-300 bg-amber-50/50'
                  : 'border-slate-100 bg-slate-50/60'
              "
            >
              <div class="mb-1 flex items-center justify-between">
                <span class="font-semibold text-slate-900">{{ line.speaker }}</span>
                <div class="flex items-center gap-2">
                  <span
                    v-if="line.bookmarked"
                    class="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                  >
                    重点
                  </span>
                  <span class="font-mono text-[11px] text-slate-400">{{ formatSec(line.sec) }}</span>
                </div>
              </div>
              <p class="leading-relaxed text-slate-700">{{ line.text }}</p>
              <p v-if="line.note" class="mt-1 text-[11px] font-medium text-amber-800">
                批注：{{ line.note }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 border-t border-slate-100 p-3">
            <input
              v-model="liveNote"
              type="text"
              placeholder="输入批注"
              class="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              @keyup.enter="bookmarkLatestLine"
            />
            <button
              class="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              :disabled="liveLines.length === 0"
              @click="bookmarkLatestLine"
            >
              <Flag class="h-3.5 w-3.5" />
              标记重点
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Collapsible Hotwords (Clean name + i tooltip, collapsed by default) -->
    <div class="mt-4 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div class="flex items-center justify-between">
        <button
          class="flex flex-1 items-center gap-2 text-left"
          @click="showHotwords = !showHotwords"
        >
          <span class="text-xs font-semibold text-slate-800">热词表</span>
          <InfoTooltip
            align="left"
            text="预先填入人名、项目代号或行业术语，降低云端语音转写的同音误听率。"
          />
          <span class="text-xs text-slate-400">{{ store.hotwords.length }} 个</span>
        </button>
        <button
          class="text-xs font-medium text-slate-500 hover:text-slate-800"
          @click="showHotwords = !showHotwords"
        >
          {{ showHotwords ? '收起' : '展开' }}
        </button>
      </div>

      <div v-if="showHotwords" class="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
        <span
          v-for="word in store.hotwords"
          :key="word"
          class="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
        >
          {{ word }}
          <button class="text-slate-400 hover:text-slate-700" @click="removeHotword(word)">
            <X class="h-3 w-3" />
          </button>
        </span>
        <div class="flex items-center gap-1">
          <input
            v-model="newHotword"
            type="text"
            placeholder="添加热词"
            class="w-32 rounded-md border border-slate-200 px-2.5 py-0.5 text-xs focus:border-slate-900 focus:outline-none"
            @keyup.enter="addHotword"
          />
          <button
            class="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50"
            @click="addHotword"
          >
            <Plus class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

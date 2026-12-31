<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCode2,
  FileText,
  Link2,
  Play,
  Printer,
  StickyNote,
  X
} from 'lucide-vue-next'
import SlideCanvasRenderer from '@/components/SlideCanvasRenderer.vue'
import { exportSlidesToPptx } from '@/services/pptxExporter'
import { useWorkflowStore } from '@/stores/useWorkflowStore'

const store = useWorkflowStore()

const isExportingPptx = ref(false)
const lastExportedFile = ref<string | null>(null)
const isPresenting = ref(false)
const presentIdx = ref(0)
const showPresentNotes = ref(true)

async function handleExportPptx() {
  isExportingPptx.value = true
  try {
    const fileName = await exportSlidesToPptx(
      store.deckTitle,
      store.slides,
      store.activeTheme,
      store.activeMaster,
      store.supplementalAssets
    )
    lastExportedFile.value = fileName
    store.notify(`已下载 ${fileName}`)
  } catch (err) {
    console.error(err)
    store.notify('导出失败，请重试')
  } finally {
    isExportingPptx.value = false
  }
}

function downloadMinutesMd() {
  const m = store.minutes
  const md = [
    `# ${m.title}`,
    '',
    `> ${m.summary}`,
    '',
    ...m.sections.flatMap((s) => [`## ${s.heading}`, ...s.points.map((p) => `- ${p.text}`), '']),
    '## 行动项',
    ...m.actionItems.map((a) => `- [${a.priority}] ${a.task} | 负责人：${a.owner} | DDL：${a.ddl}`)
  ].join('\n')

  triggerDownload(md, `${store.deckTitle}_会议纪要.md`, 'text/markdown;charset=utf-8')
  store.notify('已导出会议纪要')
}

function downloadProjectJson() {
  const payload = {
    deckTitle: store.deckTitle,
    theme: store.activeTheme.name,
    masterTemplate: store.activeMaster?.fileName || null,
    slides: store.slides,
    minutes: store.minutes
  }
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${store.deckTitle}_SlideIR.json`,
    'application/json;charset=utf-8'
  )
  store.notify('已导出 Slide IR JSON')
}

function triggerDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function handlePrintPdf() {
  window.print()
}

async function copyShareLink() {
  const url = `${window.location.origin}/share/deck-${Date.now().toString(36)}`
  try {
    await navigator.clipboard.writeText(url)
  } catch {
    // ignore
  }
  store.notify(`已复制分享链接：${url}`)
}

function openPresentAt(idx = 0) {
  presentIdx.value = idx
  isPresenting.value = true
}

function onKeydown(e: KeyboardEvent) {
  if (!isPresenting.value) return
  if (e.key === 'Escape') isPresenting.value = false
  else if (e.key === 'ArrowRight' || e.key === ' ') {
    presentIdx.value = Math.min(store.slides.length - 1, presentIdx.value + 1)
  } else if (e.key === 'ArrowLeft') {
    presentIdx.value = Math.max(0, presentIdx.value - 1)
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-7">
    <!-- Clean Header -->
    <div class="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <h2 class="text-xl font-bold text-slate-900">演示与导出</h2>
        <span class="text-xs text-slate-400">
          {{ store.slides.length }} 页 ·
          {{ store.activeMaster ? store.activeMaster.brandName : store.activeTheme.name }}
        </span>
      </div>
      <div class="flex items-center gap-2">
        <button
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          @click="store.currentStep = 6"
        >
          <ArrowLeft class="h-3.5 w-3.5" /> 返回编辑
        </button>
        <button
          class="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          @click="openPresentAt(0)"
        >
          <Play class="h-3.5 w-3.5" /> 全屏演示
        </button>
      </div>
    </div>

    <!-- Clean Export Action Bar -->
    <div class="no-print mb-7 grid grid-cols-1 gap-3 lg:grid-cols-12">
      <div class="flex items-center justify-between gap-4 rounded-2xl bg-slate-900 px-6 py-5 text-white lg:col-span-6">
        <div>
          <div class="text-base font-bold">PowerPoint (.pptx)</div>
          <div class="mt-1 text-xs text-slate-400">含原生可编辑组件与演讲备注</div>
        </div>
        <button
          class="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
          :disabled="isExportingPptx"
          @click="handleExportPptx"
        >
          <Check v-if="lastExportedFile && !isExportingPptx" class="h-4 w-4 text-emerald-600" />
          <Download v-else class="h-4 w-4" />
          {{ isExportingPptx ? '正在导出...' : '下载 .pptx' }}
        </button>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
        <button
          class="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400"
          @click="handlePrintPdf"
        >
          <Printer class="h-4 w-4 text-slate-700" />
          <span class="mt-4 text-xs font-semibold text-slate-900">导出 PDF</span>
        </button>

        <button
          class="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400"
          @click="downloadMinutesMd"
        >
          <FileText class="h-4 w-4 text-slate-700" />
          <span class="mt-4 text-xs font-semibold text-slate-900">下载纪要</span>
        </button>

        <button
          class="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400"
          @click="downloadProjectJson"
        >
          <FileCode2 class="h-4 w-4 text-slate-700" />
          <span class="mt-4 text-xs font-semibold text-slate-900">导出 JSON</span>
        </button>

        <button
          class="flex flex-col items-start justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-400"
          @click="copyShareLink"
        >
          <Link2 class="h-4 w-4 text-slate-700" />
          <span class="mt-4 text-xs font-semibold text-slate-900">复制链接</span>
        </button>
      </div>
    </div>

    <!-- Slides Grid -->
    <div>
      <h3 class="no-print mb-3 text-xs font-bold text-slate-600">幻灯片</h3>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="(slide, idx) in store.slides"
          :key="slide.id"
          class="group overflow-hidden rounded-2xl border border-slate-200 bg-white p-2.5 text-left transition hover:border-slate-400 hover:shadow-sm"
          @click="openPresentAt(idx)"
        >
          <SlideCanvasRenderer
            :slide="slide"
            :slide-index="idx"
            :total-slides="store.slides.length"
            :interactive="false"
          />
          <div class="mt-2 flex items-center justify-between px-1">
            <span class="truncate text-xs font-medium text-slate-700">
              {{ idx + 1 }}. {{ slide.title }}
            </span>
            <Play class="h-3 w-3 shrink-0 text-slate-400 opacity-0 transition group-hover:opacity-100" />
          </div>
        </button>
      </div>
    </div>

    <!-- Full-Screen Presentation -->
    <div
      v-if="isPresenting"
      class="fixed inset-0 z-50 flex flex-col bg-slate-950 text-white"
    >
      <div class="flex items-center justify-between px-5 py-3 text-xs text-slate-300">
        <span class="font-medium">{{ store.deckTitle }} · {{ presentIdx + 1 }} / {{ store.slides.length }}</span>
        <div class="flex items-center gap-2">
          <button
            class="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 hover:bg-slate-700"
            @click="showPresentNotes = !showPresentNotes"
          >
            <StickyNote class="h-3.5 w-3.5" />
            {{ showPresentNotes ? '隐藏备注' : '显示备注' }}
          </button>
          <button
            class="rounded-lg bg-slate-800 p-1.5 hover:bg-slate-700"
            @click="isPresenting = false"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>

      <div class="flex min-h-0 flex-1 items-center justify-center px-6">
        <button
          class="mr-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 disabled:opacity-25"
          :disabled="presentIdx === 0"
          @click="presentIdx--"
        >
          <ChevronLeft class="h-6 w-6" />
        </button>

        <div class="w-full max-w-5xl">
          <SlideCanvasRenderer
            :slide="store.slides[presentIdx]"
            :slide-index="presentIdx"
            :total-slides="store.slides.length"
            :interactive="false"
          />
        </div>

        <button
          class="ml-4 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20 disabled:opacity-25"
          :disabled="presentIdx === store.slides.length - 1"
          @click="presentIdx++"
        >
          <ChevronRight class="h-6 w-6" />
        </button>
      </div>

      <div
        v-if="showPresentNotes"
        class="mx-auto mb-4 w-full max-w-4xl rounded-xl border border-slate-800 bg-slate-900 px-5 py-3 text-xs text-slate-300"
      >
        {{ store.slides[presentIdx]?.speakerNotes || '暂无演讲备注' }}
      </div>
    </div>
  </div>
</template>

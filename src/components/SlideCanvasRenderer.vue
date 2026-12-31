<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ArrowRight, Image as ImageIcon, Layers, Move, RotateCcw, TrendingDown, TrendingUp } from 'lucide-vue-next'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { FreeformBlock, SlideIR } from '@/types'

const props = withDefaults(
  defineProps<{
    slide: SlideIR
    slideIndex: number
    totalSlides: number
    thumbnail?: boolean
    interactive?: boolean
  }>(),
  {
    thumbnail: false,
    interactive: false
  }
)

const store = useWorkflowStore()
const outerRef = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)
const scale = ref(1)
let resizeObserver: ResizeObserver | null = null

// Drag state for PPTist Freeform Canvas preview mode
const selectedBlockId = ref<string | null>(null)
const dragging = ref<{
  block: FreeformBlock
  startX: number
  startY: number
  origX: number
  origY: number
} | null>(null)

const colors = computed(() => store.effectiveColors)
const master = computed(() => store.activeMaster)

const linkedImage = computed(() => {
  if (!props.slide.linkedAssetId) return null
  return store.supplementalAssets.find((a) => a.id === props.slide.linkedAssetId && a.dataUrl) || null
})

function updateScale() {
  if (!outerRef.value) return
  const w = outerRef.value.clientWidth
  if (w > 0) scale.value = w / 960
}

function checkOverflow() {
  if (props.thumbnail || !props.interactive || props.slide.editorMode === 'freeform') return
  nextTick(() => {
    const el = bodyRef.value
    if (!el) return
    const isOver = el.scrollHeight > el.clientHeight + 6
    store.setSlideOverflow(props.slide.id, isOver)
  })
}

watch(
  () => [
    props.slide.id,
    props.slide.title,
    props.slide.bullets.join('|'),
    props.slide.layoutVariant,
    props.slide.logicType,
    props.slide.editorMode
  ],
  checkOverflow,
  { deep: true }
)

onMounted(() => {
  updateScale()
  if (outerRef.value && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateScale)
    resizeObserver.observe(outerRef.value)
  }
  checkOverflow()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

function onBlockPointerDown(e: PointerEvent, block: FreeformBlock) {
  if (!props.interactive || props.thumbnail) return
  if ((e.target as HTMLElement).isContentEditable) return
  selectedBlockId.value = block.id
  dragging.value = {
    block,
    startX: e.clientX,
    startY: e.clientY,
    origX: block.x,
    origY: block.y
  }
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerUp)
}

function onPointerMove(e: PointerEvent) {
  if (!dragging.value || !outerRef.value) return
  const rect = outerRef.value.getBoundingClientRect()
  const dxPct = ((e.clientX - dragging.value.startX) / rect.width) * 100
  const dyPct = ((e.clientY - dragging.value.startY) / rect.height) * 100
  dragging.value.block.x = Math.max(2, Math.min(98 - dragging.value.block.w, Math.round(dragging.value.origX + dxPct)))
  dragging.value.block.y = Math.max(10, Math.min(96 - dragging.value.block.h, Math.round(dragging.value.origY + dyPct)))
}

function onPointerUp() {
  dragging.value = null
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
}

function bringBlockToFront(block: FreeformBlock) {
  const maxZ = Math.max(...(props.slide.freeformBlocks || []).map((b) => b.zIndex), 1)
  block.zIndex = maxZ + 1
}

function onTextBlur(field: 'title' | 'subtitle', e: Event) {
  const text = (e.target as HTMLElement).innerText.trim()
  if (field === 'title' && text) props.slide.title = text
  if (field === 'subtitle') props.slide.subtitle = text
}
</script>

<template>
  <!-- Responsive 16:9 Outer Shell scaling a canonical 960x540 slide canvas -->
  <div
    ref="outerRef"
    class="relative aspect-[16/9] w-full overflow-hidden select-none"
    :class="thumbnail ? 'rounded-lg border border-slate-200' : 'rounded-xl shadow-md ring-1 ring-slate-900/10'"
    :style="{ backgroundColor: colors.bg }"
  >
    <!-- Canonical 960 x 540 Stage -->
    <div
      class="absolute top-0 left-0 origin-top-left overflow-hidden"
      :class="!interactive ? 'pointer-events-none' : ''"
      :style="{
        width: '960px',
        height: '540px',
        transform: `scale(${scale})`,
        backgroundColor: colors.bg,
        color: colors.text,
        fontFamily: colors.fontBody
      }"
    >
      <!-- =========================================================== -->
      <!-- MODE B: PPTist Freeform Canvas Mode                         -->
      <!-- =========================================================== -->
      <template v-if="slide.editorMode === 'freeform'">
        <div
          class="pointer-events-none absolute inset-0 opacity-35"
          style="
            background-image: radial-gradient(#94a3b8 1px, transparent 1px);
            background-size: 20px 20px;
          "
        />

        <!-- Clean Non-overlapping Top Bar -->
        <div
          class="relative z-30 flex h-[38px] items-center justify-between px-5 text-[12px] font-semibold text-white"
          :style="{ backgroundColor: colors.primary }"
        >
          <div class="flex items-center gap-2">
            <Layers class="h-3.5 w-3.5" />
            <span>自由画布（PPTist 挂载位）</span>
          </div>
          <button
            v-if="interactive"
            class="inline-flex items-center gap-1 rounded-md bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
            @click="store.toggleSlideEditorMode(slide.id, 'smart')"
          >
            <RotateCcw class="h-3 w-3" /> 恢复智能版式
          </button>
        </div>

        <div
          v-for="block in slide.freeformBlocks || []"
          :key="block.id"
          class="group absolute flex flex-col rounded-lg border px-3.5 py-2.5 transition-shadow"
          :class="
            selectedBlockId === block.id
              ? 'border-slate-900 shadow-md ring-1 ring-slate-900'
              : 'border-dashed border-slate-300 hover:border-slate-500'
          "
          :style="{
            left: `${block.x}%`,
            top: `${block.y}%`,
            width: `${block.w}%`,
            height: `${block.h}%`,
            zIndex: block.zIndex,
            backgroundColor: block.kind === 'card' ? colors.surface : 'rgba(255,255,255,0.92)'
          }"
          @pointerdown="onBlockPointerDown($event, block)"
        >
          <div class="mb-1 flex shrink-0 cursor-move items-center justify-between text-[11px] text-slate-400">
            <span class="inline-flex items-center gap-1 font-medium text-slate-600">
              <Move class="h-3 w-3" /> {{ block.label }}
            </span>
            <div class="flex items-center gap-1.5 opacity-0 transition group-hover:opacity-100">
              <span class="font-mono text-[10px]">{{ block.x }}%, {{ block.y }}%</span>
              <button
                class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700 hover:bg-slate-200"
                @click.stop="bringBlockToFront(block)"
              >
                置顶
              </button>
            </div>
          </div>
          <div
            :contenteditable="interactive"
            class="min-h-0 flex-1 overflow-auto whitespace-pre-line outline-none"
            :class="block.kind === 'title' ? 'text-[20px] leading-snug font-extrabold' : 'text-[13px] leading-relaxed'"
            :style="{ color: block.kind === 'title' ? colors.primary : colors.text }"
            @blur="block.content = ($event.target as HTMLElement).innerText"
          >
            {{ block.content }}
          </div>
        </div>
      </template>

      <!-- =========================================================== -->
      <!-- MODE A: Smart Logic-Driven Card Mode (No Decorative Stripes)-->
      <!-- =========================================================== -->
      <template v-else>
        <!-- COVER SLIDE -->
        <div
          v-if="slide.logicType === 'cover'"
          class="relative flex h-full w-full flex-col justify-between px-[58px] py-[46px]"
        >
          <div class="absolute top-0 right-0 left-0 h-[6px]" :style="{ backgroundColor: colors.primary }" />

          <!-- Brand / Master Mark -->
          <div class="flex items-center gap-2.5">
            <img v-if="master?.logoDataUrl" :src="master.logoDataUrl" class="h-7 object-contain" />
            <span
              class="text-[12px] font-bold tracking-wider uppercase"
              :style="{ color: colors.accent }"
            >
              {{ master ? master.brandName : '言序 · YANXU' }}
            </span>
          </div>

          <!-- Title -->
          <div
            class="my-auto max-w-[820px]"
            :class="slide.layoutVariant === 'cover_center' ? 'mx-auto text-center' : 'text-left'"
          >
            <h1
              :contenteditable="interactive"
              class="text-[38px] leading-[1.28] font-extrabold tracking-tight outline-none focus:rounded focus:ring-2 focus:ring-slate-400/50"
              :style="{ color: colors.text }"
              @blur="onTextBlur('title', $event)"
            >
              {{ slide.title }}
            </h1>
            <p
              v-if="slide.subtitle"
              :contenteditable="interactive"
              class="mt-4 text-[17px] leading-relaxed outline-none"
              :style="{ color: colors.muted }"
              @blur="onTextBlur('subtitle', $event)"
            >
              {{ slide.subtitle }}
            </p>
          </div>

          <!-- Metadata -->
          <div
            class="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-slate-200/70 pt-4 text-[13px] font-medium"
            :class="slide.layoutVariant === 'cover_center' ? 'justify-center' : ''"
            :style="{ color: colors.muted }"
          >
            <span v-for="(b, i) in slide.bullets" :key="i">{{ b }}</span>
          </div>
        </div>

        <!-- CONTENT SLIDES -->
        <div v-else class="flex h-full w-full flex-col">
          <div class="h-[6px] w-full shrink-0" :style="{ backgroundColor: colors.primary }" />

          <!-- Header -->
          <div class="flex shrink-0 items-start justify-between gap-4 px-[44px] pt-[22px] pb-[12px]">
            <div class="min-w-0 flex-1">
              <h2
                :contenteditable="interactive"
                class="text-[22px] leading-[1.3] font-extrabold tracking-tight outline-none focus:rounded focus:ring-2 focus:ring-slate-400/50"
                :style="{ color: colors.text }"
                @blur="onTextBlur('title', $event)"
              >
                {{ slide.title }}
              </h2>
              <p
                v-if="slide.subtitle"
                :contenteditable="interactive"
                class="mt-1 text-[13px] leading-snug outline-none"
                :style="{ color: colors.muted }"
                @blur="onTextBlur('subtitle', $event)"
              >
                {{ slide.subtitle }}
              </p>
            </div>

            <div v-if="master" class="flex shrink-0 items-center pt-0.5">
              <img v-if="master.logoDataUrl" :src="master.logoDataUrl" class="h-6 object-contain" />
              <span
                v-else
                class="text-[11px] font-bold whitespace-nowrap"
                :style="{ color: colors.primary }"
              >
                {{ master.brandName }}
              </span>
            </div>
          </div>

          <!-- Body -->
          <div ref="bodyRef" class="min-h-0 flex-1 overflow-hidden px-[44px] py-[8px]">
            <!-- 1. METRICS -->
            <div
              v-if="slide.logicType === 'metrics' && slide.metrics?.length"
              class="flex h-full flex-col justify-between gap-3.5"
            >
              <div
                class="grid gap-3"
                :class="
                  slide.layoutVariant === 'metrics_grid'
                    ? 'h-full grid-cols-2'
                    : slide.metrics.length >= 4
                      ? 'grid-cols-4'
                      : 'grid-cols-3'
                "
              >
                <div
                  v-for="(m, i) in slide.metrics.slice(0, 4)"
                  :key="i"
                  class="flex flex-col justify-between rounded-xl border px-4 py-3"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}25`
                  }"
                >
                  <div class="text-[12px] font-semibold" :style="{ color: colors.muted }">
                    {{ m.label }}
                  </div>
                  <div
                    :contenteditable="interactive"
                    class="my-1 text-[30px] leading-none font-extrabold tracking-tight outline-none"
                    :style="{ color: colors.primary }"
                    @blur="m.value = ($event.target as HTMLElement).innerText.trim()"
                  >
                    {{ m.value }}
                  </div>
                  <div
                    v-if="m.delta"
                    class="inline-flex items-center gap-1 text-[11px] font-semibold"
                    :style="{ color: colors.accent }"
                  >
                    <TrendingUp v-if="m.trend === 'up'" class="h-3.5 w-3.5 shrink-0" />
                    <TrendingDown v-else-if="m.trend === 'down'" class="h-3.5 w-3.5 shrink-0" />
                    <span>{{ m.delta }}</span>
                  </div>
                </div>
              </div>

              <div
                v-if="slide.layoutVariant !== 'metrics_grid'"
                class="grid min-h-0 flex-1 grid-cols-12 gap-5 rounded-xl px-5 py-3.5"
                :style="{ backgroundColor: colors.surface }"
              >
                <div class="col-span-6 flex flex-col justify-center space-y-2.5">
                  <div v-for="(m, i) in slide.metrics.slice(0, 4)" :key="i" class="space-y-1">
                    <div class="flex justify-between text-[12px] font-semibold">
                      <span>{{ m.label }}</span>
                      <span :style="{ color: colors.primary }">{{ m.value }}</span>
                    </div>
                    <div class="h-[7px] overflow-hidden rounded-full bg-black/10">
                      <div
                        class="h-full rounded-full"
                        :style="{
                          width: `${m.barPercent || 70}%`,
                          backgroundColor: i % 2 === 0 ? colors.primary : colors.accent
                        }"
                      />
                    </div>
                  </div>
                </div>
                <div class="col-span-6 flex flex-col justify-center space-y-2.5 border-l border-black/10 pl-5">
                  <div
                    v-for="(b, idx) in slide.bullets.slice(0, 3)"
                    :key="idx"
                    :contenteditable="interactive"
                    class="text-[13px] leading-snug outline-none"
                    @blur="slide.bullets[idx] = ($event.target as HTMLElement).innerText.trim()"
                  >
                    • {{ b }}
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. COMPARISON / PROBLEM-SOLUTION -->
            <div
              v-else-if="slide.logicType === 'comparison' || slide.logicType === 'problem_solution'"
              class="h-full"
            >
              <div
                v-if="slide.layoutVariant === 'compare_matrix'"
                class="overflow-hidden rounded-xl border"
                :style="{ borderColor: `${colors.muted}30` }"
              >
                <table class="w-full text-left text-[13px]">
                  <thead>
                    <tr :style="{ backgroundColor: colors.primary, color: '#FFFFFF' }">
                      <th class="w-[116px] px-4 py-3 whitespace-nowrap">对比维度</th>
                      <th class="px-4 py-3">{{ slide.leftTitle || '现状 / 备选方案' }}</th>
                      <th class="px-4 py-3">{{ slide.rightTitle || '核心方案 / 拍板结论' }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200/70">
                    <tr
                      v-for="rowIdx in Math.max(slide.leftPoints?.length || 0, slide.rightPoints?.length || 0, 3)"
                      :key="rowIdx"
                      :style="{ backgroundColor: rowIdx % 2 === 0 ? colors.surface : colors.bg }"
                    >
                      <td class="px-4 py-3.5 font-bold whitespace-nowrap" :style="{ color: colors.primary }">
                        维度 0{{ rowIdx }}
                      </td>
                      <td class="px-4 py-3.5 leading-relaxed">{{ slide.leftPoints?.[rowIdx - 1] || '—' }}</td>
                      <td class="px-4 py-3.5 leading-relaxed font-semibold" :style="{ color: colors.accent }">
                        {{ slide.rightPoints?.[rowIdx - 1] || '—' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div v-else class="grid h-full grid-cols-11 items-stretch gap-2.5">
                <div
                  class="col-span-5 flex flex-col rounded-xl border px-5 py-4"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}30`
                  }"
                >
                  <div
                    class="mb-3 text-[15px] font-bold"
                    :style="{ color: colors.muted }"
                  >
                    {{ slide.leftTitle || '现状痛点 / 备选方案' }}
                  </div>
                  <ul class="space-y-3">
                    <li
                      v-for="(pt, i) in (slide.leftPoints?.length ? slide.leftPoints : slide.bullets).slice(0, 4)"
                      :key="i"
                      :contenteditable="interactive"
                      class="text-[13.5px] leading-relaxed outline-none"
                      @blur="
                        slide.leftPoints && (slide.leftPoints[i] = ($event.target as HTMLElement).innerText.trim())
                      "
                    >
                      • {{ pt }}
                    </li>
                  </ul>
                </div>

                <div class="col-span-1 flex items-center justify-center">
                  <div
                    class="flex h-8 w-8 items-center justify-center rounded-full text-white"
                    :style="{ backgroundColor: colors.accent }"
                  >
                    <ArrowRight class="h-4 w-4" />
                  </div>
                </div>

                <div
                  class="col-span-5 flex flex-col rounded-xl border-2 px-5 py-4"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: colors.primary
                  }"
                >
                  <div
                    class="mb-3 flex items-center justify-between gap-2 text-[15px] font-bold"
                    :style="{ color: colors.primary }"
                  >
                    <span class="truncate">{{ slide.rightTitle || '拍板方案 / 突破策略' }}</span>
                    <span
                      class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] text-white whitespace-nowrap"
                      :style="{ backgroundColor: colors.primary }"
                    >
                      采用
                    </span>
                  </div>
                  <ul class="space-y-3">
                    <li
                      v-for="(pt, i) in (slide.rightPoints?.length ? slide.rightPoints : slide.bullets).slice(0, 4)"
                      :key="i"
                      :contenteditable="interactive"
                      class="text-[13.5px] leading-relaxed font-medium outline-none"
                      @blur="
                        slide.rightPoints && (slide.rightPoints[i] = ($event.target as HTMLElement).innerText.trim())
                      "
                    >
                      ✓ {{ pt }}
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            <!-- 3. PROCESS / TIMELINE (Clean cards, NO left decorative stripe!) -->
            <div
              v-else-if="(slide.logicType === 'process' || slide.logicType === 'timeline') && slide.steps?.length"
              class="flex h-full flex-col justify-center"
            >
              <div
                v-if="slide.layoutVariant === 'process_ladder' || slide.layoutVariant === 'timeline_cards'"
                class="space-y-3"
              >
                <div
                  v-for="(st, i) in slide.steps.slice(0, 4)"
                  :key="i"
                  class="flex items-center gap-4 rounded-xl border px-5 py-3.5"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}25`
                  }"
                >
                  <div
                    class="shrink-0 rounded-lg px-3 py-1.5 text-[12px] font-bold text-white whitespace-nowrap"
                    :style="{ backgroundColor: colors.primary }"
                  >
                    {{ st.time || `0${i + 1}` }}
                  </div>
                  <div class="min-w-0 flex-1">
                    <div class="text-[15px] font-bold" :style="{ color: colors.text }">{{ st.label }}</div>
                    <div class="mt-0.5 text-[13px]" :style="{ color: colors.muted }">{{ st.detail }}</div>
                  </div>
                </div>
              </div>

              <div
                v-else
                class="relative grid h-full items-center gap-3.5"
                :style="{ gridTemplateColumns: `repeat(${Math.min(slide.steps.length, 4)}, minmax(0, 1fr))` }"
              >
                <div
                  v-if="slide.logicType === 'timeline'"
                  class="pointer-events-none absolute top-[54px] right-10 left-10 h-[2px]"
                  :style="{ backgroundColor: `${colors.accent}45` }"
                />
                <div
                  v-for="(st, i) in slide.steps.slice(0, 4)"
                  :key="i"
                  class="relative flex h-[88%] flex-col justify-between rounded-xl border p-4.5"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}28`
                  }"
                >
                  <div>
                    <span
                      class="mb-3 inline-block rounded-full px-3 py-0.5 text-[11px] font-bold text-white"
                      :style="{ backgroundColor: i % 2 === 0 ? colors.primary : colors.accent }"
                    >
                      {{ st.time || `STEP 0${i + 1}` }}
                    </span>
                    <div
                      :contenteditable="interactive"
                      class="text-[15px] leading-snug font-bold outline-none"
                      :style="{ color: colors.primary }"
                      @blur="st.label = ($event.target as HTMLElement).innerText.trim()"
                    >
                      {{ st.label }}
                    </div>
                    <p
                      :contenteditable="interactive"
                      class="mt-2.5 text-[13px] leading-relaxed outline-none"
                      :style="{ color: colors.text }"
                      @blur="st.detail = ($event.target as HTMLElement).innerText.trim()"
                    >
                      {{ st.detail }}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <!-- 4. ACTION ITEMS (Clean cards, NO left decorative stripe!) -->
            <div
              v-else-if="slide.logicType === 'action_items' && slide.actionRows?.length"
              class="h-full"
            >
              <div v-if="slide.layoutVariant === 'action_cards'" class="grid h-full grid-cols-2 gap-3.5">
                <div
                  v-for="row in slide.actionRows.slice(0, 4)"
                  :key="row.id"
                  class="flex flex-col justify-between rounded-xl border p-4.5"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}28`
                  }"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="text-[15px] font-bold">{{ row.task }}</div>
                    <span
                      v-if="row.priority === '高'"
                      class="shrink-0 rounded bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700"
                    >
                      高优
                    </span>
                  </div>
                  <div class="mt-3 flex items-center justify-between text-[13px]">
                    <span :style="{ color: colors.muted }">负责人：<strong>{{ row.owner }}</strong></span>
                    <span
                      class="rounded px-2.5 py-0.5 font-mono text-[12px] font-bold"
                      :class="row.ddl.includes('TBD') ? 'bg-rose-100 text-rose-700' : 'bg-white text-slate-700'"
                    >
                      {{ row.ddl }}
                    </span>
                  </div>
                </div>
              </div>

              <div
                v-else
                class="overflow-hidden rounded-xl border"
                :style="{ borderColor: `${colors.muted}30` }"
              >
                <table class="w-full text-left text-[13px]">
                  <thead>
                    <tr :style="{ backgroundColor: colors.primary, color: '#FFFFFF' }">
                      <th class="w-[86px] px-4 py-3 text-center whitespace-nowrap">优先级</th>
                      <th class="px-4 py-3">核心任务</th>
                      <th class="w-[120px] px-4 py-3 text-center whitespace-nowrap">负责人</th>
                      <th class="w-[155px] px-4 py-3 text-center whitespace-nowrap">截止日期</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-200/70">
                    <tr
                      v-for="(row, rIdx) in slide.actionRows"
                      :key="row.id"
                      :style="{ backgroundColor: rIdx % 2 === 1 ? colors.surface : colors.bg }"
                    >
                      <td class="px-4 py-3 text-center">
                        <span
                          class="rounded px-2 py-0.5 text-[11px] font-bold"
                          :class="
                            row.priority === '高'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          "
                        >
                          {{ row.priority }}
                        </span>
                      </td>
                      <td
                        :contenteditable="interactive"
                        class="px-4 py-3 font-medium outline-none"
                        @blur="row.task = ($event.target as HTMLElement).innerText.trim()"
                      >
                        {{ row.task }}
                      </td>
                      <td
                        :contenteditable="interactive"
                        class="px-4 py-3 text-center outline-none"
                        @blur="row.owner = ($event.target as HTMLElement).innerText.trim()"
                      >
                        {{ row.owner }}
                      </td>
                      <td
                        :contenteditable="interactive"
                        class="px-4 py-3 text-center font-mono font-bold outline-none"
                        :class="row.ddl.includes('TBD') ? 'text-rose-600' : ''"
                        :style="!row.ddl.includes('TBD') ? { color: colors.accent } : undefined"
                        @blur="row.ddl = ($event.target as HTMLElement).innerText.trim()"
                      >
                        {{ row.ddl }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <!-- 5. IMAGE + TEXT (Clickable Image Container linked to Reference Materials) -->
            <div
              v-else-if="slide.logicType === 'image_text'"
              class="grid h-full grid-cols-12 items-center gap-6"
            >
              <div
                class="group/img relative flex h-[90%] items-center justify-center overflow-hidden rounded-xl border"
                :class="slide.layoutVariant === 'img_right' ? 'order-2 col-span-6' : 'col-span-6'"
                :style="{ backgroundColor: colors.surface, borderColor: `${colors.muted}30` }"
              >
                <img
                  v-if="linkedImage?.dataUrl"
                  :src="linkedImage.dataUrl"
                  class="max-h-full max-w-full p-2 object-contain"
                />
                <div v-else class="flex flex-col items-center gap-2.5 p-5 text-center" :style="{ color: colors.muted }">
                  <ImageIcon class="h-7 w-7 opacity-45" />
                  <div class="text-[13px] font-medium">暂无配图</div>
                  <button
                    v-if="interactive"
                    class="rounded-lg bg-slate-900 px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-slate-800"
                    @click="store.openMaterialsDrawer(slide.id)"
                  >
                    选择参考图
                  </button>
                </div>

                <button
                  v-if="interactive && linkedImage?.dataUrl"
                  class="absolute right-3 bottom-3 rounded-lg bg-slate-900/85 px-3 py-1.5 text-[11px] font-semibold text-white opacity-0 transition group-hover/img:opacity-100 hover:bg-slate-900"
                  @click="store.openMaterialsDrawer(slide.id)"
                >
                  更换图片
                </button>
              </div>
              <div class="col-span-6 space-y-3">
                <div
                  v-for="(b, idx) in slide.bullets"
                  :key="idx"
                  class="rounded-xl border px-4 py-3.5"
                  :style="{ backgroundColor: colors.surface, borderColor: `${colors.muted}22` }"
                >
                  <div
                    :contenteditable="interactive"
                    class="text-[14px] leading-relaxed outline-none"
                    @blur="slide.bullets[idx] = ($event.target as HTMLElement).innerText.trim()"
                  >
                    {{ b }}
                  </div>
                </div>
              </div>
            </div>

            <!-- 6. KEY POINTS (Clean cards, NO top decorative stripe!) -->
            <div v-else class="h-full">
              <div
                v-if="slide.layoutVariant === 'points_split'"
                class="grid h-full grid-cols-12 items-center gap-6"
              >
                <div
                  class="col-span-4 flex h-[90%] flex-col justify-center rounded-2xl p-6 text-white"
                  :style="{ backgroundColor: colors.primary }"
                >
                  <div class="text-[12px] font-semibold opacity-75">核心观点</div>
                  <div class="mt-2.5 text-[20px] leading-snug font-extrabold">{{ slide.title }}</div>
                </div>
                <div class="col-span-8 space-y-3">
                  <div
                    v-for="(b, idx) in slide.bullets"
                    :key="idx"
                    class="flex items-start gap-3.5 rounded-xl border px-4 py-3.5"
                    :style="{ backgroundColor: colors.surface, borderColor: `${colors.muted}22` }"
                  >
                    <span
                      class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white"
                      :style="{ backgroundColor: colors.accent }"
                    >
                      {{ idx + 1 }}
                    </span>
                    <div
                      :contenteditable="interactive"
                      class="flex-1 text-[14px] leading-relaxed outline-none"
                      @blur="slide.bullets[idx] = ($event.target as HTMLElement).innerText.trim()"
                    >
                      {{ b }}
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-else
                class="grid h-full items-stretch gap-4"
                :style="{
                  gridTemplateColumns: `repeat(${Math.min(Math.max(slide.bullets.length, 1), 3)}, minmax(0, 1fr))`
                }"
              >
                <div
                  v-for="(b, idx) in slide.bullets.slice(0, 4)"
                  :key="idx"
                  class="flex flex-col justify-between rounded-xl border p-5"
                  :style="{
                    backgroundColor: colors.surface,
                    borderColor: `${colors.muted}28`
                  }"
                >
                  <div>
                    <div
                      class="mb-3 text-[20px] font-extrabold"
                      :style="{ color: colors.accent }"
                    >
                      0{{ idx + 1 }}
                    </div>
                    <div
                      :contenteditable="interactive"
                      class="text-[14px] leading-relaxed outline-none"
                      @blur="slide.bullets[idx] = ($event.target as HTMLElement).innerText.trim()"
                    >
                      {{ b }}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer -->
          <div
            class="flex shrink-0 items-center justify-between border-t px-[44px] py-[10px] text-[11px]"
            :style="{ borderColor: `${colors.muted}25`, color: colors.muted }"
          >
            <span class="truncate">
              {{ master ? master.footerText : '言序' }}
            </span>
            <span class="shrink-0 font-mono">{{ slideIndex + 1 }} / {{ totalSlides }}</span>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

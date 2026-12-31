<script setup lang="ts">
import { computed } from 'vue'
import { AlertTriangle, ArrowLeft, ArrowRight, Copy, Headphones } from 'lucide-vue-next'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { useWorkflowStore } from '@/stores/useWorkflowStore'

const store = useWorkflowStore()

const includedCount = computed(
  () => store.minutes.extractedTopics.filter((t) => t.included).length
)

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60)
    .toString()
    .padStart(2, '0')
  const s = Math.floor(sec % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

function jumpToAudio(sec: number) {
  store.playbackTimeSec = sec
  store.currentStep = 2
  store.notify(`已定位至 ${formatSec(sec)}`)
}

async function copyMinutesMarkdown() {
  const m = store.minutes
  const md = [
    `# ${m.title}`,
    '',
    `> ${m.summary}`,
    '',
    ...m.sections.flatMap((s) => [
      `## ${s.heading}`,
      ...s.points.map((p) => `- ${p.text} (${formatSec(p.timestampSec)})`),
      ''
    ]),
    '## 待办事项',
    ...m.actionItems.map((a) => `- [${a.priority}] ${a.task} — 负责人：${a.owner} | DDL：${a.ddl}`)
  ].join('\n')

  try {
    await navigator.clipboard.writeText(md)
    store.notify('已复制会议纪要')
  } catch {
    store.notify('已准备好会议纪要')
  }
}
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6">
    <!-- Clean Header -->
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-lg font-bold text-slate-900">会议纪要与原料</h2>
      <div class="flex items-center gap-2">
        <button
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          @click="store.currentStep = 2"
        >
          <ArrowLeft class="h-3.5 w-3.5" /> 返回校准
        </button>
        <button
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          @click="store.currentStep = 4"
        >
          设置演示偏好
          <ArrowRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <!-- LEFT: Meeting Minutes -->
      <div class="lg:col-span-7">
        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">{{ store.minutes.title }}</h3>
            <button
              class="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              @click="copyMinutesMarkdown"
            >
              <Copy class="h-3.5 w-3.5" /> 复制纪要
            </button>
          </div>

          <p class="rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
            {{ store.minutes.summary }}
          </p>

          <!-- Keywords (Calm neutral chips) -->
          <div class="mt-3 flex flex-wrap gap-1.5">
            <span
              v-for="kw in store.minutes.keywords"
              :key="kw"
              class="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
            >
              {{ kw }}
            </span>
          </div>

          <!-- Timestamped Sections (Entire Row Clickable!) -->
          <div class="mt-5 space-y-4">
            <div v-for="sec in store.minutes.sections" :key="sec.id">
              <h4 class="mb-1.5 text-xs font-bold text-slate-900">{{ sec.heading }}</h4>
              <div class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
                <button
                  v-for="(pt, idx) in sec.points"
                  :key="idx"
                  class="flex w-full items-start justify-between gap-3 bg-white px-3 py-2.5 text-left text-xs text-slate-700 transition hover:bg-slate-50"
                  @click="jumpToAudio(pt.timestampSec)"
                >
                  <span class="leading-relaxed">{{ pt.text }}</span>
                  <span class="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-slate-400">
                    <Headphones class="h-3 w-3" /> {{ formatSec(pt.timestampSec) }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <!-- Action Items -->
          <div class="mt-5 border-t border-slate-100 pt-4">
            <h4 class="mb-2.5 text-xs font-bold text-slate-900">待办事项</h4>
            <div class="overflow-hidden rounded-xl border border-slate-200">
              <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th class="px-3 py-2">优先级</th>
                    <th class="px-3 py-2">事项</th>
                    <th class="px-3 py-2">负责人</th>
                    <th class="px-3 py-2">截止日期</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="act in store.minutes.actionItems" :key="act.id">
                    <td class="px-3 py-2">
                      <span
                        class="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                        :class="
                          act.priority === '高'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-600'
                        "
                      >
                        {{ act.priority }}
                      </span>
                    </td>
                    <td class="px-3 py-2 font-medium text-slate-800">{{ act.task }}</td>
                    <td class="px-3 py-2 text-slate-600">{{ act.owner }}</td>
                    <td
                      class="px-3 py-2 font-mono text-[11px]"
                      :class="act.ddl.includes('TBD') ? 'font-bold text-rose-600' : 'text-slate-600'"
                    >
                      {{ act.ddl }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <!-- RIGHT: Narrative Arc + Checkable PPT Content Modules -->
      <div class="space-y-4 lg:col-span-5">
        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-2 flex items-center gap-1.5">
            <span class="text-xs font-bold text-slate-900">叙事主线</span>
            <InfoTooltip
              align="left"
              text="结合决策者拍板权重与补充背景自动提炼，并过滤无效寒暄。"
            />
          </div>
          <div class="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-800">
            {{ store.minutes.narrativeArc }}
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-3 flex items-center justify-between">
            <span class="text-xs font-bold text-slate-900">PPT 内容模块</span>
            <span class="text-xs text-slate-400">
              已选 {{ includedCount }} / {{ store.minutes.extractedTopics.length }}
            </span>
          </div>

          <div class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            <label
              v-for="topic in store.minutes.extractedTopics"
              :key="topic.id"
              class="flex cursor-pointer items-start gap-3 px-3.5 py-3 transition hover:bg-slate-50"
              :class="topic.included ? 'bg-white' : 'bg-slate-50/60 opacity-60'"
            >
              <input
                v-model="topic.included"
                type="checkbox"
                class="mt-0.5 h-4 w-4 rounded accent-slate-900"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-slate-900">{{ topic.title }}</span>
                  <span
                    class="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium"
                    :class="
                      topic.category === '风险'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-slate-100 text-slate-500'
                    "
                  >
                    {{ topic.category }}
                  </span>
                </div>
                <p class="mt-0.5 text-[11px] text-slate-500">{{ topic.summary }}</p>
              </div>
            </label>
          </div>
        </div>

        <!-- Show alert box ONLY when there is an actual unresolved abnormality -->
        <button
          v-if="store.pendingUncertainCount > 0"
          class="flex w-full items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left transition hover:bg-amber-100/70"
          @click="store.currentStep = 2"
        >
          <div class="flex items-center gap-2 text-xs font-semibold text-amber-900">
            <AlertTriangle class="h-4 w-4 shrink-0 text-amber-600" />
            仍有 {{ store.pendingUncertainCount }} 项存疑信息未确认
          </div>
          <span class="shrink-0 text-xs font-semibold text-amber-800">返回确认</span>
        </button>
      </div>
    </div>
  </div>
</template>

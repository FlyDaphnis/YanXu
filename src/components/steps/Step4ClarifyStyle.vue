<script setup lang="ts">
import { ref } from 'vue'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  Paperclip,
  RotateCcw,
  Upload
} from 'lucide-vue-next'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { GOAL_PRESETS } from '@/services/preferenceEngine'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { ClarificationQuestion, PreferenceRound } from '@/types'

const store = useWorkflowStore()

const goalDraft = ref(store.userGoal || '')
const isEditingGoal = ref(!store.userGoal || store.preferenceRounds.length === 0)
const customInputOpen = ref<Record<string, boolean>>({})
const expandedCompletedRoundId = ref<string | null>(null)
const showSummaryPeek = ref(false)

function selectGoalPreset(label: string) {
  goalDraft.value = label
  isEditingGoal.value = false
  store.submitUserGoal(label)
}

function submitCustomGoal() {
  if (!goalDraft.value.trim()) return
  isEditingGoal.value = false
  store.submitUserGoal(goalDraft.value.trim())
}

function reopenGoalEditor() {
  goalDraft.value = store.userGoal
  isEditingGoal.value = true
}

function toggleOption(q: ClarificationQuestion, opt: string) {
  if (q.multiSelect) {
    if (q.selected.includes(opt)) {
      q.selected = q.selected.filter((o) => o !== opt)
    } else {
      q.selected.push(opt)
    }
  } else {
    q.selected = [opt]
  }
}

function summarizeRoundAnswers(round: PreferenceRound): string {
  if (round.skipped) return '已跳过，由 AI 推断'
  const parts = round.questions
    .map((q) => {
      const vals = [...q.selected]
      if (q.customText.trim()) vals.push(q.customText.trim())
      return vals.join('、')
    })
    .filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : '已确认'
}

function onInlineMaterialUpload(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (!files || files.length === 0) return
  Array.from(files).forEach((file) => {
    const isImage = file.type.startsWith('image/')
    const sizeKb = Math.max(1, Math.round(file.size / 1024))
    const sizeText = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`
    if (isImage) {
      const reader = new FileReader()
      reader.onload = () => {
        store.addSupplementalAsset({
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          name: file.name,
          type: 'image',
          note: '偏好追问阶段补充',
          dataUrl: reader.result as string,
          sizeText
        })
      }
      reader.readAsDataURL(file)
    } else {
      store.addSupplementalAsset({
        id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: file.name,
        type: file.name.endsWith('.xlsx') || file.name.endsWith('.csv') ? 'table' : 'document',
        note: '偏好追问阶段补充',
        sizeText
      })
    }
  })
  input.value = ''
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-8">
    <!-- Clean Header -->
    <div class="mb-6 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <h2 class="text-xl font-bold tracking-tight text-slate-900">偏好</h2>
        <InfoTooltip
          align="left"
          text="先明确使用目的，AI 将结合会议摘要分轮补齐关键信息；视觉主题与 .pptx 母版可在生成幻灯片后的「样式」面板切换。"
        />
      </div>

      <button
        class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
        @click="showSummaryPeek = !showSummaryPeek"
      >
        <ChevronDown v-if="showSummaryPeek" class="h-3.5 w-3.5" />
        <ChevronRight v-else class="h-3.5 w-3.5" />
        会议摘要
      </button>
    </div>

    <!-- Collapsible Summary Context Peek -->
    <div
      v-if="showSummaryPeek"
      class="mb-5 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600"
    >
      <div class="mb-1.5 font-semibold text-slate-900">{{ store.minutes.title }}</div>
      <p>{{ store.minutes.summary }}</p>
    </div>

    <div class="space-y-4">
      <!-- STEP A: Goal Definition (Fixed Starting Question) -->
      <div class="rounded-2xl border border-slate-200 bg-white p-5">
        <template v-if="!isEditingGoal && store.userGoal">
          <div class="flex items-center justify-between gap-3">
            <div class="flex min-w-0 items-center gap-2.5">
              <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                <Check class="h-3 w-3" />
              </span>
              <div class="min-w-0">
                <div class="text-[11px] font-medium text-slate-400">演示目的</div>
                <div class="truncate text-sm font-bold text-slate-900">{{ store.userGoal }}</div>
              </div>
            </div>
            <button
              class="shrink-0 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              @click="reopenGoalEditor"
            >
              修改目的
            </button>
          </div>
        </template>

        <template v-else>
          <div class="flex items-center gap-1.5">
            <h3 class="text-sm font-bold text-slate-900">你打算拿这段材料做什么？</h3>
            <InfoTooltip
              align="left"
              text="AI 会根据你的目的对照会议摘要，判断还缺少哪些关键信息再发起下一轮追问。"
            />
          </div>

          <div class="mt-3.5 flex flex-wrap gap-2">
            <button
              v-for="preset in GOAL_PRESETS"
              :key="preset.id"
              class="rounded-xl border px-3.5 py-2 text-xs font-medium transition"
              :class="
                goalDraft === preset.label
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
              "
              @click="selectGoalPreset(preset.label)"
            >
              {{ preset.label }}
            </button>
          </div>

          <div class="mt-3.5 flex items-center gap-2">
            <input
              v-model="goalDraft"
              type="text"
              placeholder="或者直接描述具体场景，例如：下周一向 VP 汇报，说服批准 Q1 云端 API 方案"
              class="flex-1 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-xs text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              @keyup.enter="submitCustomGoal"
            />
            <button
              class="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-40"
              :disabled="!goalDraft.trim() || store.isThinkingPreference"
              @click="submitCustomGoal"
            >
              确认目的
            </button>
          </div>
        </template>
      </div>

      <!-- STEP B: Dynamic Multi-Round Clarification Cards -->
      <template v-for="round in store.preferenceRounds" :key="round.id">
        <!-- Completed Round: Compact Expandable Row (Whole Row Clickable) -->
        <div
          v-if="round.completed && expandedCompletedRoundId !== round.id"
          class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-3.5 transition hover:border-slate-300"
          @click="expandedCompletedRoundId = round.id"
        >
          <div class="flex min-w-0 items-center gap-2.5">
            <span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-700">
              <Check class="h-3 w-3" />
            </span>
            <span class="shrink-0 text-xs font-semibold text-slate-500">第 {{ round.roundNumber }} 轮</span>
            <span class="truncate text-xs font-medium text-slate-800">
              {{ summarizeRoundAnswers(round) }}
            </span>
          </div>
          <span class="shrink-0 text-xs font-medium text-slate-400">修改</span>
        </div>

        <!-- Active (or Re-opened) Clarification Round Card -->
        <div
          v-else
          class="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs"
        >
          <div class="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <div class="text-[11px] font-semibold text-blue-600">
                第 {{ round.roundNumber }} 轮追问
              </div>
              <p class="mt-1 text-xs leading-relaxed font-medium text-slate-800">
                {{ round.aiReasoning }}
              </p>
            </div>
            <button
              v-if="round.completed"
              class="shrink-0 text-xs text-slate-400 hover:text-slate-700"
              @click="expandedCompletedRoundId = null"
            >
              收起
            </button>
          </div>

          <div class="space-y-5">
            <div v-for="q in round.questions" :key="q.id">
              <div class="flex items-center gap-1.5">
                <h4 class="text-sm font-bold text-slate-900">{{ q.question }}</h4>
                <InfoTooltip align="left" :text="q.whyItMatters" />
                <span v-if="q.multiSelect" class="text-[11px] text-slate-400">多选</span>
              </div>

              <div class="mt-2.5 flex flex-wrap gap-2">
                <button
                  v-for="opt in q.options"
                  :key="opt"
                  class="rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition"
                  :class="
                    q.selected.includes(opt)
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                  "
                  @click="toggleOption(q, opt)"
                >
                  {{ opt }}
                </button>
                <button
                  class="rounded-xl border px-3.5 py-2 text-xs font-medium transition"
                  :class="
                    customInputOpen[q.id] || q.customText
                      ? 'border-slate-900 bg-slate-50 text-slate-900'
                      : 'border-dashed border-slate-300 text-slate-500 hover:border-slate-400'
                  "
                  @click="customInputOpen[q.id] = !customInputOpen[q.id]"
                >
                  其他
                </button>
              </div>

              <div v-if="customInputOpen[q.id] || q.customText" class="mt-2">
                <input
                  v-model="q.customText"
                  type="text"
                  placeholder="补充具体说明"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <!-- Inline Reference Materials Attachment Strip -->
          <div class="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
            <div class="flex flex-wrap items-center gap-2">
              <span class="inline-flex items-center gap-1 text-xs font-semibold text-slate-700">
                <Paperclip class="h-3.5 w-3.5 text-slate-500" />
                补充参考材料
              </span>
              <span
                v-for="asset in store.supplementalAssets.slice(0, 3)"
                :key="asset.id"
                class="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
              >
                {{ asset.name }}
              </span>
              <span
                v-if="store.supplementalAssets.length > 3"
                class="text-[11px] text-slate-400"
              >
                +{{ store.supplementalAssets.length - 3 }}
              </span>
            </div>

            <div class="flex items-center gap-2">
              <label class="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                <Upload class="h-3 w-3" />
                上传文件/图片
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.docx,.xlsx,.csv"
                  class="hidden"
                  @change="onInlineMaterialUpload"
                />
              </label>
              <button
                class="text-[11px] font-medium text-blue-600 hover:underline"
                @click="store.openMaterialsDrawer(null)"
              >
                管理材料库 ({{ store.supplementalAssets.length }})
              </button>
            </div>
          </div>

          <!-- Round Actions -->
          <div class="mt-4 flex items-center justify-end gap-2">
            <button
              class="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              @click="
                expandedCompletedRoundId = null;
                store.submitPreferenceRound(round.id, true)
              "
            >
              跳过此轮
            </button>
            <button
              class="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              @click="
                expandedCompletedRoundId = null;
                store.submitPreferenceRound(round.id, false)
              "
            >
              继续
              <ArrowRight class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </template>

      <!-- Content-Matched Thinking Skeleton Between Rounds -->
      <div
        v-if="store.isThinkingPreference"
        class="animate-pulse space-y-3 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div class="h-3 w-20 rounded bg-slate-200" />
        <div class="h-3.5 w-3/4 rounded bg-slate-100" />
        <div class="pt-2">
          <div class="h-4 w-1/2 rounded bg-slate-200" />
          <div class="mt-3 flex gap-2">
            <div class="h-8 w-40 rounded-xl bg-slate-100" />
            <div class="h-8 w-36 rounded-xl bg-slate-100" />
            <div class="h-8 w-32 rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>

      <!-- Convergence Ready Card -->
      <div
        v-if="store.preferencesReady && !store.isThinkingPreference"
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div class="flex items-center gap-2.5">
          <span class="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white">
            <Check class="h-3.5 w-3.5" />
          </span>
          <span class="text-sm font-bold text-slate-900">信息已齐备，可以生成大纲</span>
        </div>
        <div class="flex items-center gap-2">
          <button
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            @click="store.openMaterialsDrawer(null)"
          >
            <Paperclip class="h-3.5 w-3.5" /> 补充材料
          </button>
          <button
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            @click="
              store.resetPreferences();
              reopenGoalEditor()
            "
          >
            <RotateCcw class="h-3.5 w-3.5" /> 重新设定
          </button>
        </div>
      </div>
    </div>

    <!-- Bottom Always-Accessible Footer Navigation -->
    <div class="mt-6 flex items-center justify-between pt-2">
      <button
        class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        @click="store.currentStep = 3"
      >
        <ArrowLeft class="h-3.5 w-3.5" /> 返回纪要
      </button>
      <button
        class="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700"
        @click="store.proceedToOutlineFromClarify"
      >
        {{ store.preferencesReady ? '生成大纲' : '直接生成大纲' }}
        <ArrowRight class="h-4 w-4" />
      </button>
    </div>
  </div>
</template>

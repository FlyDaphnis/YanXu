<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  Check,
  ChevronDown,
  Download,
  Paperclip,
  Pencil,
  Plus,
  Save,
  Settings,
  Trash2
} from 'lucide-vue-next'
import { exportSlidesToPptx } from '@/services/pptxExporter'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { WorkflowStep } from '@/types'

const store = useWorkflowStore()

const showProjectMenu = ref(false)
const isRenaming = ref(false)
const renameDraft = ref('')
const renameInputRef = ref<HTMLInputElement | null>(null)
const menuWrapperRef = ref<HTMLElement | null>(null)
const isExporting = ref(false)

const steps: { step: WorkflowStep; label: string; short: string }[] = [
  { step: 1, label: '音频接入', short: '接入' },
  { step: 2, label: '转写校准', short: '校准' },
  { step: 3, label: '纪要萃取', short: '纪要' },
  { step: 4, label: '偏好', short: '偏好' },
  { step: 5, label: '大纲', short: '大纲' },
  { step: 6, label: '幻灯片', short: '编辑' },
  { step: 7, label: '导出', short: '导出' }
]

const STEP_LABELS: Record<WorkflowStep, string> = {
  1: '音频接入',
  2: '转写校准',
  3: '纪要萃取',
  4: '偏好',
  5: '大纲',
  6: '幻灯片',
  7: '导出'
}

function startRename() {
  showProjectMenu.value = false
  renameDraft.value = store.projectTitle
  isRenaming.value = true
  nextTick(() => {
    renameInputRef.value?.focus()
    renameInputRef.value?.select()
  })
}

function commitRename() {
  if (!isRenaming.value) return
  isRenaming.value = false
  if (renameDraft.value.trim() && renameDraft.value.trim() !== store.projectTitle) {
    store.renameProject(renameDraft.value.trim())
  }
}

function cancelRename() {
  isRenaming.value = false
  renameDraft.value = store.projectTitle
}

function selectProject(projectId: string) {
  store.switchProject(projectId)
  showProjectMenu.value = false
}

async function handleQuickExport() {
  if (isExporting.value) return
  isExporting.value = true
  try {
    const fileName = await exportSlidesToPptx(
      store.projectTitle || store.deckTitle,
      store.slides,
      store.activeTheme,
      store.activeMaster,
      store.supplementalAssets
    )
    store.notify(`已导出 ${fileName}`)
  } catch {
    store.notify('导出失败，请重试')
  } finally {
    isExporting.value = false
  }
}

function onOutsideClick(e: MouseEvent) {
  if (menuWrapperRef.value && !menuWrapperRef.value.contains(e.target as Node)) {
    showProjectMenu.value = false
  }
}

onMounted(() => document.addEventListener('mousedown', onOutsideClick))
onBeforeUnmount(() => document.removeEventListener('mousedown', onOutsideClick))
</script>

<template>
  <header class="no-print sticky top-0 z-40 bg-white">
    <!-- Row 1: Main Project Management Header (Inspired by reference screenshot 1) -->
    <div class="border-b border-slate-200/80">
      <div class="mx-auto flex h-13 max-w-[1600px] items-center justify-between gap-3 px-4">
        <!-- Left: Brand + Project Switcher Dropdown + Inline Rename -->
        <div class="flex min-w-0 items-center gap-3">
          <button
            class="flex shrink-0 items-center gap-2 text-left transition hover:opacity-85"
            @click="store.currentStep = 1"
          >
            <!-- Bespoke 言序 Logo: Left soundwave bars (言) + Right ordered slide lines (序) -->
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 32 32"
              fill="none"
              class="h-8 w-8 shrink-0 shadow-2xs"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="yanxu-nav-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stop-color="#2563EB" />
                  <stop offset="100%" stop-color="#1D4ED8" />
                </linearGradient>
              </defs>
              <rect width="32" height="32" rx="8" fill="url(#yanxu-nav-bg)" />
              <rect x="7" y="12.5" width="2.5" height="7" rx="1.25" fill="#93C5FD" />
              <rect x="11" y="9" width="2.5" height="14" rx="1.25" fill="#FFFFFF" />
              <rect x="16" y="9.5" width="9" height="2.6" rx="1.3" fill="#FFFFFF" />
              <rect x="16" y="14.7" width="7" height="2.6" rx="1.3" fill="#DBEAFE" />
              <rect x="16" y="19.9" width="9" height="2.6" rx="1.3" fill="#FFFFFF" />
            </svg>
            <span class="text-base font-bold tracking-tight text-slate-900">言序</span>
          </button>

          <!-- Project Title Dropdown OR Inline Rename Input -->
          <div ref="menuWrapperRef" class="relative flex min-w-0 items-center gap-1.5">
            <template v-if="isRenaming">
              <input
                ref="renameInputRef"
                v-model="renameDraft"
                type="text"
                class="w-64 rounded-lg border-2 border-blue-500 bg-white px-2.5 py-1 text-sm font-medium text-slate-900 focus:outline-none sm:w-80"
                @keyup.enter="commitRename"
                @keyup.esc="cancelRename"
                @blur="commitRename"
              />
            </template>

            <template v-else>
              <button
                class="flex max-w-[260px] items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium text-slate-900 transition sm:max-w-[360px]"
                :class="
                  showProjectMenu
                    ? 'border-blue-500 bg-blue-50/30 ring-2 ring-blue-100'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                "
                @click="showProjectMenu = !showProjectMenu"
              >
                <span class="truncate">{{ store.projectTitle }}</span>
                <ChevronDown
                  class="h-4 w-4 shrink-0 text-slate-400 transition-transform"
                  :class="showProjectMenu ? 'rotate-180 text-blue-600' : ''"
                />
              </button>

              <!-- Rename Project Pencil Button -->
              <button
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                title="重命名项目"
                @click="startRename"
              >
                <Pencil class="h-4 w-4" />
              </button>
            </template>

            <!-- Saved Projects Dropdown Menu -->
            <div
              v-if="showProjectMenu"
              class="absolute top-11 left-0 z-50 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96"
            >
              <div class="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                <span class="text-xs font-semibold text-slate-500">
                  全部项目 ({{ store.projects.length }})
                </span>
                <button
                  class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                  @click="
                    store.createNewProject();
                    showProjectMenu = false
                  "
                >
                  <Plus class="h-3.5 w-3.5" /> 新建项目
                </button>
              </div>

              <div class="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                <div
                  v-for="proj in store.projects"
                  :key="proj.id"
                  class="group flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 transition hover:bg-slate-50"
                  :class="proj.id === store.activeProjectId ? 'bg-blue-50/40' : ''"
                  @click="selectProject(proj.id)"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <Check
                        v-if="proj.id === store.activeProjectId"
                        class="h-3.5 w-3.5 shrink-0 text-blue-600"
                      />
                      <span
                        class="truncate text-xs font-semibold"
                        :class="proj.id === store.activeProjectId ? 'text-blue-700' : 'text-slate-900'"
                      >
                        {{ proj.title }}
                      </span>
                    </div>
                    <div class="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                      <span>{{ STEP_LABELS[proj.currentStep] }}</span>
                      <span>·</span>
                      <span>{{ proj.slideCount }} 页</span>
                      <span>·</span>
                      <span>保存于 {{ proj.updatedAt }}</span>
                    </div>
                  </div>

                  <button
                    v-if="store.projects.length > 1"
                    class="rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                    title="删除项目"
                    @click.stop="store.deleteProject(proj.id)"
                  >
                    <Trash2 class="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Reference Materials / Save / Settings / + New Project / Export PPTX -->
        <div class="flex shrink-0 items-center gap-2">
          <button
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            @click="store.openMaterialsDrawer(null)"
          >
            <Paperclip class="h-3.5 w-3.5 text-slate-500" />
            <span>参考材料</span>
            <span
              v-if="store.supplementalAssets.length > 0"
              class="rounded bg-slate-100 px-1.5 py-0.2 text-[11px] font-semibold text-slate-700"
            >
              {{ store.supplementalAssets.length }}
            </span>
          </button>

          <button
            class="hidden items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 lg:inline-flex"
            title="立即保存项目"
            @click="store.saveCurrentProject(false)"
          >
            <Save class="h-3.5 w-3.5" />
            <span>已保存 {{ store.lastSavedAt }}</span>
          </button>

          <button
            class="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            title="API 与演示设置"
            @click="store.showApiModal = true"
          >
            <Settings class="h-4 w-4" />
          </button>

          <button
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
            @click="store.createNewProject()"
          >
            <Plus class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">新建项目</span>
          </button>

          <button
            class="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700 disabled:opacity-60"
            :disabled="isExporting"
            @click="handleQuickExport"
          >
            <Download class="h-3.5 w-3.5" />
            <span>{{ isExporting ? '导出中...' : '导出 PPTX' }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- Row 2: Clean Lightweight 7-Step Pipeline Sub-Bar -->
    <div class="border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div class="mx-auto flex h-10 max-w-[1600px] items-center justify-between px-4">
        <nav aria-label="工作流步骤" class="flex items-center gap-1 overflow-x-auto">
          <template v-for="(item, idx) in steps" :key="item.step">
            <button
              class="flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition"
              :class="[
                store.currentStep === item.step
                  ? 'bg-slate-900 text-white'
                  : store.currentStep > item.step
                    ? 'text-slate-700 hover:bg-slate-100'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700'
              ]"
              @click="store.currentStep = item.step"
            >
              <span
                class="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold"
                :class="[
                  store.currentStep === item.step
                    ? 'bg-white/20 text-white'
                    : store.currentStep > item.step
                      ? 'bg-slate-200 text-slate-700'
                      : 'bg-slate-100 text-slate-400'
                ]"
              >
                <Check v-if="store.currentStep > item.step" class="h-2.5 w-2.5" />
                <span v-else>{{ item.step }}</span>
              </span>
              <span class="hidden md:inline">{{ item.label }}</span>
              <span class="md:hidden">{{ item.short }}</span>
            </button>
            <div
              v-if="idx < steps.length - 1"
              class="hidden h-px w-3 shrink-0 bg-slate-200 lg:block"
            />
          </template>
        </nav>

        <span class="hidden text-[11px] text-slate-400 sm:inline">
          {{ store.apiConfig.mode === 'cloud' ? '云端 API' : '演示模式' }}
        </span>
      </div>
    </div>
  </header>
</template>

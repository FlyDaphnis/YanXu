<script setup lang="ts">
import { Check, Cloud, Cpu, X } from 'lucide-vue-next'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { MEETING_PRESETS } from '@/data/presets'
import { useWorkflowStore } from '@/stores/useWorkflowStore'

const store = useWorkflowStore()

function saveSettings() {
  store.showApiModal = false
  store.notify(store.apiConfig.mode === 'cloud' ? '已保存云端 API 配置' : '已切换为演示模式')
}
</script>

<template>
  <div
    v-if="store.showApiModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
    @click.self="store.showApiModal = false"
  >
    <div
      class="flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
    >
      <div class="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div class="flex items-center gap-1.5">
          <h3 class="text-sm font-bold text-slate-900">API 与演示设置</h3>
          <InfoTooltip
            align="left"
            text="默认使用内置演示数据；切换云端模式并填入阿里云 ASR 与 OpenAI 兼容 Key 即可对接真实接口，环境变量模板见 .env.example。"
          />
        </div>
        <button
          class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          @click="store.showApiModal = false"
        >
          <X class="h-4 w-4" />
        </button>
      </div>

      <div class="space-y-5 overflow-y-auto px-6 py-5">
        <!-- Demo Presets (Whole row clickable) -->
        <div>
          <div class="mb-2 text-xs font-semibold text-slate-700">演示案例</div>
          <div class="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
            <button
              v-for="preset in MEETING_PRESETS"
              :key="preset.id"
              class="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition hover:bg-slate-50"
              :class="store.activePresetId === preset.id ? 'bg-slate-50' : 'bg-white'"
              @click="store.loadPreset(preset.id)"
            >
              <div class="min-w-0">
                <div class="truncate text-xs font-semibold text-slate-900">{{ preset.name }}</div>
                <div class="mt-0.5 text-[11px] text-slate-400">{{ preset.badge }} · {{ preset.fileName }}</div>
              </div>
              <Check
                v-if="store.activePresetId === preset.id"
                class="h-4 w-4 shrink-0 text-slate-900"
              />
            </button>
          </div>
        </div>

        <!-- Run Mode -->
        <div>
          <div class="mb-2 text-xs font-semibold text-slate-700">运行模式</div>
          <div class="grid grid-cols-2 gap-2.5">
            <button
              class="flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left transition"
              :class="
                store.apiConfig.mode === 'mock'
                  ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              "
              @click="store.apiConfig.mode = 'mock'"
            >
              <Cpu class="h-4 w-4 shrink-0" />
              <span class="text-xs">内置演示数据</span>
            </button>
            <button
              class="flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left transition"
              :class="
                store.apiConfig.mode === 'cloud'
                  ? 'border-slate-900 bg-slate-50 font-semibold text-slate-900'
                  : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              "
              @click="store.apiConfig.mode = 'cloud'"
            >
              <Cloud class="h-4 w-4 shrink-0" />
              <span class="text-xs">云端 API</span>
            </button>
          </div>
        </div>

        <!-- Aliyun ASR -->
        <div class="space-y-3 rounded-xl border border-slate-200 p-4">
          <div class="text-xs font-semibold text-slate-900">语音转写（阿里云通义听悟 / 百炼）</div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">Endpoint</label>
              <input
                v-model="store.apiConfig.aliyunAsrEndpoint"
                type="text"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">实时流 WebSocket</label>
              <input
                v-model="store.apiConfig.aliyunAsrWsUrl"
                type="text"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">AppKey</label>
              <input
                v-model="store.apiConfig.aliyunAppKey"
                type="text"
                placeholder="输入 AppKey"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">Access Token</label>
              <input
                v-model="store.apiConfig.aliyunAccessToken"
                type="password"
                placeholder="••••••••"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <!-- OpenAI-compatible LLM -->
        <div class="space-y-3 rounded-xl border border-slate-200 p-4">
          <div class="text-xs font-semibold text-slate-900">大模型（OpenAI 兼容接口）</div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">Base URL</label>
              <input
                v-model="store.apiConfig.llmBaseUrl"
                type="text"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">API Key</label>
              <input
                v-model="store.apiConfig.llmApiKey"
                type="password"
                placeholder="sk-..."
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">推理模型</label>
              <input
                v-model="store.apiConfig.llmReasoningModel"
                type="text"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1 block text-[11px] text-slate-500">快速模型</label>
              <input
                v-model="store.apiConfig.llmFastModel"
                type="text"
                class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="flex justify-end gap-2 border-t border-slate-100 px-6 py-3.5">
        <button
          class="rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
          @click="store.showApiModal = false"
        >
          取消
        </button>
        <button
          class="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          @click="saveSettings"
        >
          保存配置
        </button>
      </div>
    </div>
  </div>
</template>

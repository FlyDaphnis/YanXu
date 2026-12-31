<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Check,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  ImagePlus,
  Paperclip,
  Trash2,
  Upload,
  X
} from 'lucide-vue-next'
import InfoTooltip from '@/components/InfoTooltip.vue'
import { useWorkflowStore } from '@/stores/useWorkflowStore'
import type { SupplementalAsset } from '@/types'

const store = useWorkflowStore()

const filterType = ref<'all' | 'image' | 'doc'>('all')
const isDragging = ref(false)

const targetSlideInfo = computed(() => {
  if (!store.materialPickerSlideId) return null
  const idx = store.slides.findIndex((s) => s.id === store.materialPickerSlideId)
  if (idx === -1) return null
  return { slide: store.slides[idx], index: idx }
})

const filteredAssets = computed(() => {
  if (filterType.value === 'image') {
    return store.supplementalAssets.filter((a) => a.type === 'image')
  }
  if (filterType.value === 'doc') {
    return store.supplementalAssets.filter((a) => a.type !== 'image')
  }
  return store.supplementalAssets
})

function getUsedSlideIndices(assetId: string): number[] {
  const result: number[] = []
  store.slides.forEach((s, i) => {
    if (s.linkedAssetId === assetId) result.push(i)
  })
  return result
}

function handleFiles(files: FileList | null) {
  if (!files || files.length === 0) return
  Array.from(files).forEach((file) => {
    const isImage = file.type.startsWith('image/')
    const sizeKb = Math.max(1, Math.round(file.size / 1024))
    const sizeText = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`

    if (isImage) {
      const reader = new FileReader()
      reader.onload = () => {
        const asset: SupplementalAsset = {
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          type: 'image',
          note: '',
          dataUrl: reader.result as string,
          sizeText
        }
        store.addSupplementalAsset(asset)
        // If opened from a specific slide, auto-bind immediately
        if (store.materialPickerSlideId) {
          store.bindAssetToSlide(
            store.materialPickerSlideId,
            asset.id,
            store.currentStep === 6
          )
          store.closeMaterialsDrawer()
        }
      }
      reader.readAsDataURL(file)
    } else {
      store.addSupplementalAsset({
        id: `asset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        type: file.name.endsWith('.xlsx') || file.name.endsWith('.csv') ? 'table' : 'document',
        note: '',
        sizeText
      })
    }
  })
}

function onInputChange(e: Event) {
  const input = e.target as HTMLInputElement
  handleFiles(input.files)
  input.value = ''
}

function onDrop(e: DragEvent) {
  isDragging.value = false
  handleFiles(e.dataTransfer?.files || null)
}

function onPickAsset(asset: SupplementalAsset) {
  if (!store.materialPickerSlideId) return
  store.bindAssetToSlide(
    store.materialPickerSlideId,
    asset.id,
    store.currentStep === 6 && asset.type === 'image'
  )
  store.closeMaterialsDrawer()
}

function handleLoadSample() {
  const sample = store.loadSampleDiagramAsset()
  if (store.materialPickerSlideId) {
    store.bindAssetToSlide(
      store.materialPickerSlideId,
      sample.id,
      store.currentStep === 6
    )
    store.closeMaterialsDrawer()
  }
}

function jumpToSlide(idx: number) {
  const target = store.slides[idx]
  if (!target) return
  store.selectedSlideId = target.id
  if (store.currentStep < 5) store.currentStep = 5
  store.closeMaterialsDrawer()
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-200 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-150 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="store.showMaterialsDrawer"
      class="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      @click.self="store.closeMaterialsDrawer"
    >
      <aside class="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
        <!-- Drawer Header -->
        <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div class="flex items-center gap-1.5">
            <Paperclip class="h-4 w-4 text-slate-700" />
            <h3 class="text-sm font-bold text-slate-900">参考材料</h3>
            <InfoTooltip
              align="left"
              text="此处管理当前项目的全部图片、文档与表格；可在偏好追问、大纲呈现方式与 PPT 画布中随时引用。"
            />
          </div>
          <div class="flex items-center gap-1.5">
            <label
              class="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Upload class="h-3.5 w-3.5" />
              上传材料
              <input
                type="file"
                multiple
                accept="image/*,.pdf,.docx,.xlsx,.csv,.txt,.md"
                class="hidden"
                @change="onInputChange"
              />
            </label>
            <button
              class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              @click="store.closeMaterialsDrawer"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Context Banner when picking for a specific slide -->
        <div
          v-if="targetSlideInfo"
          class="flex items-center justify-between border-b border-blue-100 bg-blue-50/70 px-5 py-2.5 text-xs text-blue-800"
        >
          <span class="truncate font-medium">
            为 P{{ targetSlideInfo.index + 1 }}《{{ targetSlideInfo.slide.title }}》选择材料
          </span>
          <button
            class="shrink-0 text-[11px] text-blue-600 hover:underline"
            @click="store.materialPickerSlideId = null"
          >
            仅浏览
          </button>
        </div>

        <!-- Filter Tabs -->
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-2">
          <div class="flex items-center gap-1 text-xs">
            <button
              class="rounded-md px-2.5 py-1 font-medium transition"
              :class="filterType === 'all' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'"
              @click="filterType = 'all'"
            >
              全部 ({{ store.supplementalAssets.length }})
            </button>
            <button
              class="rounded-md px-2.5 py-1 font-medium transition"
              :class="filterType === 'image' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'"
              @click="filterType = 'image'"
            >
              图片
            </button>
            <button
              class="rounded-md px-2.5 py-1 font-medium transition"
              :class="filterType === 'doc' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'"
              @click="filterType = 'doc'"
            >
              文档与表格
            </button>
          </div>

          <button
            class="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700"
            @click="handleLoadSample"
          >
            <ImagePlus class="h-3.5 w-3.5" /> 示例架构图
          </button>
        </div>

        <!-- Dropzone + Asset List -->
        <div
          class="flex-1 overflow-y-auto p-4 transition"
          :class="isDragging ? 'bg-blue-50/50' : ''"
          @dragover.prevent="isDragging = true"
          @dragleave.prevent="isDragging = false"
          @drop.prevent="onDrop"
        >
          <!-- Empty state: 1 sentence + 1 action button -->
          <div
            v-if="filteredAssets.length === 0"
            class="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 text-center"
          >
            <FolderOpen class="h-7 w-7 text-slate-300" />
            <p class="text-xs text-slate-500">暂无参考材料</p>
            <div class="flex items-center gap-2">
              <label
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Upload class="h-3.5 w-3.5" />
                上传材料
                <input
                  type="file"
                  multiple
                  accept="image/*,.pdf,.docx,.xlsx,.csv,.txt,.md"
                  class="hidden"
                  @change="onInputChange"
                />
              </label>
              <button
                class="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                @click="handleLoadSample"
              >
                加载示例图
              </button>
            </div>
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="asset in filteredAssets"
              :key="asset.id"
              class="group rounded-xl border p-3 transition"
              :class="[
                targetSlideInfo ? 'cursor-pointer hover:border-blue-400 hover:bg-blue-50/30' : 'border-slate-200 bg-white',
                targetSlideInfo?.slide.linkedAssetId === asset.id
                  ? 'border-blue-500 bg-blue-50/40'
                  : 'border-slate-200'
              ]"
              @click="targetSlideInfo && onPickAsset(asset)"
            >
              <div class="flex items-start gap-3">
                <!-- Thumbnail / Icon -->
                <div class="h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  <img
                    v-if="asset.dataUrl"
                    :src="asset.dataUrl"
                    class="h-full w-full object-cover"
                  />
                  <div v-else class="flex h-full w-full items-center justify-center text-slate-500">
                    <FileSpreadsheet v-if="asset.type === 'table'" class="h-5 w-5" />
                    <FileImage v-else-if="asset.type === 'image'" class="h-5 w-5" />
                    <FileText v-else class="h-5 w-5" />
                  </div>
                </div>

                <!-- Info & Editable Note -->
                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="truncate text-xs font-semibold text-slate-900">{{ asset.name }}</span>
                    <button
                      class="rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                      title="删除材料"
                      @click.stop="store.removeSupplementalAsset(asset.id)"
                    >
                      <Trash2 class="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div class="mt-0.5 text-[11px] text-slate-400">
                    {{ asset.type === 'image' ? '图片' : asset.type === 'table' ? '表格' : '文档' }} · {{ asset.sizeText }}
                  </div>
                  <input
                    v-model="asset.note"
                    type="text"
                    placeholder="添加用途说明"
                    class="mt-1.5 w-full rounded border border-transparent bg-slate-50 px-2 py-1 text-[11px] text-slate-700 hover:border-slate-200 focus:border-blue-500 focus:bg-white focus:outline-none"
                    @click.stop
                  />
                </div>
              </div>

              <!-- Footer: Usage Citations / Pick Indicator -->
              <div class="mt-2.5 flex items-center justify-between border-t border-slate-100 pt-2">
                <div class="flex flex-wrap items-center gap-1">
                  <template v-if="getUsedSlideIndices(asset.id).length > 0">
                    <span class="text-[10px] text-slate-400">已引用：</span>
                    <button
                      v-for="sIdx in getUsedSlideIndices(asset.id)"
                      :key="sIdx"
                      class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-200"
                      @click.stop="jumpToSlide(sIdx)"
                    >
                      P{{ sIdx + 1 }}
                    </button>
                  </template>
                  <span v-else class="text-[10px] text-slate-400">暂未绑定到具体页面</span>
                </div>

                <span
                  v-if="targetSlideInfo?.slide.linkedAssetId === asset.id"
                  class="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600"
                >
                  <Check class="h-3.5 w-3.5" /> 已绑定
                </span>
                <span
                  v-else-if="targetSlideInfo"
                  class="text-[11px] font-semibold text-blue-600"
                >
                  绑定到 P{{ targetSlideInfo.index + 1 }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  </Transition>
</template>

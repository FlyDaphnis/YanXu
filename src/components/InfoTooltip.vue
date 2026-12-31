<script setup lang="ts">
import { ref } from 'vue'
import { Info } from 'lucide-vue-next'

defineProps<{
  text: string
  align?: 'left' | 'right' | 'center'
}>()

const open = ref(false)
</script>

<template>
  <span
    class="relative inline-flex items-center"
    @mouseenter="open = true"
    @mouseleave="open = false"
  >
    <button
      type="button"
      class="inline-flex h-4 w-4 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none"
      :aria-label="text"
      @click.stop="open = !open"
      @blur="open = false"
    >
      <Info class="h-3.5 w-3.5" />
    </button>
    <div
      v-if="open"
      role="tooltip"
      class="pointer-events-none absolute bottom-full z-50 mb-1.5 w-60 rounded-lg bg-slate-900 px-3 py-2 text-[11px] leading-relaxed font-normal text-slate-100 shadow-lg"
      :class="
        align === 'right'
          ? 'right-0'
          : align === 'left'
            ? 'left-0'
            : 'left-1/2 -translate-x-1/2'
      "
    >
      {{ text }}
    </div>
  </span>
</template>

<script setup lang="ts">
import type { SlideLogicType } from '@/types'

defineProps<{
  variant: 'transcript' | 'outline' | 'slide' | 'master'
  logicType?: SlideLogicType
}>()
</script>

<template>
  <!-- 1. Transcript + Calibration Workbench Skeleton -->
  <div v-if="variant === 'transcript'" class="grid animate-pulse grid-cols-1 gap-4 lg:grid-cols-12">
    <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-7">
      <div class="flex items-center gap-3 border-b border-slate-100 pb-3">
        <div class="h-9 w-9 rounded-full bg-slate-200" />
        <div class="h-2 flex-1 rounded-full bg-slate-200" />
        <div class="h-6 w-12 rounded bg-slate-100" />
      </div>
      <div v-for="n in 3" :key="n" class="space-y-2 rounded-xl border border-slate-100 p-3.5">
        <div class="flex items-center gap-2">
          <div class="h-6 w-6 rounded-full bg-slate-200" />
          <div class="h-3.5 w-24 rounded bg-slate-200" />
          <div class="h-3.5 w-12 rounded bg-slate-100" />
        </div>
        <div class="h-3.5 w-full rounded bg-slate-100" />
        <div class="h-3.5 w-5/6 rounded bg-slate-100" />
      </div>
    </div>
    <div class="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 lg:col-span-5">
      <div class="flex gap-3 border-b border-slate-100 pb-3">
        <div class="h-4 w-20 rounded bg-slate-200" />
        <div class="h-4 w-20 rounded bg-slate-100" />
      </div>
      <div v-for="n in 2" :key="n" class="space-y-2.5 rounded-xl border border-slate-100 p-3.5">
        <div class="h-4 w-2/3 rounded bg-slate-200" />
        <div class="h-3 w-full rounded bg-slate-100" />
        <div class="flex gap-2 pt-1">
          <div class="h-6 w-24 rounded-lg bg-slate-100" />
          <div class="h-6 w-20 rounded-lg bg-slate-100" />
        </div>
      </div>
    </div>
  </div>

  <!-- 2. Outline Cards Skeleton -->
  <div v-else-if="variant === 'outline'" class="animate-pulse space-y-3">
    <div v-for="n in 4" :key="n" class="rounded-xl border border-slate-200 bg-white p-4">
      <div class="flex items-center gap-2.5">
        <div class="h-5 w-5 rounded bg-slate-200" />
        <div class="h-4 w-1/2 rounded bg-slate-200" />
        <div class="ml-auto h-5 w-16 rounded bg-slate-100" />
      </div>
      <div class="mt-3 space-y-2 pl-8">
        <div class="h-3 w-5/6 rounded bg-slate-100" />
        <div class="h-3 w-2/3 rounded bg-slate-100" />
        <div class="h-3 w-3/4 rounded bg-slate-100" />
      </div>
    </div>
  </div>

  <!-- 3. Master Template Parser Skeleton -->
  <div v-else-if="variant === 'master'" class="animate-pulse rounded-xl border border-slate-200 bg-white p-4">
    <div class="flex items-center justify-between">
      <div class="h-4 w-48 rounded bg-slate-200" />
      <div class="flex gap-1.5">
        <div v-for="n in 5" :key="n" class="h-4 w-4 rounded-full bg-slate-200" />
      </div>
    </div>
    <div class="mt-3 flex gap-4">
      <div class="h-3 w-28 rounded bg-slate-100" />
      <div class="h-3 w-28 rounded bg-slate-100" />
    </div>
    <div class="mt-3 flex flex-wrap gap-2">
      <div v-for="n in 4" :key="n" class="h-5 w-28 rounded bg-slate-100" />
    </div>
  </div>

  <!-- 4. Content-Matched 16:9 Slide Skeleton -->
  <div
    v-else
    class="flex aspect-[16/9] w-full animate-pulse flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-6"
  >
    <div class="space-y-2">
      <div class="h-5 w-2/3 rounded bg-slate-200" />
      <div class="h-3 w-1/3 rounded bg-slate-100" />
    </div>

    <!-- Metrics skeleton -->
    <div v-if="logicType === 'metrics'" class="my-4 flex flex-1 flex-col gap-3">
      <div class="grid grid-cols-4 gap-3">
        <div v-for="n in 4" :key="n" class="h-20 rounded-xl bg-slate-100" />
      </div>
      <div class="flex-1 rounded-xl bg-slate-100/80" />
    </div>

    <!-- Comparison skeleton -->
    <div
      v-else-if="logicType === 'comparison' || logicType === 'problem_solution'"
      class="my-4 grid flex-1 grid-cols-2 gap-4"
    >
      <div class="rounded-xl bg-slate-100" />
      <div class="rounded-xl bg-slate-100" />
    </div>

    <!-- Action Table skeleton -->
    <div v-else-if="logicType === 'action_items'" class="my-4 flex-1 space-y-2.5">
      <div class="h-8 rounded-lg bg-slate-200/80" />
      <div v-for="n in 3" :key="n" class="h-8 rounded-lg bg-slate-100" />
    </div>

    <!-- Process / Timeline / Cards skeleton -->
    <div v-else class="my-4 grid flex-1 grid-cols-3 gap-3">
      <div v-for="n in 3" :key="n" class="rounded-xl bg-slate-100" />
    </div>

    <div class="flex justify-between border-t border-slate-100 pt-2">
      <div class="h-2.5 w-32 rounded bg-slate-100" />
      <div class="h-2.5 w-8 rounded bg-slate-100" />
    </div>
  </div>
</template>

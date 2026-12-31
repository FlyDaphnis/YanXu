<script setup lang="ts">
import { CheckCircle2 } from 'lucide-vue-next'
import ApiConfigModal from '@/components/ApiConfigModal.vue'
import ReferenceMaterialsDrawer from '@/components/ReferenceMaterialsDrawer.vue'
import TopNavStepper from '@/components/TopNavStepper.vue'
import Step1AudioInput from '@/components/steps/Step1AudioInput.vue'
import Step2TranscriptCalibrate from '@/components/steps/Step2TranscriptCalibrate.vue'
import Step3MinutesExtract from '@/components/steps/Step3MinutesExtract.vue'
import Step4ClarifyStyle from '@/components/steps/Step4ClarifyStyle.vue'
import Step5OutlineChat from '@/components/steps/Step5OutlineChat.vue'
import Step6SlideEditor from '@/components/steps/Step6SlideEditor.vue'
import Step7ExportPresent from '@/components/steps/Step7ExportPresent.vue'
import { useWorkflowStore } from '@/stores/useWorkflowStore'

const store = useWorkflowStore()
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-900">
    <TopNavStepper />

    <main>
      <Step1AudioInput v-if="store.currentStep === 1" />
      <Step2TranscriptCalibrate v-else-if="store.currentStep === 2" />
      <Step3MinutesExtract v-else-if="store.currentStep === 3" />
      <Step4ClarifyStyle v-else-if="store.currentStep === 4" />
      <Step5OutlineChat v-else-if="store.currentStep === 5" />
      <Step6SlideEditor v-else-if="store.currentStep === 6" />
      <Step7ExportPresent v-else-if="store.currentStep === 7" />
    </main>

    <ApiConfigModal />
    <ReferenceMaterialsDrawer />

    <!-- Sleek Floating Toast -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="store.toastMessage"
        class="no-print pointer-events-none fixed top-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-slate-900/95 px-4 py-2 text-xs font-medium text-white shadow-lg"
      >
        <CheckCircle2 class="h-4 w-4 text-emerald-400" />
        {{ store.toastMessage }}
      </div>
    </Transition>
  </div>
</template>

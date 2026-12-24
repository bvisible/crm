<template>
  <div class="flex flex-col">
    <ItemListRow
      v-for="preset in presets"
      :key="preset.key"
      role="button"
      :tabindex="disabled ? -1 : 0"
      :class="rowClass"
      :disabled="disabled"
      @click="select(preset.date)"
      @keydown.enter.space.prevent="select(preset.date)"
    >
      {{ preset.label }}
      <template #suffix>
        <span class="text-ink-gray-5">{{ formatDay(preset.date) }}</span>
      </template>
    </ItemListRow>
    <DatePicker
      :model-value="''"
      :min="presets[0].date"
      @update:modelValue="select"
    >
      <template #trigger="{ setOpen }">
        <ItemListRow
          role="button"
          :tabindex="disabled ? -1 : 0"
          :class="rowClass"
          :disabled="disabled"
          @click="setOpen(true)"
          @keydown.enter.space.prevent="setOpen(true)"
        >
          {{ __('Pick date…') }}
        </ItemListRow>
      </template>
    </DatePicker>
  </div>
</template>
<script setup>
//// Neoffice — dates in the user's language
import { dayInWords } from '@/utils/dayInWords'
import { followUpPresets } from '@/utils/task'
import { DatePicker, ItemListRow, dayjs } from 'frappe-ui'

const props = defineProps({
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['select'])

const rowClass =
  'cursor-pointer outline-none hover:bg-surface-gray-3 focus-visible:bg-surface-gray-3'

const presets = followUpPresets()

function select(date) {
  if (date && !props.disabled) emit('select', date)
}

function formatDay(date) {
  //// Neoffice — in the user's language, see utils/dayInWords.js; upstream formats it in English
  return dayInWords(dayjs(date), 'ddd, D MMM')
}
</script>

<template>
  <div v-if="cell.kind === 'title'" class="flex min-w-0 items-center gap-2">
    <Avatar
      v-if="cell.showAvatar"
      :image="cell.image"
      :label="cell.label || record.name"
      size="sm"
      shape="square"
    />
    <span class="truncate text-base text-ink-gray-9">{{ cell.label }}</span>
  </div>
  <Tooltip
    v-else-if="cell.kind === 'timestamp'"
    :text="timestamp.label"
    @click="filter"
  >
    <!-- //// Neoffice — text-ink-gray-7, as the other cells: upstream gives this one no colour, black on black in dark mode -->
    <div class="truncate text-base text-ink-gray-7">
      {{ timestamp.timeAgo }}
    </div>
  </Tooltip>
  <Button
    v-else-if="cell.kind === 'like'"
    variant="ghost"
    :aria-label="isLiked ? __('Unlike') : __('Like')"
    @click.stop.prevent="emit('like', { name: record.name, liked: isLiked })"
  >
    <HeartIcon
      class="h-4 w-4"
      :class="isLiked ? 'fill-red-500 text-red-500' : ''"
    />
  </Button>
  <div v-else-if="cell.kind === 'status'" @click="filter">
    <Badge
      v-if="cell.label"
      :label="__(cell.label)"
      variant="subtle"
      :theme="cell.theme"
    />
  </div>
  <AvatarStackCell
    v-else-if="cell.kind === 'avatars'"
    :users="cell.users"
    @click="filter"
  />
  <TagsCell
    v-else-if="cell.kind === 'tags'"
    :tags="cell.tags"
    @click="filter"
  />
  <div
    v-else-if="cell.kind === 'comments'"
    class="flex items-center gap-1 text-base text-ink-gray-5"
  >
    <template v-if="cell.label">
      <LucideMessageCircle class="size-3.5 shrink-0" />
      <span>{{ cell.label }}</span>
    </template>
  </div>
  <!-- the button acts on the value; a click on the value opens the row -->
  <div
    v-else-if="cell.kind === 'email' || cell.kind === 'phone'"
    class="flex min-w-0 items-center gap-1.5"
  >
    <FieldActionButtons
      :field="cell.field"
      :value="cell.value"
      :record="fieldRecord"
    />
    <span class="truncate text-base text-ink-gray-7">{{ cell.label }}</span>
  </div>
  <FormControl
    v-else-if="cell.kind === 'check'"
    type="checkbox"
    :modelValue="!!cell.value"
    :disabled="true"
    class="text-ink-gray-9"
    @click="filter"
  />
  <RatingInput
    v-else-if="cell.kind === 'rating'"
    :value="cell.value"
    class="!opacity-100 flex-nowrap overflow-auto"
    :disabled="true"
    @click="filter"
  />
  <div
    v-else-if="cell.label !== ''"
    class="truncate text-base text-ink-gray-7"
    @click="filter"
  >
    <!-- //// Neoffice — the dot of a deal's or a lead's status, as their own lists draw it: the deals of a contact and of an
         organization had it before upstream drew them with this cell -->
    <IndicatorIcon
      v-if="statusColor"
      class="mr-1 inline-block align-text-bottom"
      :class="statusColor"
    />
    <!-- //// Neoffice — translateValue: a Select's choice is translated too (utils/genericList.js); by the field of the
         doctype, as the column of a linked list comes without its `options` and « Lost » stayed in English -->
    {{ translateValue(getColumnField(column, options.meta), cell.label) }}
  </div>
</template>

<script setup>
import HeartIcon from '@/components/Icons/HeartIcon.vue'
import IndicatorIcon from '@/components/Icons/IndicatorIcon.vue' //// Neoffice — see statusColor
import AvatarStackCell from '@/components/ListViews/cells/AvatarStackCell.vue'
import TagsCell from '@/components/ListViews/cells/TagsCell.vue'
import RatingInput from '@/components/Controls/RatingInput.vue'
import { timestampCell } from '@/composables/useTimelinePreferences'
import { sessionStore } from '@/stores/session'
import { statusesStore } from '@/stores/statuses' //// Neoffice — see statusColor
//// Neoffice — getColumnField, translateValue
import { getCell, getColumnField, translateValue } from '@/utils/genericList'
import { FieldActionButtons } from '@framework/ui/components/Fields'
import { Avatar, Badge, FormControl, Tooltip } from 'frappe-ui'
import { computed } from 'vue'
import LucideMessageCircle from '~icons/lucide/message-circle'

const props = defineProps({
  column: { type: Object, required: true },
  record: { type: Object, required: true },
  // linkTitles, meta and formatters, as getCell takes them
  options: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['filter', 'like'])

const { user } = sessionStore()

const cell = computed(() => getCell(props.column, props.record, props.options))
const fieldRecord = computed(() => ({
  doctype: props.options.meta?.name,
  name: props.record.name,
  surface: 'list',
}))
const timestamp = computed(() => timestampCell(cell.value.value))
//// Neoffice — added: the colour of a deal's or a lead's status, none for any other column (see the template)
const statusColor = computed(() => {
  if (props.column.key !== 'status' || !cell.value.value) return null
  const field = getColumnField(props.column, props.options.meta)
  if (field.options === 'CRM Deal Status')
    return statusesStore().getDealStatus(cell.value.value)?.color
  if (field.options === 'CRM Lead Status')
    return statusesStore().getLeadStatus(cell.value.value)?.color
  return null
})
const isLiked = computed(() =>
  JSON.parse(cell.value.value || '[]').includes(user),
)

function filter(event) {
  emit('filter', { event, value: cell.value.value })
}
</script>

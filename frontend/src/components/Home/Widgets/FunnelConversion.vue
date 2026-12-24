<template>
  <HomeWidget
    :title="__('Sales funnel')"
    :subtitle="__('Leads and deals created in the period, by how far they got')"
    :resource="resource"
    :emptyText="__('No leads or deals in this period.')"
    emptyIcon="lucide-filter"
  >
    <template #tabs>
      <PeriodPicker
        button
        :period="config?.period"
        @change="(period) => emit('update:config', { ...config, period })"
      />
    </template>
    <template #default="{ rows }">
      <div class="mx-2 flex min-h-0 flex-1">
        <!-- //// Neoffice — the chart names the measure by its column: the column is the word itself (upstream: « Count ») -->
        <FunnelChart
          :data="stages(rows)"
          category="stage"
          :value="__('Count')"
        />
      </div>
    </template>
  </HomeWidget>
</template>
<script setup>
import HomeWidget from '@/components/Home/HomeWidget.vue'
import PeriodPicker from '@/components/Home/PeriodPicker.vue'
import { useHomeWidget } from '@/composables/homeWidget'
import { FunnelChart } from 'frappe-ui/charts'

const props = defineProps({ config: { type: Object, default: null } })

const emit = defineEmits(['update:config'])

const resource = useHomeWidget('funnel_conversion', () => props.config || {})

function stages(rows) {
  //// Neoffice — see the template: the measure under its name in the user's language
  return rows.map((row) => ({
    ...row,
    stage: __(row.stage),
    [__('Count')]: row.count,
  }))
}
</script>

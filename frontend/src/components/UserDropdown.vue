<template>
  <Dropdown :options="dropdownItems" v-bind="$attrs">
    <template #default="{ open }">
      <button
        class="flex h-9 items-center rounded-4 px-1 duration-300 ease-in-out"
        :class="
          isCollapsed
            ? 'w-auto'
            : open
              ? 'w-full bg-surface-elevation-3 shadow-sm'
              : 'w-full hover:bg-surface-gray-2'
        "
      >
        <BrandLogo v-model="brand" class="h-6 max-w-12 flex-shrink-0" />
        <div
          class="flex flex-1 flex-col text-left duration-300 ease-in-out truncate"
          :class="
            isCollapsed
              ? 'ml-0 w-0 overflow-hidden opacity-0'
              : 'ml-2 w-auto opacity-100'
          "
        >
          <div class="text-base-medium leading-none text-ink-gray-9 truncate">
            {{ __(brand.name || 'CRM') }}
          </div>
        </div>
        <div
          class="duration-300 ease-in-out"
          :class="
            isCollapsed
              ? 'ml-0 w-0 overflow-hidden opacity-0'
              : 'ml-2 mr-1 w-auto opacity-100'
          "
        >
          <span
            class="lucide-chevron-down size-4 text-ink-gray-5"
            aria-hidden="true"
          />
        </div>
      </button>
    </template>
  </Dropdown>
</template>

<script setup>
import BrandLogo from '@/components/BrandLogo.vue'
import { getSettings } from '@/stores/settings'
import { useAppMenu } from '@/composables/appMenu'
import { Dropdown } from 'frappe-ui'

defineProps({
  isCollapsed: { type: Boolean, default: false },
})

const { settings, brand } = getSettings()
/*
  //// Neoffice (16) — upstream 16 moved this menu to `composables/appMenu.js`, which already cleans the saved SVG
  //// icon (`sanitizeHTML(icon)`) and opens only http(s) routes (`safeRoute`): our two security ports are there,
  //// as upstream code, held by the contracts of the fork manifest. The marks below are those of version-15.
import { sanitizeHTML } from '@/utils' //// Neoffice — for the saved SVG icon of a menu row
//// Neoffice — added (upstream `develop` has the same helper in `composables/appMenu.js`): the link as an absolute
//// http(s) address, or '' for anything else, such as `javascript:`.
//// Neoffice — security port from upstream `develop` (not in version-15 at v15.1.1): the saved SVG of a menu
//// row went into `innerHTML` as it was, so `<svg onload=…>` ran for every user who opened the menu; it is
//// cleaned like every other saved HTML of this app. Drop when version-15 does it (contract `sanitizeHTML(icon)`).
//// Neoffice — security port from upstream `develop` (not in version-15 at v15.1.1): a saved route such as
//// `javascript:…` was handed to `window.open`; only an http(s) address is opened (contract `safeRoute(`).
*/
const { groups: dropdownItems } = useAppMenu(
  () => settings.value?.dropdown_items,
)
</script>

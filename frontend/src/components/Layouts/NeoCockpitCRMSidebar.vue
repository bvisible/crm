<!-- //// Neoffice — added file (no upstream equivalent): the CRM flavour of the
//// shared Neoffice chrome (NeoCockpit). DesktopLayout mounts it in place of
//// upstream's AppSidebar; it maps CRM's fixed links into contextNav and falls
//// back to AppSidebar on its own when the cockpit bundle cannot load.
//// Commit b4be8086. -->
<template>
  <AppSidebar v-if="failed" />
  <NeoCockpitBridge
    v-else
    :surface-app="surfaceApp"
    :context-nav="contextNav"
    :navigate="navigate"
    @failed="failed = true"
  />
  <!-- //// Neoffice — upstream mounts the settings window (invite a user, e-mail accounts, telephony…) in its own
  //// AppSidebar, which the cockpit replaces: with the cockpit loaded, the palette's settings entries and every link to
  //// a page of the settings opened nothing (25.12.2026). Same for the window that arranges the menu (CRM 16.11). The
  //// fallback AppSidebar mounts its own, hence the v-if. -->
  <template v-if="!failed">
    <Settings />
    <CustomizeSidebarDialog />
  </template>
</template>

<script setup>
/**
 * CRM flavor of the shared Neoffice chrome (NeoCockpit). Draws the rows of
 * upstream's own sidebar (`getSidebarSections`: the CRM's pages, the saved
 * views, what the site or the person added) as contextNav; the native
 * AppSidebar stays as an automatic fallback.
 * Recipe: neoffice ADR-015.
 */
import AppSidebar from '@/components/Layouts/AppSidebar.vue'
import NeoCockpitBridge from '@/components/NeoCockpitBridge.vue'
// //// Neoffice — the settings window and what opens it (see the template)
import Settings from '@/components/Settings/Settings.vue'
import { openSettings, showSettings } from '@/composables/settings'
// //// Neoffice — the window that arranges the menu, and the rows it arranges (CRM 16.11)
import CustomizeSidebarDialog from '@/components/CustomizeSidebar/CustomizeSidebarDialog.vue'
import {
  editor,
  openEditor as openMenuEditor,
} from '@/components/CustomizeSidebar/editor'
import { sidebarItems } from '@/stores/sidebar'
import { viewsStore } from '@/stores/views'
import { getDoctypeFromSlug } from '@/utils/doctypeRoutes'
// //// Neoffice — the rows of the menu, without the pages a sales representative does not have (see `utils/navigation.js`)
import {
  doctypeLinkKey,
  getSidebarSections,
  navigationItems,
} from '@/utils/navigation'
// //// Neoffice — the pages that apps add to the menu (`crm.api.extension_tabs.get_pages`), in a group after the CRM's own entries
import { extensionPagesStore } from '@/stores/extensionPages'

import { useRouter, useRoute } from 'vue-router'
import { ref, reactive, computed } from 'vue'

const router = useRouter()
const views = viewsStore()
const extensionPages = extensionPagesStore()
const route = useRoute()
const failed = ref(false)

const surfaceApp = {
  name: 'crm',
  title: 'CRM',
  logo: '/assets/crm/images/logo.svg',
}

//// Neoffice — what this menu knows of the CRM's own pages, by route name. `icon`: upstream draws icon COMPONENTS, the cockpit
//// takes the names it knows (« house » and « target » are not among them and drew an empty circle: « home », and « crm », which
//// is the target). `detail`: the router name of the single-record route that belongs to a list entry, so that opening one
//// record keeps its list highlighted.
//// Each label is a literal __() call made when the menu is drawn: the cockpit showed these entries in English (« Leads »,
//// « Deals », « Call Logs »…) under a French page, and a literal is what the catalogue extraction finds (07.10).
const PAGES = {
  Home: { label: () => __('Home'), icon: 'lucide-home' },
  Dashboard: { label: () => __('Dashboard'), icon: 'lucide-layout-dashboard' },
  Leads: { label: () => __('Leads'), icon: 'crm', detail: 'Lead' },
  Deals: { label: () => __('Deals'), icon: 'lucide-hand-coins', detail: 'Deal' },
  Contacts: {
    label: () => __('Contacts'),
    icon: 'lucide-contact',
    detail: 'Contact',
  },
  Organizations: {
    label: () => __('Organizations'),
    icon: 'lucide-building',
    detail: 'Organization',
  },
  Notes: { label: () => __('Notes'), icon: 'lucide-sticky-note' },
  //// Neoffice — named after the CRM: the row above these ones is « Tasks », the tasks between colleagues, the same in
  //// every application, and two rows of one name in one menu were two different lists (23.12.2026)
  Tasks: { label: () => __('CRM tasks'), icon: 'lucide-check-square' },
  'Call Logs': { label: () => __('Call Logs'), icon: 'lucide-phone' },
}

function navigate(r) {
  if (!r) return
  if (r.startsWith('/app') || r.startsWith('http')) window.location.href = r
  else router.push(r)
}

//// Neoffice — added (CRM 16.11): the row of the page on screen, by the keys `getSidebarSections` gives. A saved view's key is
//// its name (a number there, a text in the address), a page's its route name, any other document's `doctype:<name>`.
const sections = computed(() => getSidebarSections(sidebarItems.value, views))
const activeKey = computed(() => {
  //// Neoffice — a view the menu does not show leaves its page lit
  const view = route.query?.view && String(route.query.view)
  const hasRow = (key) =>
    sections.value.some((section) =>
      section.views.some((link) => String(link.key) === key),
    )
  if (view && hasRow(view)) return view
  if (['Generic List', 'Generic Record'].includes(route.name)) {
    const doctype = getDoctypeFromSlug(route.params.slug)
    if (doctype) return doctypeLinkKey(doctype)
  }
  //// Neoffice — the exact router name, or the detail route a page owns. The first version tested
  //// String(currentName).startsWith(item.to), the wrong way round ('Lead'.startsWith('Leads') is false): opening a record
  //// un-highlighted the whole menu instead of keeping its list lit.
  const page = Object.keys(PAGES).find((name) => PAGES[name].detail === route.name)
  return page || route.name
})

//// Neoffice — a row as the cockpit draws it. A page keeps the words and the icon of PAGES unless someone renamed it.
function menuRow(link) {
  const page = PAGES[link.to.name]
  const isPage = Boolean(page) && link.key === link.to.name
  const own = navigationItems.find((item) => item.route === link.key)?.label
  const isRenamed = own !== link.label && __(own) !== link.label
  return {
    label: isPage && !isRenamed ? page.label() : __(link.label),
    icon: menuIcon(link.icon) || page?.icon || 'lucide-layout-grid',
    active: String(link.key) === activeKey.value,
    onClick: () => router.push(link.to),
  }
}

//// Neoffice — an icon someone chose is a lucide name; a component or an emoji is none, and the row takes its page's
function menuIcon(icon) {
  if (typeof icon !== 'string' || !/^[a-z][a-z0-9-]+$/.test(icon)) return ''
  if (icon === 'table') return '' // upstream's own default for a document's row
  return icon.startsWith('lucide-') ? icon : `lucide-${icon}`
}

//// Neoffice — a section folds as in upstream's sidebar: open or closed as it was arranged, then as the person leaves it
const folded = reactive({})
const isFolded = (section) => folded[section.key] ?? !section.opened

function menuSection(section) {
  return {
    ...(section.hideLabel ? {} : { label: __(section.name) }),
    ...(section.collapsible && !section.hideLabel
      ? {
          collapsed: isFolded(section),
          onToggle: () => (folded[section.key] = !isFolded(section)),
        }
      : {}),
    items: section.views.map(menuRow),
  }
}

const contextNav = computed(() => {
  const currentName = route.name
  //// Neoffice — the pages an app adds (the hub's funnel and cards, for its managers), each lit on its own route
  const pages = (extensionPages.pages.data || []).map((page) => ({
    label: page.label,
    icon: page.icon || 'lucide-layout-grid',
    active: currentName === 'TeamPage' && route.params.name === page.name,
    onClick: () =>
      router.push({ name: 'TeamPage', params: { name: page.name } }),
  }))
  return [
    ...sections.value.map(menuSection),
    //// Neoffice — a group of their own, only when an app adds a page
    ...(pages.length ? [{ items: pages }] : []),
    {
      items: [
        //// Neoffice — the way to the window that arranges this menu (upstream: the menu under its own logo, not drawn here)
        {
          label: __('Customize sidebar'),
          icon: 'lucide-sliders-horizontal',
          active: editor.open,
          onClick: () => openMenuEditor(),
        },
        //// Neoffice — the way to the settings window, which upstream keeps in the user menu of its own sidebar. Named after
        //// the CRM, like the tasks above: « Settings » alone is Neoffice's own, one row of the same menu away.
        {
          label: __('CRM settings'),
          icon: 'lucide-settings',
          active: showSettings.value,
          onClick: () => openSettings(),
        },
      ],
    },
  ]
})
</script>

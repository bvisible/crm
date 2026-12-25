import { computed, ref, watch } from 'vue'

export const mobileSidebarOpened = ref(false)

let afterMobileSidebarClosed = null

// A callback whose close never finished (drawer unmounted mid-transition)
// must not fire on a later, unrelated close.
watch(mobileSidebarOpened, (opened) => {
  if (opened) afterMobileSidebarClosed = null
})

// The drawer traps focus until its leave transition ends, so anything that
// needs focus (like a dialog) must wait for it to be gone.
export function closeMobileSidebar(then) {
  if (!mobileSidebarOpened.value) return then?.()
  afterMobileSidebarClosed = then
  mobileSidebarOpened.value = false
}

export function onMobileSidebarClosed() {
  afterMobileSidebarClosed?.()
  afterMobileSidebarClosed = null
}

export const isMobileView = computed(() => window.innerWidth < 768)

export const showSettings = ref(false)

export const disableSettingModalOutsideClick = ref(false)

export const activeSettingsPage = ref('')

//// Neoffice — four pages of the settings show a document of Frappe that a manager of the CRM may not read (upstream
//// shows them to every « Sales Manager »): « Defaults » crashed into a blank page; « Accounts », « Assignment Rules »
//// and, on Frappe 16, « Workflow Automations » said there was none. Where only Administrator is System Manager,
//// everybody met it. The boot (`crm/www/crm.py`) names the documents the person cannot read; their pages leave the
//// window and the command palette. To drop when upstream asks for the right itself.
const DOCUMENT_OF_PAGE = {
  Defaults: 'System Settings',
  Accounts: 'Email Account',
  'Assignment Rules': 'Assignment Rule',
  'Workflow Automations': 'Automation Flow', //// Neoffice — the engine of Frappe 16
}

export function canOpenSettingsPage(page) {
  return !window.unreadable_settings?.includes(DOCUMENT_OF_PAGE[page])
}

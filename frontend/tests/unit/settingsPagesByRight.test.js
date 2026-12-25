// //// Neoffice — added file (no upstream equivalent): upstream shows every page of the settings to a « Sales Manager »,
// //// the one it cannot read crashed into a blank page (25.12.2026).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp, h, nextTick } from 'vue'

vi.mock('@/stores/users', () => ({
  usersStore: () => ({
    isManager: () => true,
    getUser: () => ({ full_name: 'Manager' }),
  }),
}))
vi.mock('@/composables/whatsapp', () => ({
  isWhatsappInstalled: { value: false },
  isWhatsAppInstalled: { value: false },
}))
vi.mock('frappe-ui', async (original) => {
  const { h } = await import('vue')
  return {
    ...(await original()),
    Avatar: { render: () => null },
    SidebarItem: {
      props: ['label'],
      render() {
        return h('i', { class: 'page' }, this.label)
      },
    },
    Dialog: {
      Title: { render: () => null },
      render() {
        return h('div', this.$slots.default?.())
      },
    },
  }
})
// the pages themselves are not what is tried here
for (const page of [
  'Users',
  'Hierarchy/Hierarchy',
  'InviteUserPage',
  'Profile/ProfilePage',
  'PreferencesSettings',
  'WhatsAppSettings',
  'ERPNextSettings',
  'LeadSyncing/LeadSyncSourcePage',
  'DefaultsSettings',
  'BrandSettings',
  'HomeActions',
  'AppMenu/AppMenuSettings',
  'Forms/FormsSettings',
  'GeneralSettings',
  'Enrichment/EnrichmentSettings',
  'DashboardSettings',
  'WorkflowAutomations/WorkflowAutomationPage',
  'EmailTemplate/EmailTemplatePage',
  'Telephony/TelephonyPage',
  'EmailConfig',
  'AssignmentRules/AssignmentRulePage',
  'Sla/SlaConfig',
])
  vi.doMock(`@/components/Settings/${page}.vue`, () => ({
    default: { render: () => null },
  }))

let app
let root

async function pagesFor(unreadable) {
  window.unreadable_settings = unreadable
  vi.resetModules()
  const { showSettings, canOpenSettingsPage } = await import(
    '@/composables/settings'
  )
  const { default: Settings } = await import(
    '@/components/Settings/Settings.vue'
  )
  showSettings.value = true
  app = createApp({ render: () => h(Settings) })
  app.config.globalProperties.__ = (words) => words
  app.mount(root)
  await nextTick()
  return {
    shown: [...root.querySelectorAll('.page')].map((row) => row.textContent),
    canOpenSettingsPage,
  }
}

beforeEach(() => {
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(() => {
  app?.unmount()
  root.remove()
  delete window.unreadable_settings
})

const DEPENDENT = ['Defaults', 'Accounts', 'Assignment Rules']

describe('the pages of the settings follow the rights of the person', () => {
  it('leaves out the pages whose document cannot be read', async () => {
    const { shown } = await pagesFor([
      'System Settings',
      'Email Account',
      'Assignment Rule',
    ])
    expect(shown).toContain('Invite User')
    expect(shown.filter((page) => DEPENDENT.includes(page))).toEqual([])
  })

  it('leaves out only the one refused', async () => {
    const { shown } = await pagesFor(['System Settings'])
    expect(shown).not.toContain('Defaults')
    expect(shown).toEqual(
      expect.arrayContaining(['Accounts', 'Assignment Rules']),
    )
  })

  it('shows them all to who may read them, or when the boot says nothing', async () => {
    const { shown } = await pagesFor(undefined)
    expect(shown).toEqual(expect.arrayContaining(DEPENDENT))
  })
})

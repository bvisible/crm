// //// Neoffice — added file (no upstream equivalent): upstream shows every page of the settings to a « Sales Manager »,
// //// the one it cannot read crashed into a blank page (25.12.2026).
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/router', () => ({
  default: {
    beforeEach: () => {},
    afterEach: () => {},
    onError: () => {},
    currentRoute: { value: { hash: '', path: '/', query: {} } },
  },
}))
vi.mock('@/stores/users', () => ({
  usersStore: () => ({
    isManager: () => true,
    getUser: () => ({ full_name: 'Manager' }),
  }),
}))
vi.mock('@/composables/whatsapp', () => ({
  isWhatsAppInstalled: { value: false },
}))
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

async function pagesFor(unreadable) {
  window.unreadable_settings = unreadable
  window.has_automation_engine = true
  vi.resetModules()
  const { canOpenSettingsPage } = await import('@/composables/settings')
  const { useSettingsTabs } = await import('@/components/Settings/settingsTabs')
  const { pages, getVisiblePage } = useSettingsTabs()
  return {
    shown: pages.value.map((page) => page.label),
    getVisiblePage,
    canOpenSettingsPage,
  }
}

afterEach(() => {
  delete window.unreadable_settings
  delete window.has_automation_engine
})

const DEPENDENT = [
  'Defaults',
  'Accounts',
  'Workflow Automations',
  'Assignment Rules',
]
const DOCUMENTS = [
  'System Settings',
  'Email Account',
  'Automation Flow',
  'Assignment Rule',
]

// each reads the settings' modules anew: more than the usual 5 s on a busy machine
const SLOW = { timeout: 60_000 }

describe(
  'the pages of the settings follow the rights of the person',
  SLOW,
  () => {
    it('leaves out the pages whose document cannot be read', async () => {
      const { shown } = await pagesFor(DOCUMENTS)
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

    it('does not open a page left out by its address either', async () => {
      const { getVisiblePage } = await pagesFor(DOCUMENTS)
      expect(getVisiblePage('defaults')?.key).not.toBe('defaults')
      expect(getVisiblePage('email-accounts')?.key).not.toBe('email-accounts')
    })

    it('answers the same for the label the palette uses', async () => {
      const { canOpenSettingsPage } = await pagesFor(DOCUMENTS)
      for (const page of DEPENDENT)
        expect(canOpenSettingsPage(page)).toBe(false)
      expect(canOpenSettingsPage('Users')).toBe(true)
    })

    it('shows them all to who may read them, or when the boot says nothing', async () => {
      const { shown } = await pagesFor(undefined)
      expect(shown).toEqual(expect.arrayContaining(DEPENDENT))
    })
  },
)

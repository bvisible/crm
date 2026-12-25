// //// Neoffice — added file (no upstream equivalent): with our cockpit in place of upstream's AppSidebar, the settings window
// //// was mounted nowhere and nothing led to it (25.12.2026).
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createApp, defineComponent, h, nextTick } from 'vue'
import { showSettings } from '@/composables/settings'
import NeoCockpitCRMSidebar from '@/components/Layouts/NeoCockpitCRMSidebar.vue'

const bridge = vi.hoisted(() => ({ props: null, emit: null }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ name: 'Leads', params: {} }),
}))
vi.mock('@/utils/navigation', () => ({ HIDDEN_FOR_REPRESENTATIVES: ['Deals'] }))
vi.mock('@/stores/users', () => ({
  usersStore: () => ({ isRepresentative: () => false }),
}))
vi.mock('@/stores/extensionPages', () => ({
  extensionPagesStore: () => ({ pages: { data: [] } }),
}))
vi.mock('@/components/Settings/Settings.vue', async () => {
  const { h } = await import('vue')
  return { default: { render: () => h('div', { id: 'settings-window' }) } }
})
vi.mock('@/components/Layouts/AppSidebar.vue', async () => {
  const { h } = await import('vue')
  return { default: { render: () => h('div', { id: 'upstream-sidebar' }) } }
})
vi.mock('@/components/NeoCockpitBridge.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      props: ['surfaceApp', 'contextNav', 'navigate'],
      emits: ['failed'],
      setup(props, { emit }) {
        bridge.props = props
        bridge.emit = emit
        return () => h('div', { id: 'cockpit' })
      },
    },
  }
})

let app
let root

beforeEach(() => {
  showSettings.value = false
  root = document.createElement('div')
  document.body.append(root)
  app = createApp(
    defineComponent({ setup: () => () => h(NeoCockpitCRMSidebar) }),
  )
  app.mount(root)
})
afterEach(() => {
  app.unmount()
  root.remove()
})

const rows = () => bridge.props.contextNav.flatMap((group) => group.items)

describe('the CRM under the Neoffice menu', () => {
  it('mounts the settings window once', () => {
    expect(root.querySelectorAll('#settings-window')).toHaveLength(1)
  })

  it('ends its menu with the way to the settings', async () => {
    const last = rows().at(-1)
    expect(last.label).toBe('CRM settings')
    last.onClick()
    await nextTick()
    expect(showSettings.value).toBe(true)
    expect(rows().at(-1).active).toBe(true)
  })

  it("leaves the window to upstream's sidebar when the cockpit fails", async () => {
    bridge.emit('failed')
    await nextTick()
    expect(root.querySelector('#upstream-sidebar')).not.toBeNull()
    expect(root.querySelector('#settings-window')).toBeNull()
  })
})

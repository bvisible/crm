// //// Neoffice — added file (no upstream equivalent): with our cockpit in place of upstream's AppSidebar, the settings window
// //// was mounted nowhere and nothing led to it (25.12.2026). The menu also draws upstream's own rows: its pages, the saved
// //// views, what the site or the person added (CRM 16.11).
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest'
import { createApp, defineComponent, h, nextTick, reactive } from 'vue'

const bridge = vi.hoisted(() => ({ props: null, emit: null }))
const state = vi.hoisted(() => ({
  representative: false,
  route: null,
  push: null,
  publicViews: [],
  openSettings: null,
}))

vi.mock('vue-router', async (original) => ({
  ...(await original()),
  useRouter: () => ({ push: (to) => state.push(to) }),
  useRoute: () => state.route,
}))
vi.mock('@/router', () => ({
  default: { hasRoute: () => true, currentRoute: { value: { hash: '' } } },
}))
vi.mock('@/composables/settings', async () => {
  const { ref } = await import('vue')
  const showSettings = ref(false)
  state.openSettings = () => (showSettings.value = true)
  return { showSettings, openSettings: () => state.openSettings() }
})
vi.mock('@/stores/users', () => ({
  usersStore: () => ({ isRepresentative: () => state.representative }),
}))
vi.mock('@/stores/views', () => ({
  viewsStore: () => ({
    getView: () => null,
    getPublicViews: () => state.publicViews,
    getPinnedViews: () => [],
  }),
}))
vi.mock('@/stores/extensionPages', () => ({
  extensionPagesStore: () => ({ pages: { data: [] } }),
}))
vi.mock('@/components/CustomizeSidebar/editor', async () => {
  const { reactive } = await import('vue')
  const editor = reactive({ open: false })
  return { editor, openEditor: () => (editor.open = true) }
})
vi.mock('@/components/CustomizeSidebar/CustomizeSidebarDialog.vue', async () => {
  const { h } = await import('vue')
  return { default: { render: () => h('div', { id: 'menu-window' }) } }
})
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

const { showSettings } = await import('@/composables/settings')
const { sidebarItems } = await import('@/stores/sidebar')
const { editor } = await import('@/components/CustomizeSidebar/editor')
const { default: NeoCockpitCRMSidebar } = await import(
  '@/components/Layouts/NeoCockpitCRMSidebar.vue'
)
const STANDARD = sidebarItems.value

let app
let root

function mount(route = { name: 'Leads', params: {}, query: {} }) {
  state.route = reactive(route)
  app = createApp(
    defineComponent({ setup: () => () => h(NeoCockpitCRMSidebar) }),
  )
  app.mount(root)
}

beforeEach(() => {
  Object.assign(state, {
    representative: false,
    publicViews: [],
    push: vi.fn(),
  })
  showSettings.value = false
  editor.open = false
  sidebarItems.value = STANDARD
  root = document.createElement('div')
  document.body.append(root)
})
afterEach(() => {
  app.unmount()
  root.remove()
  delete window.doctype_slugs
})

const rows = () => bridge.props.contextNav.flatMap((group) => group.items)
const labels = () => rows().map((row) => row.label)
const lit = () =>
  rows()
    .filter((row) => row.active)
    .map((row) => row.label)

describe('the CRM under the Neoffice menu', () => {
  it('mounts the settings window and the window of the menu once', () => {
    mount()
    expect(root.querySelectorAll('#settings-window')).toHaveLength(1)
    expect(root.querySelectorAll('#menu-window')).toHaveLength(1)
  })

  it('ends its menu with the way to the settings', async () => {
    mount()
    const last = rows().at(-1)
    expect(last.label).toBe('CRM settings')
    last.onClick()
    await nextTick()
    expect(showSettings.value).toBe(true)
    expect(rows().at(-1).active).toBe(true)
  })

  it('leads to the window that arranges the menu', async () => {
    mount()
    const row = rows().find((item) => item.label === 'Customize sidebar')
    row.onClick()
    await nextTick()
    expect(rows().find((item) => item.label === row.label).active).toBe(true)
  })

  it("leaves both windows to upstream's sidebar when the cockpit fails", async () => {
    mount()
    bridge.emit('failed')
    await nextTick()
    expect(root.querySelector('#upstream-sidebar')).not.toBeNull()
    expect(root.querySelector('#settings-window')).toBeNull()
    expect(root.querySelector('#menu-window')).toBeNull()
  })
})

describe("the rows of the CRM's menu", () => {
  it('are the pages of the CRM, the tasks named after it', () => {
    mount()
    expect(labels().slice(0, 9)).toEqual([
      'Home',
      'Dashboard',
      'Leads',
      'Deals',
      'Contacts',
      'Organizations',
      'Notes',
      'CRM tasks',
      'Call Logs',
    ])
    expect(rows().every((row) => typeof row.icon === 'string')).toBe(true)
  })

  it('leave out what a sales representative does not have', () => {
    state.representative = true
    state.publicViews = [
      { name: 7, label: 'Big deals', route_name: 'Deals', type: 'list' },
      { name: 8, label: 'New leads', route_name: 'Leads', type: 'list' },
    ]
    mount()
    expect(labels()).not.toContain('Deals')
    expect(labels()).not.toContain('Contacts')
    expect(labels()).not.toContain('Organizations')
    expect(labels()).not.toContain('Big deals')
    expect(labels()).toContain('New leads')
  })

  it('keep a list lit while one of its records is open', () => {
    mount({ name: 'Lead', params: { leadId: 'L-1' }, query: {} })
    expect(lit()).toEqual(['Leads'])
  })

  it('light a saved view of the menu, and the page of a view it does not show', () => {
    state.publicViews = [
      { name: 8, label: 'New leads', route_name: 'Leads', type: 'list' },
    ]
    mount({ name: 'Leads', params: {}, query: { view: '8' } })
    expect(lit()).toEqual(['New leads'])
    app.unmount()
    mount({ name: 'Leads', params: {}, query: { view: '99' } })
    expect(lit()).toEqual(['Leads'])
  })

  it('fold a section as it was arranged, then as the person leaves it', async () => {
    state.publicViews = [
      { name: 8, label: 'New leads', route_name: 'Leads', type: 'list' },
    ]
    sidebarItems.value = STANDARD.map((item) =>
      item.key === 'public_views' ? { ...item, keep_closed: 1 } : item,
    )
    mount()
    const section = () =>
      bridge.props.contextNav.find((group) => group.label === 'Public Views')
    expect(section().collapsed).toBe(true)
    section().onToggle()
    await nextTick()
    expect(section().collapsed).toBe(false)
  })

  it('show the list of another document the site added, lit on its records too', () => {
    window.doctype_slugs = { 'site-visit': 'Site Visit' }
    sidebarItems.value = [
      ...STANDARD,
      {
        key: 'x',
        type: 'Link',
        link_type: 'DocType',
        link_to: 'Site Visit',
        label: 'Visits',
        child: 0,
      },
    ]
    mount({ name: 'Generic Record', params: { slug: 'site-visit' }, query: {} })
    expect(lit()).toEqual(['Visits'])
  })

  it('keep the words and the icon someone gave a page', () => {
    sidebarItems.value = STANDARD.map((item) =>
      item.key === 'leads'
        ? { ...item, label: 'Prospects', icon: 'rocket' }
        : item,
    )
    mount()
    const row = rows().find((item) => item.label === 'Prospects')
    expect(row.icon).toBe('lucide-rocket')
  })
})

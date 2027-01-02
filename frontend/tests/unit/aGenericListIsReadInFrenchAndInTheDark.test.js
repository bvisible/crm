//// Neoffice — added file (no upstream equivalent): what CRM 16.11's generic lists showed on our screens. An empty list read
//// « Aucun Organisation CRM pour l'instant » and the organization of a contact was black on black in dark mode.
import { createApp, h, ref } from 'vue'

vi.mock('frappe-ui', async () => {
  const { h } = await import('vue')
  return { Avatar: { render: () => h('i') }, Skeleton: {} }
})
vi.mock('@/stores/organizations', () => ({
  organizationsStore: () => ({ getOrganization: () => null }),
}))
vi.mock('@/components/Modals/ContactModal.vue', () => ({ default: {} }))
vi.mock('@/utils/genericList', () => ({ getBulkActionOptions: () => [] }))
vi.mock('@/components/PullToRefresh.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    },
  }
})
for (const path of [
  '@/components/Kanban/SplitFieldPicker.vue',
  '@/components/Kanban/phone/PhoneKanban.vue',
  '@/components/ListBulkActions.vue',
  '@/components/ListViews/phone/PhoneListControls.vue',
  '@/components/ListViews/phone/PhoneListRows.vue',
  '@/components/ListViews/phone/PhoneSelectionBar.vue',
])
  vi.doMock(path, () => ({ default: { render: () => null } }))

const { Contact } = await import('@/doctypes/contact/list.js')
const { default: PhoneGenericList } = await import(
  '@/components/ListViews/phone/PhoneGenericList.vue'
)

const FRENCH = {
  Organizations: 'Organisations',
  'CRM Organization': 'Organisation CRM',
  'No matching records': 'Aucune fiche correspondante',
  'No {0} yet': 'Aucun {0} pour le moment',
  'No {0} yet:CRM linked records': "{0} : rien pour l'instant",
}
const english = globalThis.__
const french = (text, args = [], context) =>
  (FRENCH[`${text}:${context}`] || FRENCH[text] || text).replace(
    /\{(\d)\}/g,
    (_, i) => args[i],
  )
beforeEach(() => {
  globalThis.__ = french
})
afterEach(() => {
  globalThis.__ = english
})

function draw(component, props) {
  const host = document.createElement('div')
  const app = createApp({ render: () => h(component, props) })
  app.config.globalProperties.__ = french
  app.component('Button', { render: () => null })
  app.mount(host)
  return host
}

const emptyList = (isFiltered) =>
  draw(PhoneGenericList, {
    view: {
      doctype: 'CRM Organization',
      conditions: ref([]),
      filters: ref({}),
      orderBy: ref(''),
      loading: ref(false),
      error: ref(null),
      settings: { columns: [] },
      listModel: {},
    },
    viewType: 'list',
    menu: { currentView: {} },
    isLoaded: true,
    isFiltered,
  }).textContent

it('an empty list is named as its page is', () => {
  expect(emptyList(false)).toContain("Organisations : rien pour l'instant")
  expect(emptyList(false)).not.toContain('CRM')
})

it('a list whose filters leave nothing says so, as on a computer', () => {
  expect(emptyList(true)).toContain('Aucune fiche correspondante')
})

it('the organization of a contact has the colour of the other cells', () => {
  const list = new Contact()
  list.onRender()
  const [{ component }] = list.columns
  const name = draw(component, { value: 'Acme' }).querySelector('span')
  expect(name.textContent).toBe('Acme')
  expect(name.className).toContain('text-ink-gray-7')
})

//// Neoffice — added file (no upstream equivalent): an empty tab of a contact or of an organization carries the button that
//// makes the first deal or the first contact, on a computer and on a phone, and a tab is known by its name in every
//// language. Our own pages did it until upstream's generic record page replaced them (v16.11.0); this plays that page's
//// pieces, with the lists the two doctype scripts declare, in French.
import { toLinkedListTab, getPanelLinkedListTabs } from '@/utils/pageExtensions'
import { createApp, h, nextTick, reactive } from 'vue'

const { create, server } = vi.hoisted(() => ({
  create: vi.fn(),
  server: { permissions: {} },
}))
vi.mock('frappe-ui', async () => {
  const { h } = await import('vue')
  const Button = {
    props: ['label'],
    setup: (props) => () => h('button', props.label),
  }
  return {
    Button,
    // a menu, drawn open
    Dropdown: {
      props: ['options'],
      setup: (props) => () =>
        h(
          'div',
          props.options.map(({ label, onClick }) =>
            h('button', { onClick }, label),
          ),
        ),
    },
    LoadingIndicator: {},
    Skeleton: {},
    call: vi.fn(),
    toast: {},
    createResource: () => ({
      loading: false,
      reload: vi.fn(),
      data: { records: [], total: 0, permissions: server.permissions },
    }),
  }
})
vi.mock('@/components/Icon.vue', () => ({ default: { render: () => null } }))
vi.mock('@/components/DropdownSheet.vue', async () => {
  const { h } = await import('vue')
  return {
    default: {
      props: ['options'],
      setup: (props) => () =>
        h(
          'div',
          props.options.map(({ label, onClick }) =>
            h('button', { onClick }, label),
          ),
        ),
    },
  }
})
vi.mock('@/components/GenericRecord/LinkExistingDialog.vue', () => ({
  default: { render: () => null },
}))
vi.mock('@/components/ListViews/GenericListView.vue', () => ({ default: {} }))
vi.mock('@/components/ListViews/phone/PhoneListRow.vue', () => ({
  default: {},
}))
vi.mock('@/components/Contacts/ContactList.vue', () => ({ default: {} }))
vi.mock('@/components/EnrichFromWebsite.vue', () => ({ default: {} }))
vi.mock('@/components/Modals/ContactModal.vue', () => ({ default: {} }))
vi.mock('@/composables/telephony', () => ({ callEnabled: { value: false } }))
vi.mock('@/composables/addressField', () => ({
  getAddressFieldProperties: () => ({}),
}))
vi.mock('@/composables/useContactFields', () => ({
  useContactFields: () => () => ({ options: [] }),
}))
vi.mock('@/stores/global', () => ({ globalStore: () => ({}) }))
vi.mock('@/stores/meta', () => ({
  getMeta: () => ({ doctypeMeta: { value: { fields: [] } } }),
}))
vi.mock('@/data/document', () => ({
  useDocument: () => ({ document: { doc: {} } }),
}))
// the create of the linked doctype's list script: DealModal, ContactModal
vi.mock('@/data/listScript', () => ({
  useListScript: () => ({}),
  useListCreate: () => ({ create, dialog: { show: false } }),
}))

const { Button } = await import('frappe-ui')
const { useLinkedLists } = await import('@/data/linkedList')
const { Contact } = await import('@/doctypes/contact/record.js')
const { CRMOrganization } = await import(
  '@/doctypes/crm_organization/record.js'
)
const { default: LinkedListTab } = await import(
  '@/components/GenericRecord/LinkedListTab.vue'
)
const { default: LinkedListPanel } = await import(
  '@/components/GenericRecord/LinkedListPanel.vue'
)
const { default: LinkedListPhone } = await import(
  '@/components/GenericRecord/phone/LinkedListPhone.vue'
)

const FRENCH = {
  Deal: 'Affaire',
  Deals: 'Affaires',
  'New Deal': 'Nouvelle affaire',
  'New Contact': 'Nouveau contact',
  'New {0}': 'Nouveau(elle) {0}',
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
  create.mockReset()
  server.permissions = { create: true, write: true }
  globalThis.__ = french
})
afterEach(() => {
  globalThis.__ = english
})

// a record as its doctype script sets it up
function open(Script, doc, answer = 0) {
  const controller = new Script()
  Object.assign(controller, {
    doc,
    setFieldProperties: () => {},
    call: vi.fn().mockResolvedValue(answer),
  })
  controller.onRender()
  return controller
}

// one of its linked lists, drawn as the record page draws it
async function draw(component, tab, docname, props = {}) {
  const host = document.createElement('div')
  const list = useLinkedLists().getLinkedList(tab.linkedList, docname)
  const app = createApp({
    render: () =>
      h(component, {
        ...toLinkedListTab(tab, component, docname).props,
        ...props,
        linkedList: reactive(list),
      }),
  })
  app.config.globalProperties.__ = french
  app.component('Button', Button)
  app.mount(host)
  await nextTick()
  const buttons = [...host.querySelectorAll('button')]
  return {
    text: host.textContent,
    button: (label) => buttons.find((b) => b.textContent.trim() === label),
  }
}

const made = () => vi.waitFor(() => expect(create).toHaveBeenCalledTimes(1))
const jane = { name: 'Jane', company_name: 'Acme' }

describe.each([
  ['on a computer', LinkedListTab],
  ['on a phone', LinkedListPhone],
])('an empty tab offers to make the first one, %s', (_, component) => {
  it('a contact: its deal, with the contact and its organization', async () => {
    const [deals] = open(Contact, jane, 1).tabs
    const drawn = await draw(component, deals, 'Jane')
    expect(drawn.text).toContain("Affaires : rien pour l'instant")
    drawn.button('Nouvelle affaire').click()
    await made()
    expect(create).toHaveBeenCalledWith({
      contact: 'Jane',
      organization: 'Acme',
    })
  })

  it('a contact of a company the CRM does not know: the deal will create it', async () => {
    const [deals] = open(Contact, jane, 0).tabs
    const drawn = await draw(component, deals, 'Jane')
    drawn.button('Nouvelle affaire').click()
    await made()
    expect(create).toHaveBeenCalledWith({
      contact: 'Jane',
      organization_name: 'Acme',
    })
  })

  it('an organization: its deal', async () => {
    const [deals] = open(CRMOrganization, { name: 'Acme' }).tabs
    const drawn = await draw(component, deals, 'Acme')
    drawn.button('Nouvelle affaire').click()
    await made()
    expect(create).toHaveBeenCalledWith({ organization: 'Acme' })
  })

  it('whoever may not create one is not offered it', async () => {
    server.permissions = { create: false, write: false }
    const [deals] = open(CRMOrganization, { name: 'Acme' }).tabs
    const drawn = await draw(component, deals, 'Acme')
    expect(drawn.button('Nouvelle affaire')).toBeUndefined()
  })
})

describe('the contacts of an organization', () => {
  const sections = () => open(CRMOrganization, { name: 'Acme' }).panelSections

  it('on a computer: in the side panel', async () => {
    const [contacts] = sections()
    const title = 'Contacts'
    const drawn = await draw(LinkedListPanel, contacts, 'Acme', { title })
    expect(drawn.text).toContain("Contacts : rien pour l'instant")
    drawn.button('Nouveau contact').click()
    await made()
    expect(create).toHaveBeenCalledWith({ company_name: 'Acme' })
  })

  it('on a phone: in a tab of their own', async () => {
    const [contacts] = getPanelLinkedListTabs(sections())
    const drawn = await draw(LinkedListPhone, contacts, 'Acme')
    drawn.button('Nouveau contact').click()
    await made()
    expect(create).toHaveBeenCalledWith({ company_name: 'Acme' })
  })
})

// the label of a tab is translated (« Affaires »): compared to an English word, the tab stayed blank, deals or not
it('a tab is known by its name and its list, in every language', () => {
  for (const controller of [
    open(Contact, jane),
    open(CRMOrganization, { name: 'Acme' }),
  ]) {
    const [deals] = controller.tabs
    expect(deals.name).toBe('Deals')
    expect(deals.linkedList.doctype).toBe('CRM Deal')
    expect(controller.tabOrder[0]).toBe('deals')
  }
})

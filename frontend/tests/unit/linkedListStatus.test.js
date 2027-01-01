//// Neoffice — added file (no upstream equivalent).
// The deals of a contact and of an organization: their status is in the reader's language and keeps its dot. The
// column of a linked list comes as { type: 'Link' } without the doctype it links to, so « Lost » stayed in English.
import GenericCell from '@/components/ListViews/GenericCell.vue'
import { getPhoneLine } from '@/utils/genericListPhone'
import { createApp, h } from 'vue'

vi.mock('@/composables/useTimelinePreferences', () => ({
  timestampCell: () => ({}),
}))
vi.mock('@/stores/session', () => ({
  sessionStore: () => ({ user: 'ann@x.com' }),
}))
vi.mock('@/stores/statuses', () => ({
  statusesStore: () => ({
    getDealStatus: (name) => ({ name, color: `deal-${name}` }),
    getLeadStatus: (name) => ({ name, color: `lead-${name}` }),
  }),
}))

const FRENCH = { Lost: 'Perdu', New: 'Nouveau' }
const metaOf = (options) => ({
  fields: [{ fieldname: 'status', fieldtype: 'Link', options }],
})

function draw(column, record, meta) {
  const root = document.createElement('div')
  const app = createApp({
    render: () => h(GenericCell, { column, record, options: { meta } }),
  })
  app.config.globalProperties.__ = globalThis.__
  app.mount(root)
  const drawn = {
    text: root.textContent.trim(),
    dot: root.querySelector('svg')?.getAttribute('class') || '',
  }
  app.unmount()
  return drawn
}

describe('the status of a linked record', () => {
  const english = globalThis.__
  beforeEach(() => {
    globalThis.__ = (word) => FRENCH[word] || word
    window.translated_doctypes = ['CRM Deal Status', 'CRM Lead Status']
  })
  afterEach(() => {
    globalThis.__ = english
    delete window.translated_doctypes
  })

  // as crm.api.linked_list answers: no `options`
  const column = { key: 'status', label: 'Statut', type: 'Link' }

  it('reads in the language of the reader, with its dot', () => {
    const deal = draw(column, { status: 'Lost' }, metaOf('CRM Deal Status'))
    expect(deal.text).toBe('Perdu')
    expect(deal.dot).toContain('deal-Lost')
    const lead = draw(column, { status: 'New' }, metaOf('CRM Lead Status'))
    expect(lead.text).toBe('Nouveau')
    expect(lead.dot).toContain('lead-New')
  })

  it('leaves the name of any other record as it is, without a dot', () => {
    const other = draw(column, { status: 'Lost' }, metaOf('Territory'))
    expect(other).toEqual({ text: 'Lost', dot: '' })
    const named = draw(
      { key: 'organization', type: 'Link' },
      { organization: 'Lost' },
      metaOf('CRM Deal Status'),
    )
    expect(named).toEqual({ text: 'Lost', dot: '' })
  })

  it('reads the same on a phone', () => {
    const options = { meta: metaOf('CRM Deal Status') }
    expect(getPhoneLine({ status: 'Lost' }, [column], options)).toBe('Perdu')
  })
})

//// Neoffice — added file (no upstream equivalent): an empty tab of a contact or of an organization carries the button that
//// makes the first deal or the first contact. Upstream named the button of the head, and its phone pages had none at all.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'

vi.mock('@/components/Icon.vue', () => ({ default: { template: '<i />' } }))

const { default: EmptyState } =
  await import('@/components/ListViews/EmptyState.vue')

const page = (name) =>
  readFileSync(resolve(import.meta.dirname, `../../src/pages/${name}.vue`), 'utf8')

const emptyStateOf = (source) => {
  const at = source.indexOf('<EmptyState')
  return source.slice(at, source.indexOf('/>', at))
}

const drawn = async (props) => {
  const host = document.createElement('div')
  const app = createApp(EmptyState, props)
  app.config.globalProperties.__ = (text) => text
  app.component('Button', {
    props: ['label'],
    template: '<button>{{ label }}</button>',
  })
  app.mount(host)
  await nextTick()
  return host.querySelector('button')
}

describe('an empty tab offers to make the first one', () => {
  it('the shared empty state draws its button only when the page gives it something to do', async () => {
    const make = vi.fn()
    const button = await drawn({ name: 'Deals', onCreate: make })
    button.click()
    expect(make).toHaveBeenCalledTimes(1)
    expect(await drawn({ name: 'Deals' })).toBeNull()
  })

  it.each([
    ['Contact', ':onCreate="openDealModal"'],
    ['Organization', ':onCreate="createFirst"'],
  ])('%s, on a computer', (name, gesture) => {
    expect(emptyStateOf(page(name))).toContain(gesture)
  })

  it.each([
    ['MobileContact', ['openDealModal'], ['<DealModal']],
    [
      'MobileOrganization',
      ['createFirst(tab.name)'],
      ['<DealModal', '<ContactModal'],
    ],
  ])('%s, on a phone', (name, gestures, windows) => {
    const source = page(name)
    const empty = source.slice(source.indexOf('!rows.length'))
    for (const gesture of gestures) expect(empty).toContain(`@click="${gesture}"`)
    for (const opened of windows) {
      expect(source).toContain(opened)
      expect(source).toContain(
        `import ${opened.slice(1)} from '@/components/Modals/${opened.slice(1)}.vue'`,
      )
    }
  })

  // the label of a tab is translated (« Affaires »): compared to an English word, the tab stayed blank, deals or not
  it.each(['MobileContact', 'MobileOrganization'])(
    '%s: a tab is known by its name, in every language',
    (name) => {
      const source = page(name)
      expect(source).toMatch(/label: __\('Deals'\)/)
      expect(source).not.toMatch(/tab\.label\s*===?/)
      expect(source).toContain(`"tab.name === 'Deals' && rows.length"`)
    },
  )
})

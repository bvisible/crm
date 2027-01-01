// //// Neoffice — added file (no upstream equivalent): the generic lists and the field kit show a Select's choices, a field's
// //// description and its placeholder through the catalogue; upstream's wrote them in English.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { getGroupedRows, translateValue } from '@/utils/genericList'
import { getPhoneLine } from '@/utils/genericListPhone'
import { toFieldNode } from '@/fieldKit/fieldNode'

const FRENCH = {
  Todo: 'À faire',
  Done: 'Fait',
  Switzerland: 'Suisse',
  'What to do': 'Que faire',
  'Pick one': 'Choisir',
}
const untranslated = globalThis.__

beforeEach(() => {
  globalThis.__ = (text) => FRENCH[text] || text
  window.translated_doctypes = ['Country']
})
afterEach(() => {
  globalThis.__ = untranslated
  delete window.translated_doctypes
})

describe('the values of a generic list', () => {
  it('translates a choice and a record of a translated doctype, nothing else', () => {
    expect(translateValue({ type: 'Select' }, 'Todo')).toBe('À faire')
    expect(
      translateValue({ type: 'Link', options: 'Country' }, 'Switzerland'),
    ).toBe('Suisse')
    expect(translateValue({ type: 'Link', options: 'Contact' }, 'Todo')).toBe(
      'Todo',
    )
    expect(translateValue({ type: 'Data' }, 'Todo')).toBe('Todo')
    expect(translateValue({ type: 'Select' }, '')).toBe('')
    expect(translateValue(undefined, 'Todo')).toBe('Todo')
  })

  it('names the groups of a list with the translated choice', () => {
    const groups = getGroupedRows(
      [{ name: 'a', state: 'Todo' }],
      { fieldname: 'state', label: 'State', options: ['Todo', 'Done', ''] },
      { fields: [{ fieldname: 'state', fieldtype: 'Select' }] },
    )
    expect(groups.map((group) => group.group)).toEqual(['À faire', 'Fait', ' '])
    expect(groups[0].rows).toHaveLength(1)
  })

  it('writes the line of a phone row the same way', () => {
    const columns = [{ key: 'state', type: 'Select' }]
    expect(getPhoneLine({ state: 'Todo' }, columns)).toBe('À faire')
  })
})

describe('a field of the kit', () => {
  const field = {
    fieldname: 'state',
    fieldtype: 'Select',
    label: 'State',
    options: 'Todo\nDone',
    description: 'What to do',
    placeholder: 'Pick one',
  }

  it('shows its choices translated and keeps their values', () => {
    const node = toFieldNode(field, {})
    expect(node.choices).toEqual([
      { label: 'À faire', value: 'Todo' },
      { label: 'Fait', value: 'Done' },
    ])
  })

  it('shows its description and its placeholder translated', () => {
    const node = toFieldNode(field, {})
    expect(node.description).toBe('Que faire')
    expect(node.placeholder).toBe('Choisir')
  })
})

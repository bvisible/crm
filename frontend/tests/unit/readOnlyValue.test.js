//// Neoffice — added file (no upstream equivalent): what the side panel shows for a read-only
//// field (src/utils/readOnlyValue.js).
import { describe, it, expect, vi, afterEach } from 'vitest'

vi.mock('@/utils', () => ({
  formatDate: vi.fn(
    (date, format, onlyDate, onlyTime) =>
      `user format of ${date}${onlyDate ? ', date' : ''}${onlyTime ? ', time' : ''}`,
  ),
}))

import { formatDate } from '@/utils'
import { readOnlyValue } from '@/utils/readOnlyValue'

const translate = globalThis.__

afterEach(() => {
  globalThis.__ = translate
  vi.clearAllMocks()
})

describe('a read-only value in the side panel', () => {
  it('reads a date and time in the user format, as the lists do, not as it is stored', () => {
    expect(
      readOnlyValue({ fieldtype: 'Datetime' }, '2026-11-24 10:12:11.952570'),
    ).toBe('user format of 2026-11-24 10:12:11.952570, date, time')
    expect(formatDate).toHaveBeenCalledWith(
      '2026-11-24 10:12:11.952570',
      '',
      true,
      true,
    )
  })

  it('reads a date in the user format, without a time', () => {
    expect(readOnlyValue({ fieldtype: 'Date' }, '2026-12-01')).toBe(
      'user format of 2026-12-01, date',
    )
  })

  it('shows the option of a Select translated', () => {
    globalThis.__ = (text) => `fr:${text}`
    expect(readOnlyValue({ fieldtype: 'Select' }, 'Interested')).toBe(
      'fr:Interested',
    )
  })

  it('leaves a text, a long text and a number as they are', () => {
    const message = 'Bonjour,\nnous avons une petite exploitation.'
    expect(readOnlyValue({ fieldtype: 'Small Text' }, message)).toBe(message)
    expect(readOnlyValue({ fieldtype: 'Data' }, 'Public Form')).toBe(
      'Public Form',
    )
    expect(readOnlyValue({ fieldtype: 'Int' }, 3)).toBe(3)
    expect(formatDate).not.toHaveBeenCalled()
  })

  it('leaves an empty value empty, with no date made up', () => {
    expect(readOnlyValue({ fieldtype: 'Datetime' }, null)).toBe(null)
    expect(readOnlyValue({ fieldtype: 'Date' }, '')).toBe('')
    expect(formatDate).not.toHaveBeenCalled()
  })
})

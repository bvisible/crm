//// Neoffice — added file (no upstream equivalent): the dates of the CRM in the user's language (utils/dayInWords.js)
import { dayjs } from 'frappe-ui'
import { afterEach, describe, expect, it } from 'vitest'
import { dayInWords } from '@/utils/dayInWords'

const day = dayjs('2026-12-21 09:12:00')

describe('dayInWords', () => {
  afterEach(() => {
    delete window.user_language
  })

  it('leaves the English page as upstream writes it', () => {
    for (const lang of [undefined, 'en', 'en-GB']) {
      window.user_language = lang
      expect(dayInWords(day, 'D MMM, hh:mm a')).toBe('21 Dec, 09:12 am')
    }
  })

  it('writes the months, the days and the hour in French', () => {
    window.user_language = 'fr'
    expect(dayInWords(day, 'D MMM, hh:mm a')).toBe('21 déc., 09:12')
    expect(dayInWords(day, 'MMMM')).toBe('décembre')
    expect(dayInWords(day, 'ddd, MMM D, YYYY h:mm a')).toBe(
      'lun. 21 déc. 2026 09:12',
    )
    expect(dayInWords(day, 'ddd, MMM D, YYYY | hh:mm a')).toBe(
      'lun. 21 déc. 2026 | 09:12',
    )
    expect(dayInWords(day, 'ddd, D MMM, h:mm A')).toBe('lun. 21 déc., 09:12')
    expect(dayInWords(day, 'MMM D, dddd')).toBe('lundi 21 déc.')
  })

  it('leaves a date written in figures alone', () => {
    window.user_language = 'fr'
    for (const format of ['YYYY-MM-DD HH:mm:ss', 'DD.MM.YYYY', 'HH:mm:ss']) {
      expect(dayInWords(day, format)).toBe(day.format(format))
    }
  })

  it('does not change the language of the other dates', () => {
    window.user_language = 'fr'
    dayInWords(day, 'MMMM')
    expect(day.format('MMMM')).toBe('December')
    expect(dayjs('2026-12-21').format('MMMM')).toBe('December')
  })
})

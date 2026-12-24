//// Neoffice — added file (no upstream equivalent): a day written in the user's language. Upstream writes every date in
//// English, whatever the language of the page (« 21 Dec, 09:12 am » under a French title). The names of the months and of
//// the days come from the browser, so no locale file is bundled; the order of the words and the 24 hour clock from here.
const locales = {}

/** The dayjs locale of a language; its own name keeps it apart from a locale frappe-ui would load. */
function localeOf(lang) {
  if (locales[lang]) return locales[lang]
  const names = (count, day, options) => {
    const { format } = new Intl.DateTimeFormat(lang, {
      ...options,
      timeZone: 'UTC',
    })
    return Array.from({ length: count }, (_, i) => format(day(i)))
  }
  const month = (i) => Date.UTC(2023, i, 15)
  const weekday = (i) => Date.UTC(2023, 0, 1 + i) // 1 January 2023 was a Sunday
  return (locales[lang] = {
    name: `crm-${lang}`,
    months: names(12, month, { month: 'long' }),
    monthsShort: names(12, month, { month: 'short' }),
    weekdays: names(7, weekday, { weekday: 'long' }),
    weekdaysShort: names(7, weekday, { weekday: 'short' }),
    weekdaysMin: names(7, weekday, { weekday: 'narrow' }),
  })
}

/** « MMM D, YYYY | hh:mm a » becomes « D MMM YYYY | HH:mm ». */
function dayFirst(format) {
  return format
    .replace(/h{1,2}:mm ?a/gi, 'HH:mm')
    .replace(/(MMMM?) D, (dddd?)/, '$2 D $1')
    .replace(/(MMMM?) D, YYYY/, 'D $1 YYYY')
    .replace(/(MMMM?) D\b/, 'D $1')
    .replace(/(dddd?), /, '$1 ')
}

/** `day` is a dayjs object, `format` a dayjs format written the English way, as upstream writes them. */
export function dayInWords(day, format) {
  const lang = (window.user_language || 'en').replace('_', '-')
  if (lang.startsWith('en')) return day.format(format)
  return day.locale(localeOf(lang)).format(dayFirst(format))
}

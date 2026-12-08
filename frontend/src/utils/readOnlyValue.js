//// Neoffice — added file (no upstream equivalent): what the side panel shows for a read-only
//// field. Upstream prints the stored value as it is, so a date and time read
//// « 2026-11-24 10:12:11.952570 » on two lines, in nobody's format. A date, or a date and time,
//// now reads as the lists show it (the user's format, as `formatDate` in Leads.vue and
//// Deals.vue); a Select keeps its option translated (2026-11-18, before in the template).
//// Drop when upstream formats a read-only value.
import { formatDate } from '@/utils'

export function readOnlyValue(field, value) {
  if (value === null || value === undefined || value === '') return value
  if (field.fieldtype === 'Select') return __(value)
  if (field.fieldtype === 'Date') return formatDate(value, '', true)
  if (field.fieldtype === 'Datetime') return formatDate(value, '', true, true)
  return value
}

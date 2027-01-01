// //// Neoffice — added file (no upstream equivalent): which searches of a person go to the CRM's own list of users.
import { describe, expect, it } from 'vitest'
import { CRM_USERS_QUERY, crmUsersQuery } from '@/utils/crmUsersQuery'

const name = ['in', ['marie@example.com', 'camille@example.com']]

describe('crmUsersQuery', () => {
  it("answers for a picker that lists the CRM's users", () => {
    expect(crmUsersQuery('User', { name, ignore_user_type: 1 })).toBe(
      CRM_USERS_QUERY,
    )
  })

  it('reads the filters a picker sends as text', () => {
    expect(crmUsersQuery('User', JSON.stringify({ name }))).toBe(
      CRM_USERS_QUERY,
    )
    expect(crmUsersQuery('User', 'not json')).toBe('')
  })

  it("leaves every other search to Frappe's own", () => {
    expect(crmUsersQuery('Contact', { name })).toBe('')
    expect(crmUsersQuery('User', { name: 'marie@example.com' })).toBe('')
    expect(crmUsersQuery('User', [['User', 'name', 'in', name[1]]])).toBe('')
    expect(crmUsersQuery('User', undefined)).toBe('')
  })

  it('leaves a filter the query cannot answer to Frappe', () => {
    expect(crmUsersQuery('User', { name, department: 'Sales' })).toBe('')
  })
})

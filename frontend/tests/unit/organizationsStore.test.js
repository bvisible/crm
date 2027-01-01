//// Neoffice — added file (no upstream equivalent).
// Since 16.11 the server refuses the list of organizations to an account that may not read them (a sales
// representative): that refusal is not an ended session, and must not send the page to sign in.
import { organizationsStore } from '@/stores/organizations'
import { createPinia, setActivePinia } from 'pinia'

const made = vi.hoisted(() => [])
vi.mock('frappe-ui', () => ({
  createResource: (options) => {
    made.push(options)
    return { data: options.initialData }
  },
}))

describe('the organizations every page asks for', () => {
  const { location } = window
  beforeEach(() => {
    made.splice(0)
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: '/crm/leads' },
    })
    setActivePinia(createPinia())
    organizationsStore()
  })
  afterEach(() =>
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: location,
    }),
  )

  it('leave the page where it is when the account may not read them', () => {
    made[0].onError({ exc_type: 'PermissionError' })
    expect(window.location.href).toBe('/crm/leads')
  })

  it('send a session that ended to the sign-in page', () => {
    made[0].onError({ exc_type: 'AuthenticationError' })
    expect(window.location.href).toBe('/login?redirect-to=/crm')
  })
})

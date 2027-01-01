import {
  getDoctypeIcon,
  getNavigationItems,
  //// Neoffice — getSidebarSections and HIDDEN_FOR_REPRESENTATIVES are tried here too
  getSidebarSections,
  navigationItems,
  //// Neoffice — see above
  HIDDEN_FOR_REPRESENTATIVES,
} from '@/utils/navigation'

//// Neoffice — the menu of a sales representative (the hub's role) leaves out what is not theirs. The store of the users is
//// simulated: `isRepresentative` is what it answers, and the real rule is `stores/users.js`.
const state = vi.hoisted(() => ({ representative: false }))
vi.mock('@/stores/users', () => ({
  usersStore: () => ({ isRepresentative: () => state.representative }),
}))

describe('navigationItems', () => {
  //// Neoffice — every test starts with an account that is not a representative
  beforeEach(() => {
    state.representative = false
  })

  it('uses unique route names', () => {
    const routes = navigationItems.map((item) => item.route)
    expect(new Set(routes).size).toBe(routes.length)
  })

  it('omits desktop-only destinations on mobile', () => {
    const mobileRoutes = getNavigationItems({ mobile: true }).map(
      (item) => item.route,
    )
    expect(mobileRoutes).toContain('Home')
    expect(mobileRoutes).toContain('Dashboard')
    expect(mobileRoutes).not.toContain('Calendar')
    expect(mobileRoutes).toContain('Leads')
  })

  //// Neoffice — a representative keeps their prospects, notes, tasks and calls, and loses the house's deals, contacts and organizations
  it('leaves out deals, contacts and organizations for a sales representative', () => {
    state.representative = true
    const routes = getNavigationItems().map((item) => item.route)
    for (const hidden of HIDDEN_FOR_REPRESENTATIVES) {
      expect(routes).not.toContain(hidden)
    }
    expect(routes).toContain('Leads')
    expect(routes).toContain('Tasks')
  })

  it('leaves nothing out for anyone else', () => {
    const routes = getNavigationItems().map((item) => item.route)
    for (const hidden of HIDDEN_FOR_REPRESENTATIVES) {
      expect(routes).toContain(hidden)
    }
  })

  //// Neoffice — the same for the rows of upstream's sidebar and the saved views it lists (CRM 16.11)
  it('leaves their pages and saved views out of the sections of the menu', () => {
    const items = [
      ...navigationItems.map((page) => ({
        key: page.key,
        type: 'CRM Page',
        label: page.label,
        link_to: page.route,
        child: 0,
      })),
      { key: 'public_views', type: 'View Section', label: 'Public Views' },
    ]
    const views = {
      getView: () => null,
      getPublicViews: () => [
        { name: 7, label: 'Big deals', route_name: 'Deals', type: 'list' },
      ],
      getPinnedViews: () => [],
    }
    const names = () =>
      getSidebarSections(items, views).flatMap((section) =>
        section.views.map((link) => link.to.name),
      )
    expect(names()).toEqual(
      expect.arrayContaining(['Deals', 'Contacts', 'Organizations']),
    )
    state.representative = true
    for (const hidden of HIDDEN_FOR_REPRESENTATIVES) {
      expect(names()).not.toContain(hidden)
    }
    expect(names()).toContain('Leads')
  })
})

describe('getDoctypeIcon', () => {
  it("gives the icon of the sidebar item that opens the doctype's list", () => {
    const leads = navigationItems.find((item) => item.route === 'Leads')
    expect(getDoctypeIcon('CRM Lead')).toBe(leads.icon)
  })

  it('gives nothing for a doctype with no sidebar item', () => {
    window.doctype_slugs = { 'site-visit': 'Site Visit' }
    expect(getDoctypeIcon('Site Visit')).toBeUndefined()
    expect(getDoctypeIcon('Data Import')).toBeUndefined()
  })
})

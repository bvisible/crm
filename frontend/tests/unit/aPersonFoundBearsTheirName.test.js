//// Neoffice — added file (no upstream equivalent): who a record may be shared with or assigned to is listed by name. Frappe's
//// search gives a User's name as the description of the answer, and the address as its label: CRM 16.11's lists showed the
//// address twice.
vi.mock('frappe-ui', () => ({
  call: vi.fn(async () => [
    {
      value: 'jane@acme.ch',
      label: 'jane@acme.ch',
      description: 'Jane Rochat',
    },
    { value: 'bot@acme.ch', label: 'bot@acme.ch', description: '' },
  ]),
  createResource: () => ({}),
  toast: {},
}))
vi.mock('@/data/document', () => ({ useDocument: () => ({}) }))
vi.mock('@/utils', () => ({ copyToClipboard: vi.fn() }))
vi.mock('@/stores/session', () => ({
  sessionStore: () => ({ user: 'me@acme.ch' }),
}))
vi.mock('@/stores/users', () => ({
  // the store does not know them yet: an account made since the page was opened
  usersStore: () => ({ getUser: (name) => ({ name, full_name: name }) }),
}))

const { useUserSearch } = await import('@/composables/recordPeople')

it('a person found is listed by name, with the address under it', async () => {
  const { options, reset } = useUserSearch(() => [])
  reset()
  await vi.waitFor(() => expect(options.value).toHaveLength(2))
  expect(options.value[0]).toMatchObject({
    value: 'jane@acme.ch',
    label: 'Jane Rochat',
    avatarLabel: 'Jane Rochat',
    description: 'jane@acme.ch',
  })
  // an account without a name keeps its address
  expect(options.value[1].label).toBe('bot@acme.ch')
})

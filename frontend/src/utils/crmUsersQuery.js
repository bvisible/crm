// //// Neoffice — added file (no upstream equivalent): the search of the CRM's users, for every picker of a person (the assignment box,
// //// the owner fields, « share with »). Frappe answers a desk user who may not read the User doctype with the account itself and
// //// nobody else: a manager could assign a prospect to no representative (18.11). `crm.api.session.search_crm_users` is a link
// //// query over the users the CRM already hands every account of its own. To drop when the User doctype lets the CRM's roles
// //// search their colleagues.
export const CRM_USERS_QUERY = 'crm.api.session.search_crm_users'

// what the query itself answers for: a list of names, and only accounts of the CRM. Any other filter stays with Frappe's search.
const ANSWERED_FILTERS = ['name', 'ignore_user_type', 'user_type', 'enabled']

/** The link query to search with when a picker lists CRM's users (`name in [...]` on User), else ''. */
export function crmUsersQuery(doctype, filters) {
  if (doctype !== 'User') return ''
  const parsed = typeof filters === 'string' ? parse(filters) : filters
  if (!parsed || Array.isArray(parsed)) return ''
  if (!Array.isArray(parsed.name) || parsed.name[0] !== 'in') return ''
  return Object.keys(parsed).every((key) => ANSWERED_FILTERS.includes(key))
    ? CRM_USERS_QUERY
    : ''
}

function parse(text) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

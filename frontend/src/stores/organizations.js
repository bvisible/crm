import { defineStore } from 'pinia'
import { createResource } from 'frappe-ui'
import { reactive } from 'vue'

export const organizationsStore = defineStore('crm-organizations', () => {
  let organizationsByName = reactive({})

  const organizations = createResource({
    url: 'crm.api.session.get_organizations',
    cache: 'organizations',
    initialData: [],
    auto: true,
    transform(organizations) {
      for (let organization of organizations) {
        organizationsByName[organization.name] = organization
      }
      return organizations
    },
    onError(error) {
      //// Neoffice — upstream takes a refusal (`PermissionError`) for a session that ended too: since 16.11 the server
      //// refuses this list to an account that may not read organizations (a sales representative, `crm.utils.crm_roles`),
      //// whose every page of leads was then sent to the sign-in page, and back to the home. As in `users.js`, only an
      //// ended session goes there. To drop when upstream does the same.
      const isAuthError = error?.exc_type === 'AuthenticationError'

      if (isAuthError) {
        window.location.href = '/login?redirect-to=/crm'
      }
    },
  })

  function getOrganization(name) {
    return organizationsByName[name]
  }

  return {
    organizations,
    getOrganization,
  }
})

import ContactModal from '@/components/Modals/ContactModal.vue'
import { organizationsStore } from '@/stores/organizations'
import { Avatar } from 'frappe-ui'
import { h, markRaw } from 'vue'

// the organization with its logo, as the Contacts page showed it
const OrganizationCell = markRaw({
  props: ['value'],
  setup: (props) => () =>
    props.value
      ? h('div', { class: 'flex min-w-0 items-center gap-2' }, [
          h(Avatar, {
            image: organizationsStore().getOrganization(props.value)
              ?.organization_logo,
            label: props.value,
            size: 'sm',
          }),
          //// Neoffice — text-ink-gray-7, as the other cells of the list: upstream gives this one no colour, black on
          //// black in dark mode. Drop when upstream colours it.
          h(
            'span',
            { class: 'truncate text-base text-ink-gray-7' },
            props.value,
          ),
        ])
      : null,
})

export class Contact {
  onRender() {
    this.columns = [{ fieldname: 'company_name', component: OrganizationCell }]
    // CRM's own dialog, which saves the email and mobile no as the contact's
    // first ones; Quick Entry leaves them read only
    this.create = { component: markRaw(ContactModal) }
  }
}

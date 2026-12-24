//// Neoffice — added file (no upstream equivalent)
// Upstream writes these labels as plain strings and translates them when it shows them
// (`__(command.title)`, `__(section.label)`). The extractor that builds crm/locale/main.pot only
// reads literal calls: without this list the labels never reach a translator and stay in English.
// Nothing imports this file; a label goes in here when it is missing from main.pot.

export const translatableLabels = () => [
  // Command palette: records, lists, activity
  __('Insert email template'),
  __('Go to tab'),
  __('Log a call'),
  __('In activity'),
  __('Record search is unavailable'),
  __('Try again shortly'),
  __('Create Organization'),
  __('Filter list'),
  __('Refresh list'),
  __('Quick filters'),
  __('Set primary contact'),
  __('Convert to deal'),
  __('Delete lead'),
  __('Delete deal'),
  // Settings: ERPNext sync log, workflow automations
  __('Failed Logs'),
  __('No failed syncs'),
  __('No CRM Products'),
  __('No synced ERPNext Items'),
  __('Partially Failed'),
  // Service level section
  __('Rolling Response'),
  // Home page (Frappe 16): the titles of components/Home/widgets.js
  __('My leads and deals'),
  __('My leads'),
  __('My deals'),
  __('No next step'),
  __('Sales funnel'),
  __('Deals won'),
  __('Expected revenue'),
  __('Largest open deals'),
  __('Team workload'),
  __('Team replies waiting'),
  __('Overdue and unassigned'),
  // Command palette (Frappe 16): the state of an answer
  __('Answering…'),
  __('Needs approval'),
]

# Neoffice fork markers

Everything Neoffice changed in this fork carries a `//// Neoffice` comment saying **why**
(`grep -rn "////"` maps the whole divergence). This file holds what a comment cannot reach:
files with no comment syntax, build artifacts, and hunks where a comment would change the
output. Read it before merging upstream.

Tooling: `bvisible/neoffice-ci` → `scripts/fork_markers.py`
(`check --base <BASE> --head <HEAD>`, `verify --base <sha>`), driven by the
`Fork markers` workflow on every push to `version-15`.

---

## crm

Fork `bvisible/crm`, branch `version-16` (Frappe 16; `version-15` takes nothing any more since 2026-12-29). Upstream
`frappe/crm` (default branch `develop`; we merge the release tags of its `version-16` line, v16.x; the `version-15` line from
2026-11-13 to 2026-12-25, `main` and its v1.x tags before).

### Fork contracts (`scripts/fork_contracts.py` of `bvisible/neoffice-ci`)

If a row turns red, upstream put the old code back (or moved it): read the merge, keep the fix. The two security rows
(`assignment_rule.py`, `CRM View Settings`) are upstream's own code on this line since v16.10.0; they stay as a guard.

| Contract | Rule | Pattern | Why |
| --- | --- | --- | --- |
| `crm/api/todo.py` | present | `def assignment_changed\(doc\)` | 2026-12-11: editing an existing ToDo to another lead, deal or assignee is checked like a new assignment |
| `crm/api/assignment_rule.py` | present | `has_permission\("Assignment Rule", "read", throw=True\)` | 2026-12-25: the list of the assignment rules was open to every signed-in account, a portal one included |
| `crm/hooks.py` | present | `"CRM View Settings": "crm\.permissions\.view_settings\.has_permission"` | 2026-12-25: any sales user could rewrite by the API the views everybody opens, or another person's |
| `crm/templates/emails/crm_invitation.html` | absent | `You have been invited\|Accept Invitation` | 2026-12-25: the invitation is written in the language of the person invited; upstream hard-codes it in English |
| `frontend/src/components/Settings/settingsTabs.js` | present | `canOpenSettingsPage\('defaults'\)` | 2026-12-25: a manager who is not System Manager opened a blank page; the boot (`unreadable_settings`) names the pages to leave out. In `Settings.vue` until v16.11.0 |
| `frontend/src/components/Controls/Link.vue` | present | `crmUsersQuery\(props\.doctype, filters\)` | 2026-11-18: a manager could assign a prospect to nobody but themselves (`crm.api.session.search_crm_users`) |
| `frontend/src/components/Layouts/NeoCockpitCRMSidebar.vue` | present | `<CustomizeSidebarDialog />` | 2026-12-30: what upstream mounts in its own `AppSidebar.vue` appears nowhere under our menu; the settings window had been lost that way |
| `crm/api/dashboard.py` | present | `get_base_currency\(\)` | 2026-12-24: the dashboard shows its amounts in the site's currency, never in dollars by default |
| `crm/fcrm/doctype/crm_deal/crm_deal.py` | present | `get_base_currency\(\)` | 2026-12-24: the exchange rate of a deal leads to the site's currency |
| `crm/fcrm/doctype/crm_organization/crm_organization.py` | present | `get_base_currency\(\)` | same, for an organization |
| `frontend/src/utils/index.js` | present | `dayInWords\(dayjsLocal\(date\), format\)` | 2026-12-24: a date is written in the user's language, not in English |
| `frontend/src/utils/dashboardCharts.ts` | present | `translateCategory\(config\.data` | 2026-12-24: a chart says its stages and sources in the user's language |
| `frontend/src/stores/organizations.js` | absent | `'PermissionError'` | 2026-12-30: a refusal is not an ended session: a sales representative was sent from every page of leads to the home |
| `crm/fcrm/doctype/crm_fields_layout/side_panel.py` | absent | `frappe\.get_list\(` | 2026-12-30: the side panel of a lead was empty for whoever reads leads by a role of their own |
| `frontend/src/components/GenericRecord/LinkedList*.vue` | present | `linkedListWords` | 2027-01-01: the empty tab of a contact or an organization offers « Nouvelle affaire », in a French that agrees; the phone's `LinkedListPhone.vue` is held by `anEmptyTabOffersTheFirstOne.test.js` |
| `frontend/src/pages/GenericList.vue` | present | `getEmptyTitle\(getDoctypeLabel\(doctype\)\)` | 2027-01-02: an empty list read « Aucun Organisation CRM pour l'instant »; the phone's list and the colour of a contact's organization are held by `aGenericListIsReadInFrenchAndInTheDark.test.js` |
| `frontend/vite.config.js` | present | `sharedWords\(\)` | 2026-12-30: without it the generic lists and records are in English |
| `frontend/src/components/CustomizeSidebar/CustomizeSidebarDialog.vue` | present | `__\('Items', null, 'Rows of the menu'\)` | 2027-01-02: a bare « Items » is said in ERPNext's words, « Articles » over the rows of a menu |
| `frontend/src/components/GenericRecord/RecordTimeline.vue` | present | `__\('New email', null, 'Write a message'\)` | 2027-01-02: a bare « New email » is said in Frappe's words, a new address on the button that writes a message |

### Only on `version-16`: no guided setup, no example data (2026-12-23)

Upstream's `version-16` line opens a guided setup, and queues example leads, deals, tasks and accounts, the first time a
System Manager opens `/crm` on a site whose `FCRM Settings.setup_completed` is 0. `version-15` has neither. The one door is
`will_see_guided_setup` in `crm/www/crm.py`; `crm/tests/test_neoffice_no_guided_setup.py` holds it shut.

| Contract | Rule | Pattern | Why |
| --- | --- | --- | --- |
| `crm/www/crm.py` | absent | `get_single_value\("FCRM Settings", "setup_completed"\)` | 2026-12-23: the page asked the setting, and opening it once filled a site that does not use the CRM with example data |

### Only on `version-16`: no password asked at the door (2027-01-01)

Upstream sends to the password page whoever opens `/crm` without having a password, on every site. A person who signs in with
the link sent by e-mail has none: the CRM could not be opened. Only a site of Frappe Cloud does it here.

| Contract | Rule | Pattern | Why |
| --- | --- | --- | --- |
| `crm/www/crm.py` | present | `if not is_fc_site\(\):` | 2027-01-01: a person who signs in by link could not enter the CRM |

### The site's currency, and the last English labels, 2026-12-24

| | |
|---|---|
| **Base currency** | upstream counts in dollars as long as « FCRM Settings → Currency » is empty: a deal in the site's own currency was stored with a rate towards USD, and the dashboard wrote « $ ». `crm.utils.get_base_currency` (added) answers the CRM's currency, else the site's, else USD. `crm.patches.v1_0.neoffice_rates_towards_the_sites_currency` (added) puts back the rates already stored on the sites that never set it. |
| **Plain English in the settings** | labels written without `__()`: the filter operators of the assignment and SLA rules, the weekdays, the priorities, « Lead » / « Deal », « Beta », « Random »… each marked where it is. |
| **`translatableLabels.js`** (added) | labels upstream keeps as plain strings and translates at display time (`__(command.title)`): the extractor never sees them, this list puts them in the template. Nothing imports it. |
| **`crm/locale/main.pot`** | also holds the calls Frappe's extractor cannot read in a source file (a string with an apostrophe between double quotes in a template attribute, an argument list that holds a call). `bench generate-pot-file` drops them: compare with the committed file before replacing it. |
| **Dates in the user's language** | upstream formats every date in English. `frontend/src/utils/dayInWords.js` (added) writes the months, the days and the hour of `window.user_language`, which `crm/www/crm.py` gives; a new `.format('… MMM …')` upstream goes through it. |
| **« Like » and « Set » in a filter** | they carry a context: alone, another app of the site says them « J'aime » and « Définir ». |
| **Words of the home page** (`version-16` only) | « Review », « Due today », « Follow up », « New », « Unlinked », « Open deal », « Open lead », « on » and the greetings carry the context `CRM home page`: alone, another app of the site says them for something else. |
| **`.github/workflows/translate.yml`, `translate-16.yml`, `crm/locale/keep_empty.txt`** (added) | each night the empty entries of `fr.po` are translated, on version-15 and then on version-16 (the home page is only there). The first run lays `fr.po` out again in the template's order and drops the entries the code no longer holds: no translation in use moves. `keep_empty.txt` names what must stay empty; a word left empty on purpose goes there. |

### French pass on the representatives' screens, 2026-11-18

What a French desk still showed in English, or in the wrong words, on the lists, the lead and deal sheets, the tasks and the notes. Every code
hunk carries its own `//// Neoffice` comment; what a comment cannot say:

| | |
|---|---|
| **`crm/locale/fr.po`, `main.pot`** | « Lead » is said « prospect » and « opportunité » « affaire » everywhere (32 msgstr), « note » is said « remarque » (23, the bare `Note` and `FCRM Note` left as they were), `Create {0}` / `Edit {0}` read « Créer : {0} » / « Modifier : {0} » (the noun is a doctype name, no article fits). 142 msgids new in upstream's template were translated by the PO tool; six sentences this fork's code now writes (`Add {0}...`, `Select {0}...`, the read-only tooltip, `{0} of {1}`, `Open lead`, `Open deal`) are appended to `main.pot` by hand (the extractor has not run). No `msgstr == msgid` added. |
| **`ListFooter.vue`** (added) | frappe-ui's footer writes « of » and « Load More » in its own template; the eight list pages import this wrapper, which draws the `right` slot with translated text. Drop when frappe-ui translates its footer. |
| **Select columns** | the six list views translate the value of a Select field (`getLabel`), as upstream did only for Link fields: « Todo », « Medium » and the entry channel were English. |
| **`crm_fields_layout.py`** | the side panel's placeholders and read-only tooltip were built by English concatenation in Python; they are now `_("Add {0}...")` on the translated label. |
| **Field descriptions** | `fieldKit/fieldNode.js` translates a field's description, its placeholder and the choices of a Select (`Field.vue` until v16.11.0, which deleted it). |
| **Dashboard legends** | the API gives each chart series a translated `label` (`crm/api/dashboard.py`), and `toAxisChartProps` passes it to frappe-ui's `seriesConfig`; the legend printed the key (« Won Deals », « Forecasted »). The unit of the average-time cards is translated too. |
| **The assignment box lists the team** | a search of the CRM's users (a `name in [...]` filter on the User doctype: « Attribuer à », the owner fields, « Partager avec ») names the link query `crm.api.session.search_crm_users` (added, with its test; a query of `search_link` since v16.11.0, a method of its own before). `frontend/src/utils/crmUsersQuery.js` (added) says when; `Controls/Link.vue`, `Controls/SheetPicker.vue`, `fieldKit/UserField.vue` and `composables/recordPeople.js` ask it. Frappe's `search_link` answers a desk user who may not read the User doctype with the account itself and nobody else: a manager could assign a prospect to no representative. Drop when the User doctype lets the CRM's roles search their colleagues. |
| **Read-only Select** | the side panel shows a read-only Select field (« Entrée par ») with its option translated. |
| **Not done** | the editor toolbar's « Heading » and table buttons (frappe-ui's TextEditor), dayjs's English month names in the call log. |

### Merge record — upstream `version-16` v16.11.0, 2027-01-01

**BASE is now upstream tag `v16.11.0`** (`ec0749a53`), merged whole on top of `f09304aad` (upstream v16.10.0): 182 upstream
commits, 31 conflicting files. Measure the next merge with `git merge-tree --write-tree origin/version-16 <tag>`.

| | |
|---|---|
| **Deleted upstream — our change had nothing left to change** | `Controls/Grid.vue`, `FieldLayout/Field.vue`, `ListViews/ContactsListView.vue`, `ListViews/OrganizationsListView.vue`: contacts and organizations are now drawn by the generic list and record pages and by the field kit. Upstream's kit carries what we had added there (a phone field of type `tel`, the translated footer, the wrapped read-only text, the formatted dates), so our `utils/readOnlyValue.js` and its test went too. |
| **The pages of a contact and of an organization** | `pages/Contact.vue`, `MobileContact.vue`, `Organization.vue`, `MobileOrganization.vue` are gone: upstream's generic record page draws them (`doctypes/contact/record.js`, `doctypes/crm_organization/record.js`). It does by itself what our two fixes of 2027-01-01 did there: an empty tab offers the first deal or contact, prefilled, and a tab is known by its name in every language. `tests/unit/anEmptyTabOffersTheFirstOne.test.js` now plays upstream's pieces. Only the French is ours: `utils/linkedListWords.js` (added), read by `LinkedListActions.vue`, `LinkedListTab.vue`, `LinkedListPanel.vue` and `phone/LinkedListPhone.vue`, says « Nouvelle affaire » and « Affaires : rien pour l'instant » where « New {0} » and « No {0} yet » cannot agree with the noun. |
| **Absorbed upstream — our patch removed** | the `override_whitelisted_methods` shim of `crm/hooks.py` (`frappe.desk.form.assign_to.*` now has upstream's own four checks; the two definitions had merged without a conflict and ours, the second, cancelled theirs: `crm/tests/test_a_hook_is_defined_once.py`, added), `crm/telemetry.py`, `Settings.vue` (a settings page has an address, `#settings/<page>`, and still answers to its English name). |
| **Shims of Frappe 15 removed** | the stand-in test of `crm/automation/events.py` and `test_automation_engine_is_the_real_one.py`: the engine ships with Frappe 16. |
| **Written again on upstream's new files** | the translated values of the generic lists, groups and Kanban columns (`translateValue` in `utils/genericList.js`), the field kit's words (`fieldKit/fieldNode.js`), the pages of the settings a person cannot read (`settingsTabs.js`), the CRM's users in every picker (`crmUsersQuery.js`), the pages a sales representative does not have, now also out of the saved views of the menu and of the palette's « Create » (`getSidebarSections`, `useCRMCommands.js`). |
| **`NeoCockpitCRMSidebar.vue`** | draws the rows of upstream's customizable sidebar (`getSidebarSections`: pages, public and pinned views, lists of other documents, sections that fold) in place of a fixed list, and leads to the window that arranges them. |
| **`frontend/sharedWords.js`** (added, plugged in `vite.config.js`) | the generic lists and records are drawn by two shared packages (frappe-ui 1.2 and `frappe/ui` of the framework) that write most of their words in English in their own files. A table of these words, applied when the bundle is built, passes them through `__()`; the build warns (« is no longer there ») about a word upstream has moved, and `tests/unit/sharedWords.test.js` holds the table against the installed packages. Read the warnings after each upstream merge. To drop, file by file, once upstream translates them. Written for the pieces of Frappe 16.69.1, which says the words of the phone field itself: a test refuses a word translated twice, and one the file no longer has. |
| **The state of a deal or a lead in a generic list** | `GenericCell.vue`, `genericListPhone.js` and `LinkedListPanel.vue` say it in French with its colour, as our lists did before the generic pages; the quick filters say their field's translated label (`genericListView.js`), the foot of the list « 7 sur 7 » (`GenericListFooter.vue`), and the date of the last change can be read in dark mode (upstream gives it no colour). |
| **What a role other than the CRM's three may read** | 16.11 refuses the list of organizations and the layout of a side panel to an account that reads leads by another role (a sales representative). `stores/organizations.js` took that refusal for an ended session: every page of leads went back to the home; only an ended session does now. `crm_fields_layout/side_panel.py` reads the layout once the right on the doctype is given, as `get_fields_layout` does (`crm/tests/test_a_reader_of_leads_gets_its_side_panel.py`, added). |
| **Settings: a line that pushed its switch out of the window** | `GeneralSettings.vue`, `DashboardSettings.vue`: a French description is longer than the window and upstream keeps it on one row; it wraps. Same reason in `Activities.vue`: an e-mail was wider than a phone. |
| **Left out: « Explore CRM »** | upstream reads the guides of docs.frappe.io inside the CRM, in English and about Frappe's product. The palette and the application's menu do not offer it (`useCRMCommands.js`, `standard_dropdown_items` in `crm/hooks.py`); its files stay as upstream's. To put back if the guides can come from our manual. |
| **`crm/api/page_routes.json`** (no comment possible) | `team` added to `page_words`: the word of our route `/team/:name`, so that no document's list takes it. |
| **Migration** | five patches of upstream; `bench migrate` is required. |
| **Upstream's `changelog.yml`** | sends a page to docs.frappe.io on a published release. This fork publishes none: it never runs. |

### Merge record — upstream `version-15` v15.1.3, 2026-12-25

**BASE is now upstream `version-15` at `08b7c75f1`** (tag `v15.1.3`), merged whole on top of `1e7f7cb7e` (v15.1.1): 67 upstream
commits, 9 conflicting files. `version-16` stays on upstream v16.10.0, which already holds the version-16 form of the same fixes:
only our own changes move there. Measure the next merge with `git merge-tree --write-tree origin/version-15 upstream/version-15`.

| | |
|---|---|
| **Absorbed upstream — our patch removed** | the sign-in before an existing account accepts an invitation (`accept_invitation`, web and desk), `get_linked_deals` through `get_list`, the saved icon cleaned and the saved link checked in `UserDropdown.vue`; four contracts and four tests went with them. The dashboards are scoped by upstream to the sales hierarchy (`_dashboard_scope`), so our `crm_roles` left `crm/api/dashboard.py`: a sales representative is neither a manager nor a System Manager there, and reads their own numbers. |
| **Shims removed** | our Frappe fork has reached 15.132: the fallbacks for `assign_to._add` (`crm_deal.py`, `crm_lead.py`), `get_linked_docs` / `get_dynamic_linked_docs` (`crm/api/doc.py`) and `User._reset_password` (`crm/api/__init__.py`, `crm/www/crm.py`) are gone, the files read as upstream's. Left: `crm/telemetry.py` (`is_pulse_enabled` exists on Frappe 16 only). |
| **Kept** | the ToDo check (`assignment_changed`; upstream version-15 still checks a new ToDo only), the product totals that also fill the deal's own value (now four lines after upstream's), the site's currency, dates and charts in the user's language, the product's name in the invitation. |
| **Security ports, marked and under contract** | `crm/api/assignment_rule.py`: the two permission checks of upstream version-16 (`7f7572fda`). `crm/permissions/view_settings.py` and its test, with their line in `crm/hooks.py`: only a manager changes a view that is not their own (`c494f64a1`). |
| **Migration** | four patches: e-mail accounts stop appending to CRM Lead in favour of « Create Lead from Incoming Emails », the Facebook page tokens and the Twilio secret are encrypted, the default views move to each user's defaults. `crm_view_settings.json`, `facebook_page.json` and `fcrm_note.json` change: `bench migrate` is required. |
| **Two classes for one DocType** | upstream now declares its `File` class as it does those of `Assignment Rule` and `Data Import`: by `extend_doctype_class` for Frappe 16 and by `override_doctype_class` for Frappe 15. An app that brings `extend_doctype_class` to Frappe 15 must skip a class the controller already inherits. |

### Merge record — upstream `version-15` v15.1.1, 2026-12-11

**BASE is now upstream `version-15` at `1e7f7cb7e`** (tag `v15.1.1`, "chore(release): Bumped to Version 15.1.1"), merged on
top of `844c00757` (2026-11-12): 104 upstream commits, one conflicting file (`crm/fcrm/doctype/crm_invitation/test_crm_invitation.py`,
both sides appended tests at the end of the class: both kept). Measure the next merge with
`git merge-tree --write-tree origin/version-15 upstream/version-15`.

| | |
|---|---|
| **Absorbed upstream** | invitations validated in the controller (role checked on the server, `key` readable only through the invite, role and e-mail fixed after insert), permission checks before bulk delete, only managers change quick filters, permlevel fields hidden from the activity timeline, `get_deal_contacts` returning every e-mail and phone, the Twilio and Exotel recording proxy authenticating its caller. |
| **Security ports from `develop`, marked and under contract** | `accept_invitation` (an existing account is no longer logged in by a guest; the sign-in page comes first), the desk method `accept_invitation` (System Manager only for an existing account), `get_linked_deals` (deals read with their permissions), the ToDo `validate` (every change of record or assignee is an assignment anew), the saved SVG icon and the saved route of a menu row. Upstream's other `develop` change to the ToDo hooks (a co-assignee no longer takes the lead's owner) is a behaviour change, not a security fix: not ported. |
| **Migration** | one patch (`add_user_email_subject_fields`), `crm_deal.json`, `crm_invitation.json` and `crm_view_settings.json` change: `bench migrate` is required. |
| **Front** | sources changed (grouped lists, e-mail subject settings, deal contact details): the committed build under `crm/public/frontend/` is rebuilt by the `build-frontend` workflow after the push (never by hand). |
| **French catalogue** | one new msgid (`You are not allowed to invite {0}`, replacing the two old sentences), translated by the PO tool. |

### Merge record — upstream `version-15` (v15.0.1 and its hotfixes), 2026-11-13

**BASE is now upstream `version-15` at `844c00757`** (2026-11-12, "Merge pull request #3429 from
frappe/version-15-hotfix"), merged by `3275f2b357`: 145 upstream commits since v1.89.1, no conflict.
**The fork now tracks upstream `version-15`**, the branch frappe/crm keeps for Frappe v15 (tags
v15.x); its `develop` needs Frappe 16, and the v1.x tags of `main` are no longer followed. Measure
the next merge with `git merge-tree --write-tree origin/version-15 upstream/version-15`.

| | |
|---|---|
| **Frappe Cloud** | `@frappe/cloud-sdk` 0.5.0 joins `frontend/package.json` (trial card, billing dialog). It stays off on our sites: `crm/www/crm.py` answers `cloud_settings.enabled = False` when frappe has no `frappe.integrations.frappe_providers.cloud_settings`, which our frappe fork lacks. Nothing to mark. |
| **Dependencies** | the frappe dependency becomes upstream's `>=15.0.0,<16.0.0`. |
| **New** | scheduled sending of e-mails, the command palette searching comments, notes and e-mails, linking an existing contact from an organization, the lead owner kept on conversion, unique fields enforced on save; a comment's owner edits it without write on Comment. |

### Merge record — upstream v1.89.1, 2026-10-24

**BASE is now the upstream tag `v1.89.1`** (`5e1df8caa6a94212a169e1e56f3cc4cf9df7de32`), merged on
top of v1.83.0: 906 upstream commits, 4 conflicting files. Measure the next merge against it.

| | |
|---|---|
| **Absorbed upstream — our patch removed** | `setup_wizard_complete = "crm.demo.api.create_demo_data"` is gone from upstream's `crm/hooks.py`, so the comment that disabled it went with it. The persona wizard and its Frappe v16 `pulse.client.boot_config` call are gone from `frontend/src/router.js` (replaced by a `Setup` page that reads `FCRM Settings.setup_completed`), so our `PULSE_TELEMETRY_AVAILABLE` guard went too; the router is upstream verbatim. |
| **Kept** | The `override_whitelisted_methods` entry in `crm/hooks.py` that answers `frappe.utils.telemetry.pulse.client.boot_config` through `crm.telemetry.pulse_boot_config`: frappe-ui's `telemetryPlugin` (`frontend/src/main.js`) still calls it on every load. The clay retheme block at the end of `frontend/src/index.css`, the NeoCockpit sidebar, `sourcemap: false`, the build guard in `package.json`, `NODE_OPTIONS` + `cross-env` in `frontend/package.json`, and the Frappe v15 shims listed under v1.83.0 (the fleet still runs the older Frappe: drop them when it has moved to 15.124). |
| **New for the build** | Upstream's frontend links `@framework/ui` to `../../frappe/ui` (`link:` in `frontend/package.json`, alias in `frontend/vite.config.js`): a package only frappe version-16 carries. `.github/workflows/build-frontend.yml` now clones it (sparse, `ui` only, latest version-16 release through upstream's `.github/helper/frappe_ref.sh`) next to the workspace, as upstream's `frontend-tests.yml` does. A local build needs `../frappe/ui` too. Node 24 like upstream. `frappe-ui` is pinned by upstream itself (`1.0.0-rc.2`); our exact pin of the old version went with the merge. |
| **Dependencies** | `tldextract` and `requests` are new Python dependencies (`pyproject.toml`), for the website enrichment crawler. 8 new patches, 17 DocTypes touched: `bench migrate` is required. |
| **`frontend/yarn.lock`** | Upstream's, regenerated with `yarn install` from the merged `package.json` (the only difference is `cross-env` and its `@epic-web/invariant`). |
| **French catalogue** | `crm/locale/fr.po` was not touched upstream, so it merged as ours; the 481 msgids new in `main.pot` were translated by the PO tool (see the `translate` skill). |

### Merge record — upstream v1.83.0, 2026-09-11

**BASE was `52c500d6bdac3cd51553f95cfae9c7a940d99f1a`** — upstream `main` at **v1.83.0**
(*"chore(release): Bumped to Version 1.83.0"*, 2026-09-02), merged by `476f16a4`. It replaces the
v1.56.3 base described below: 2481 upstream commits, 12 conflicting files — exactly the forecast.

Measure the next merge against this base, and **in a full clone**. The clone `bench get-app`
leaves on an instance is shallow: there `git merge-base` fails and the fork looks like a copy
with no shared history. It is not — the full clone finds the base at once.

| | |
|---|---|
| **Absorbed upstream — our patch removed** | `frontend/src/socket.js` and `frontend/src/main.js`: upstream no longer imports `sites/common_site_config.json` at module scope (it reads `window.socketio_port`), so `initSocket()` is synchronous again and both files are upstream verbatim. The `build.rollupOptions.external` block of `frontend/vite.config.js` that shielded that import went with them: nothing imports those paths any more. |
| **Deleted upstream — our change had nothing left to change** | `frontend/src/telemetry.ts` (telemetry moved into frappe-ui), `frontend/src/components/Apps.vue` (app switcher rewritten; the NeoCockpit sidebar replaces it anyway), `frontend/components.d.ts` (generated, no longer committed). |
| **Kept, still marked** | The NeoCockpit sidebar in `frontend/src/components/Layouts/DesktopLayout.vue` (upstream's `bg-surface-base` taken alongside), `sourcemap: false`, the build guard in `package.json`, `NODE_OPTIONS` + `cross-env` in `frontend/package.json`. `frappe-ui` is now pinned exactly by upstream itself (`1.0.0-beta.29`). |
| **New shims — our frappe fork is behind version-15** | crm v1.83.0 uses five symbols our frappe fork lacks: `frappe.model.delete_doc.get_linked_docs` / `get_dynamic_linked_docs`, `frappe.desk.form.assign_to._add` and the method `User._reset_password` all exist on `frappe/frappe` version-15 but not at our v15.89.0 base; `frappe.utils.telemetry.is_pulse_enabled` is genuinely v16. Each call site sits behind a `try`/`except` import or a `getattr` fallback, marked, with the condition to drop it. **The day the frappe fork is brought up to current version-15, delete these shims — do not reimplement the functions here.** Files: `crm/api/doc.py`, `crm/fcrm/doctype/crm_deal/crm_deal.py`, `crm/fcrm/doctype/crm_lead/crm_lead.py`, `crm/www/crm.py`, `crm/api/__init__.py`, `crm/telemetry.py`. The frontend has one more: `frontend/src/router.js` skips the persona wizard's `frappe.utils.telemetry.pulse.client.boot_config` call (`PULSE_TELEMETRY_AVAILABLE = false`, added 2026-09-12) — that endpoint is genuinely v16 and answered 417 on every CRM load. Its other caller is frappe-ui's `telemetryPlugin` (`frontend/src/main.js`), so the endpoint itself is answered server-side too: `crm.telemetry.pulse_boot_config`, routed by `override_whitelisted_methods` in `crm/hooks.py`, returns `{"enabled": false}` — no 417, and frappe-ui never loads its external Pulse script. |
| **Neutralised** | `setup_wizard_complete = "crm.demo.api.create_demo_data"` in `crm/hooks.py`: it seeds demo users plus leads, deals, notes, tasks and call logs when the Setup Wizard finishes. On a customer site seeded fiction is indistinguishable from real data. Marked in place. |
| **French catalogue** | Upstream's `crm/locale/fr.po` fills 763 msgids we did not have, but says "Leads" and "Opportunité" where the product says "Prospects" and "Affaire". Both catalogues were aligned on the v1.83.0 `crm/locale/main.pot` and merged ours-first (`msgcat --use-first`, then `msgmerge --no-fuzzy-matching`); a plain `msgmerge` would have turned 488 entries fuzzy. The msgids nobody had were translated and checked mechanically (placeholders, identities, tutoiement, glossary). Result: 1767 translated, 6 left empty on purpose (brand names, `iframe`, `Exact`), no fuzzy entry, no new `msgstr == msgid`. Trap: `{0}% complete` carries a `python-format` flag in the POT (`% c` reads as a printf directive), so its msgstr must keep `% c` — « {0} % complété ». |
| **How it was verified** | `yarn build`; every crm module imported on osiris (231, none failing); every `frappe.*` attribute chain crm uses resolved against our fork (159, none missing); fleet CI, 330 tests OK. The CI is what caught `User._reset_password` — a method on a returned document, which neither probe could see. |

### Base and attribution — measured 2026-09-04 (the v1.56.3 base, before the merge above)

| | |
|---|---|
| **BASE** | `9335743ce46b69b79b86adcafff77a1ef925905b` — upstream tag **`v1.56.3`**, *"chore(release): Bumped to Version 1.56.3"*, 2025-11-19 |
| How it was chosen | No upstream branch tip is contained in ours (`git merge-base --is-ancestor` fails for `develop`, `main`, `main-hotfix`, `desk-v2`, `erpnext-sync`). The merge-base with `upstream/main` **and** with `upstream/main-hotfix` is that same commit, and it is the highest one: it leaves 40 commits on our side against 1818 for the merge-base with `develop`. It is also exactly a release tag, so the base is a published upstream state, not a mid-branch point. |
| Ours since BASE | **40 commits** — `git rev-list --count origin/version-15 ^BASE` = 40, and `--not $(git for-each-ref refs/remotes/upstream refs/tags)` gives the same 40: not one upstream commit is attributed to us. Authors: Jérémy Christillin ×36, `github-actions[bot]` ×4 (the committed frontend builds). |
| Cherry-picks from upstream | **0** — no `(cherry picked from commit …)` line in the range. Nothing here is an upstream backport. |
| Diff BASE..HEAD | 186 files, +9199 / −2566 — of which 149 files are the committed SPA build under `crm/public/frontend/`. |
| Spot-checked with `git blame` (not `-w`) | `.gitignore:9`, `frontend/src/socket.js:5`, `Apps.vue:59`, `index.css:25`, `components.d.ts:202`, `vite.config.js:83`, `crm/public/images/logo.svg:1` — every one blames to one of our 40 commits. |

**The divergence is entirely frontend, build and i18n.** `git diff BASE..HEAD -- 'crm/**/*.py'
'crm/**/*.json'` (excluding the built SPA) is **empty**: no Python, no DocType JSON, no
fixture, no permission rule. There is nothing of ours in the CRM backend.

### Files that cannot carry a comment

| Path | What we changed | At the merge |
|---|---|---|
| `package.json` | `build` became a guard: skip `yarn build` when `crm/public/frontend/assets` already exists, unless `FORCE_REBUILD=1`; the real build moved to `build:force`. Reason: the artifacts are committed (see below), so an instance must never rebuild. Commit `f303b6ed`. | Keep ours, re-apply upstream's other scripts. |
| `frontend/package.json` | `build` / `build:force` wrapped in `cross-env NODE_OPTIONS=--max-old-space-size=4096` (the build OOMs on a 4 GB VM); `cross-env ^10.1.0` added to devDependencies; `frappe-ui` pinned to the exact `0.1.201` instead of `^0.1.201` (a floating minor changed the sidebar under us). Commits `d7c4209b`, `9b8eb395`, `aecf7240`. | Keep the pin and the NODE_OPTIONS; take upstream's dependency bumps. |
| `crm/api/page_routes.json` | `team` added to `page_words`: the first word of our route `/team/:name` (`TeamPage`). `tests/unit/pageRoutes.test.js` compares the file with the router. | Keep the word as long as the route is there. |
| `.mcp.json` | **Added file, no upstream equivalent.** Declared two local MCP servers (`po-translation`, `poeditor`) by absolute path under `/Users/jeremy/mcp/`. Machine-specific; the `POEDITOR_API_TOKEN` value was the placeholder `your_token_here_if_you_use_poeditor_com`, not a secret. Added by commit `5afea979` without a word about it in the message. **Deleted 2026-09-04** — dead on every machine but one, and it shipped to every instance. | Nothing to merge. |
| `frappe-ui` (git submodule pointer) | **Resolved 2026-09-06 (tracker #233): commit `aecf7240` ("Update FR") moved it BACKWARDS.** `3423aa5b` is upstream `frappe-ui` v0.1.120 of 2025-03-24; the pointer it replaced, `c9a0fc93`, is v0.1.200 of 2025-09-22 — and `frontend/package.json` pins the npm package to `0.1.201`. So the bump was a stale local checkout committed by accident, not a decision. Restored to `c9a0fc93`, which matches the npm pin. No production impact either way: the submodule is only an alias source for local dev (`vite.config.js` adds it when `isDev`), the shipped build uses the npm package. | Take upstream's pointer at the merge — it is now `f730c189`, v1.0.0-beta.29, which belongs with a newer crm. |
| `crm/locale/fr.po`, `crm/locale/main.pot` | Our French pass (+1893 / −1634 on `fr.po`). See "Known defects". | Merge with the PO tooling (`bench generate-pot-file` / `update-po-files`), never by hand. |
| `crm/locale/fr.mo` | **Added binary — upstream commits no `.mo`.** Build output of `bench compile-po-to-mo`, and one Frappe never reads. **Deleted 2026-09-04**; `crm/locale/*.mo` is now gitignored. | Nothing to merge. |
| `frontend/yarn.lock` | Adds `cross-env@10.1.0` + `@epic-web/invariant@1.0.0`, and pins `frappe-ui@0.1.201`. Follows `frontend/package.json`. | Regenerate from the merged `package.json`, never merge by hand. |
| `crm/public/frontend/**` (149 files) + `crm/public/frontend/index.html` | The committed vite build (JS/CSS chunks, Inter woff2, PWA manifest, `sw.js`, `workbox-*.js`, images). Upstream gitignores all of it. | Never merge: take upstream's sources, then rebuild. |
| `.github/workflows/build-frontend.yml`, `tests.yml`, `upstream-preview.yml`, `fork-markers.yml` | **Added, no upstream equivalent** — the commit-the-build bot and the fleet CI (`bvisible/neoffice-ci`). Upstream's own workflows as of v1.56.3 (`ci.yml`, `builds.yml`, `generate-pot-file.yml`, `on_release.yml`, `release_notes.yml`) are untouched. | Keep ours, take upstream's. Note that upstream has since **dropped `ci.yml`** and split it into `frontend-tests.yml`, `linters.yml`, `migration-test.yml`, `server-tests.yml`, `ui-tests.yml`: at the merge `ci.yml` disappears and five files arrive. No name collides with ours. |

### Build artifacts — mark the source, never the artifact

`crm/www/crm.html` is a **build output**: vite renders `frontend/index.html` into
`crm/public/frontend/index.html`, and `yarn copy-html-entry` copies it to `crm/www/crm.html`.
It was byte-identical to `crm/public/frontend/index.html` before this pass
(`sha256 8875a3b9…`).

The marker for it is written in **`frontend/index.html`** (the source) so that a rebuild
keeps it — HTML comments survive the vite build, as upstream's own `<!-- PWA -->` comment
proves. The same marker was copied by hand into `crm/www/crm.html` so the check is green
today. It could **not** be copied into `crm/public/frontend/index.html`: `fork_markers.py
verify` refuses any added line under a skipped directory. Until the next build bot run those
two files differ by that one comment block; the next `yarn build` makes them identical again.

**Never hand-edit `crm/www/crm.html` or anything under `crm/public/frontend/`.**

The guard reads the table below and skips what it lists. Without it, every rebuild went red:
the bot's copy changes the asset hashes on the `<script>` line of `crm/www/crm.html`, a hunk
no marker can reach (seen 2026-09-12 on the `#366` pushes).

| Artifact | Why it carries no marker of its own |
|---|---|
| `crm/www/crm.html` | copied from the vite build by the build bot on every frontend change; its asset hashes change each time, and a hand-written marker would be overwritten. The marker lives in `frontend/index.html`. |

### Hunks a comment cannot reach

| Hunk | Why | What to do |
|---|---|---|
| `frappe-ui` — `-Subproject commit c9a0fc93` / `+Subproject commit 3423aa5b` | A submodule gitlink is not a file: `git show HEAD:frappe-ui` fails, so `fork_markers.py` can neither find a marker near it nor accept a manifest entry (the escape hatch only covers `kind == "none"` and binaries). This is the **one hunk of the whole fork that stays red** in a full-history `check --base v1.56.3`. It does not turn the CI red: the `Fork markers` workflow only diffs the pushed range. | Documented here; see the row above for the merge decision. |

### Decisions worth recording

- **Empty `__init__.py`** — none: our divergence adds no Python package, only the ten
  root-level scripts (each carrying its own header marker) and nothing inside `crm/`.
- **`frontend/components.d.ts`** is generated by `unplugin-vue-components`. Upstream commits
  it but had not regenerated it at v1.56.3 (it still listed the deleted
  `Settings/LeadSyncing/*` and was missing `Settings/AssignmentRules/*`,
  `ConditionsFilter/*`, `Icons/SettingsIcon2`). Ours is a fresh regeneration plus our two
  NeoCockpit components. **At the merge: take upstream's file and let the plugin regenerate
  it** — the markers go away with it.
- No file in the divergence is identical-but-for-whitespace, except the very end of
  `frontend/src/socket.js`, where upstream had no final newline and we added one; that is
  marked in place.

### Merge forecast for the v1.83.0 merge (record) — BASE..`upstream/main` touched 651 files, BASE..`upstream/develop` 731

Changed on **both** sides (identical list for `main` and `develop`), i.e. where conflicts are
expected — the 149 committed build files aside:

| File | Expect |
|---|---|
| `frontend/src/socket.js` | **Hard conflict.** Upstream is likely to have reworked the `common_site_config.json` import itself; ours made `initSocket()` async. Keep async, re-apply upstream's socket logic inside it. |
| `frontend/src/main.js` | Follows `socket.js`: keep the `.then()` shape. |
| `frontend/src/telemetry.ts` | Upstream may still import `posthog.js` relatively. Keep it removed — **and fix the unguarded `posthog.init` while you are there** (see below). |
| `frontend/vite.config.js` | Keep `sourcemap: false` and the `build.rollupOptions.external` block; take upstream's plugin list. |
| `frontend/src/components/Layouts/DesktopLayout.vue` | Keep `<NeoCockpitCRMSidebar />`; take upstream's other layout changes. |
| `frontend/src/components/Apps.vue` | Keep the removal of the hardcoded Desk tile. |
| `frontend/src/index.css` | Ours is purely additive at the end of the file — take both sides. |
| `frontend/components.d.ts` | Take upstream's, regenerate. |
| `package.json`, `frontend/package.json`, `frontend/yarn.lock` | Take upstream's dependencies, re-apply our three build decisions (skip-if-built, NODE_OPTIONS, frappe-ui pin). |
| `crm/locale/fr.po`, `crm/locale/main.pot` | Regenerate the POT, then `update-po-files`. |
| `.gitignore`, `README.md`, `frappe-ui` | Small, keep both sides' intent. |

**No DocType JSON conflict is possible** — we changed none. Nothing here needs to become a
Custom Field.

Upstream also added five locales after v1.56.3 (`bg`, `hi`, `ko`, `sl`, `uz`); they are simply
new files, not a divergence.

### Known defects found while marking — NOT fixed here

1. ~~**`crm/locale/fr.mo` is committed and stale.**~~ **Fixed 2026-09-04 — and the
   diagnosis above it was wrong.** The file was real (877 entries against 1338 in `fr.po`)
   but it was **never read**: `frappe/gettext/translate.py` resolves catalogues through
   `get_translations_from_mo()` -> `gettext.find(app, get_locale_dir(), (lang,))`, and
   `get_locale_dir()` is `<bench>/sites/assets/locale`, *not* the app directory. The MO the
   fleet actually serves is `sites/assets/locale/fr/LC_MESSAGES/crm.mo`, written by
   `compile_translations()` — which `bench compile-po-to-mo` runs, and which `bench build`
   also runs at the end of every build, so `bench get-app` (-> `build_assets()` ->
   `bench build --app crm`) already produces it on a fresh install. Verified on osiris:
   that MO holds the full 1338 entries, and msgids absent from the committed `fr.mo`
   (e.g. `File "{0}" was skipped because of invalid file type`) resolve in French through
   `frappe.translate.get_all_translations("fr")`. No French string was ever missing.
   The file was deleted and `crm/locale/*.mo` gitignored: a committed build artifact that
   nothing reads can only drift and mislead, as this one did.
2. ~~**`frontend/src/telemetry.ts:56` and `:78`**~~ **Fixed 2026-09-04.** `posthog.init(…)`
   and `window.posthog.capture(…)` were unguarded while `posthog` was bound once at module
   load from `window.posthog`. Commit `c23157ba` removed the only import that defined
   `window.posthog`, and `posthogPlugin` called `posthogSettings.fetch()` precisely *because*
   `window.posthog` is undefined — so on any site where Frappe returns `enable_telemetry`
   with a project id and host, `initPosthog` threw
   `TypeError: Cannot read properties of undefined (reading 'init')`. The file now does what
   its own note promises: `initPosthog` reads `window.posthog` at call time and returns when
   there is none, `capture` uses optional chaining, and `posthogPlugin` no longer spends a
   `crm.api.get_posthog_settings` request per boot when the page carries no posthog at all.
   A host page that injects posthog later is still honoured.
3. ~~**Ten one-off PO scripts at the repo root**~~ **Deleted 2026-09-04** (`translate_po.py`,
   `translate_crm_po.py`, `complete_translation.py`, `complete_all_translations.py`,
   `complete_fr_translation.py`, `apply_translations.py`, `final_translations.py`,
   `last_translations.py`, `translate_all_with_mcp.py`, `translate_with_mcp.py` — 5193
   lines). They hardcoded `/Users/jeremy/GitHub/crm`, rewrote the PO by regex instead of
   using `generate-pot-file` / `update-po-files` / `compile-po-to-mo`, and shipped to every
   instance with the app. Commit `5afea979` added nine of them under a message about
   frontend assets. Nothing outside the group referenced them. The supported path is the
   `/translate` skill in `neoffice-devops`; git history keeps the files.
4. ~~**`.mcp.json`**~~ **Deleted 2026-09-04** — a repo-root MCP config, auto-loaded by any
   Claude Code session that clones this repo, pointing at two servers under
   `/Users/jeremy/mcp/`.
5. **`NeoCockpitBridge.vue`** — **verified 2026-09-04, not a defect.** The `watch` on
   `contextNav` does call `render()` again, i.e. `window.NeoCockpit.mount(host, …)` on the
   same host without a preceding `unmount`, on every route change. It does **not** leak a
   React root: `mount()` keeps a `WeakMap` of roots keyed by the host element and calls
   `createRoot()` only when that element has none, otherwise reusing the cached root and
   calling `root.render()` — a plain re-render. Confirmed in the library source
   (`frappe-sidebar-react/src/mount.tsx`), in the bundle we ship
   (`frappe/public/js/lib/neocockpit.global.js`, minified to
   `let a=As.get(e); a||(a=createRoot(e),As.set(e,a)), a.render(...)`, `As=new WeakMap`),
   and on screen on osiris: mounting twice on the same host returned the identical `Root`,
   and eight CRM navigations left the host with exactly one `__reactContainer` key and one
   child node. Re-mounting IS the update path; unmounting first would throw away React
   state on every navigation. The reasoning is now a comment next to the `watch`.
6. ~~**`NeoCockpitCRMSidebar.vue`**~~ **Fixed 2026-09-04.** `active` was computed with
   `String(route.name).startsWith(item.to)`, which runs the wrong way round: the detail
   names are the shorter ones, so `'Lead'.startsWith('Leads')` is false and opening any
   record un-highlighted the whole sidebar. Each list entry that owns a detail route now
   names it (`detail: 'Lead'`, `'Deal'`, `'Contact'`, `'Organization'`) and `active` is an
   exact match on either name. Checked against all 17 named routes of `router.js` plus the
   unnamed case: exactly one entry lights on each of the 12 routes that should light one,
   none on the other 6.
7. **`frontend/src/socket.js`** — **reviewed 2026-09-04, deliberately left as is.** The
   dev-only dynamic import uses the pre-standard `{ assert: { type: 'json' } }` form where
   modern runtimes want `{ with: … }`, but switching now would be the wrong way: this app is
   on Vite 4 (`^4.4.9`, resolved 4.5.14 — esbuild 0.18.20, rollup 3), a toolchain that
   predates Import Attributes, so `with` is the spelling it does not know. Nothing depends on
   the attribute in any case — Vite serves `.json` as a JS module, the branch is `DEV`-only
   and the import sits in a `try`/`catch` that falls back to port 9000. The condition to
   switch is written next to the code: Vite 5+ / Rollup 4+.

## Auto-marked (fork-markers workflow)

- `frappe-ui` (git submodule pointer) — restored the gitlink from `3423aa5b` (v0.1.120, 2025-03-24) back to `c9a0fc93` (v0.1.200, 2025-09-22): commit `aecf7240` ("Update FR") had moved it six months backwards and away from the `0.1.201` pin in `frontend/package.json` — a stale local checkout committed alongside a translation pass, not a decision. No production impact (dev-only alias, the shipped build uses the npm package); take upstream's pointer at the next merge (a9295fa5 "fix(submodule): the frappe-ui pointer had moved backwards by accident")

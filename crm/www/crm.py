# Copyright (c) 2022, Frappe Technologies Pvt. Ltd. and Contributors
# GNU GPLv3 License. See license.txt

import frappe
from frappe import _, get_installed_apps
from frappe.integrations.frappe_providers.frappecloud_billing import is_fc_site
from frappe.translate import get_messages_for_boot, get_translated_doctypes
from frappe.utils import cint, get_system_timezone
from frappe.utils.telemetry import capture

from crm.api.generic_pages import get_doctype_slugs
from crm.automation.events import HAS_AUTOMATION_ENGINE

no_cache = 1


def get_context():
	from crm.api import check_app_permission

	# //// Neoffice — a visitor who is not signed in (a session that expired, a link opened in another browser) goes to
	# //// the login page and comes back here. Upstream answers « not permitted » to a Guest as to a portal account: a
	# //// dead end, where Helpdesk, Drive and the wiki send the visitor to sign in. A signed-in account without access
	# //// still gets the refusal below.
	if frappe.session.user == "Guest":
		from urllib.parse import quote

		path = frappe.request.path if getattr(frappe, "request", None) is not None else "/crm"
		frappe.local.flags.redirect_location = "/login?redirect-to=" + quote(path)
		redirect = frappe.Redirect()
		redirect.http_status_code = 302
		raise redirect

	if not check_app_permission():
		frappe.throw(_("You do not have permission to access Frappe CRM"), frappe.PermissionError)

	redirect_to_set_password()
	if will_see_guided_setup():
		from crm.demo.api import queue_demo_data

		queue_demo_data()

	frappe.db.commit()  # page renders are GET, not auto-committed  # nosemgrep
	context = frappe._dict()
	context.boot = get_boot()
	if frappe.session.user != "Guest":
		capture("active_site", "crm")
	return context


def redirect_to_set_password():
	"""Send users who have no password of their own to the set password page.

	The Frappe Cloud site owner arrives on a session handed over by the
	dashboard and never sets a password, so they cannot get back in once it
	expires. Invited users are already routed here by `accept_invitation`; this
	covers everyone else, on the same page.
	"""
	from frappe.core.doctype.user.user import needs_password_setup

	# //// Neoffice — only on Frappe Cloud, whose owner arrives on a session handed over by the dashboard. Our people sign in
	# //// with the link sent by e-mail and most never choose a password: upstream sent each of them to « Reset password »,
	# //// on the website, whenever they opened the CRM, and they never got in (01.01.2027).
	if not is_fc_site():
		return

	if not needs_password_setup() or will_see_guided_setup():
		return

	user = frappe.get_doc("User", frappe.session.user)
	link = user._reset_password()

	# this is a GET request, which is rolled back unless a commit is requested
	frappe.local.flags.commit = True

	frappe.local.flags.redirect_location = link

	# 302, not the 301 default: v16+ lets the browser cache a permanent redirect,
	# which would keep sending the user to a spent key long after they set a
	# password. Set on the instance — v15's `Redirect` takes no constructor arg.
	redirect = frappe.Redirect()
	redirect.http_status_code = 302
	raise redirect


def will_see_guided_setup() -> bool:
	"""The guided setup asks for the password itself, so the redirect is skipped."""
	# //// Neoffice — never here: no guided setup, and no example data on a company's site. Upstream answers yes to
	# //// a System Manager while `FCRM Settings.setup_completed` is 0, which stays so for ever on a site that does not
	# //// use the CRM (its patch sets it only where a lead or a deal exists). Opening /crm once then filled the site
	# //// with 14 leads, 7 deals, 11 tasks and 3 accounts nobody asked for (queue_demo_data above), and sent the
	# //// person to /crm/setup. This is the one door: the page, its boot (`crm_setup_pending`) and
	# //// crm/api/connector.py all ask here. `restore_demo_data` of FCRM Settings, a button, still works.
	return False


@frappe.whitelist(methods=["POST"], allow_guest=True)  # nosemgrep: guest-whitelisted-method
def get_context_for_dev():
	if not frappe.conf.developer_mode:
		frappe.throw(_("This method is only meant for developer mode"))
	return get_boot()


def get_boot():
	from frappe.core.doctype.user.user import needs_password_setup

	from crm.api.connector import has_pending_return
	from crm.fcrm.sidebar import get_items_for_boot

	return frappe._dict(
		{
			"frappe_version": frappe.__version__,
			"has_automation_engine": HAS_AUTOMATION_ENGINE,
			"default_route": get_default_route(),
			"site_name": frappe.local.site,
			"socketio_port": frappe.conf.socketio_port,
			"read_only_mode": frappe.flags.read_only,
			"csrf_token": frappe.sessions.get_csrf_token(),
			"setup_complete": cint(frappe.get_system_settings("setup_complete")),
			"sysdefaults": frappe.defaults.get_defaults(),
			"is_demo_site": frappe.conf.get("is_demo_site"),
			"demo_data_created": frappe.db.get_default("crm_demo_data_created") == "1",
			"is_fc_site": is_fc_site(),
			"needs_password_setup": frappe.session.user != "Guest" and needs_password_setup(),
			"crm_setup_pending": will_see_guided_setup(),
			"connector_return_pending": has_pending_return(),
			"cloud_settings": get_cloud_settings(),
			"translated_doctypes": get_translated_doctypes(),
			"translated_messages": get_messages_for_boot(),
			# //// Neoffice — the page writes its dates in this language (frontend/src/utils/dayInWords.js).
			"user_language": frappe.local.lang,
			# //// Neoffice — the pages of the settings window this person cannot read (frontend/src/composables/settings.js).
			"unreadable_settings": get_unreadable_settings(),
			"timezone": {
				"system": get_system_timezone(),
				"user": frappe.db.get_value("User", frappe.session.user, "time_zone")
				or get_system_timezone(),
			},
			"state_options": get_state_options(),
			"is_insights_installed": is_insights_installed(),
			"doctype_slugs": get_doctype_slugs() if frappe.session.user != "Guest" else {},
			"crm_sidebar": get_items_for_boot(),
		}
	)


# //// Neoffice — added: upstream shows these pages to every « Sales Manager », who may read none of them on a site where
# //// only Administrator is System Manager: a blank page for the first, « none » for the others. The automations are a
# //// document of Frappe 16's engine: asked for where that engine is, its DocType exists nowhere else.
def get_unreadable_settings() -> list[str]:
	"""The documents behind a page of the settings window that the person in session may not read."""
	documents = ["System Settings", "Email Account", "Assignment Rule"]
	if HAS_AUTOMATION_ENGINE:
		documents.append("Automation Flow")
	return [doctype for doctype in documents if not frappe.has_permission(doctype, "read")]


def get_cloud_settings() -> dict:
	"""Cloud Settings boot context, enabled for System Managers on Frappe Cloud v2 sites."""
	try:
		from frappe.integrations.frappe_providers.cloud_settings import get_boot_context
	except ImportError:
		return {"enabled": False}
	return get_boot_context()


def get_state_options() -> dict[str, list[str]]:
	"""Country -> list of states, so the frontend can render a state dropdown.

	Sourced from India Compliance's own constant when that app is installed, so the
	options stay in sync with the desk. Returns an empty map (state field stays free
	text) on any failure.

	This runs inside ``get_boot``, so it must never raise — a failure here would break
	the whole CRM page load. ``get_installed_apps`` can return `[]` or raise in
	unauthenticated/boot contexts (notably on v15), so the lookup is wrapped defensively.
	"""
	try:
		if "india_compliance" not in get_installed_apps():
			return {}

		from india_compliance.gst_india.constants import INDIAN_STATES

		return {"India": list(INDIAN_STATES)}
	except Exception:
		# Degrade silently to free-text: this runs in boot, so the except branch
		# must not do anything that can itself raise (e.g. logging to a missing dir).
		return {}


def is_insights_installed() -> bool:
	"""Runs inside ``get_boot``, so it must never raise; see ``get_state_options``."""
	try:
		# //// Neoffice — upstream asks whether Insights is installed, and hands it the whole dashboard page. Insights draws it
		# //// with an island, a file of its own build that our sites do not have: a manager read « Island "insights.dashboard"
		# //// is not on this site » and nothing else. Without the island the CRM shows its own dashboard; once it is built, this
		# //// answers yes. To remove when our build of Insights ships its islands.
		from frappe.utils.island import get_ui_islands

		return "insights" in get_installed_apps() and "insights.dashboard" in get_ui_islands()
	except Exception:
		return False


def get_default_route():
	return "/crm"

# //// Neoffice — added file (no upstream equivalent): the boot names the pages of the settings window a person cannot read.
from unittest.mock import patch

import frappe
from frappe.tests.utils import FrappeTestCase

from crm.permissions.test_org_hierarchy import make_user
from crm.www.crm import get_boot, get_unreadable_settings


class TestSettingsPagesByRight(FrappeTestCase):
	def tearDown(self):
		frappe.set_user("Administrator")

	def test_a_sales_manager_is_told_the_pages_they_cannot_read(self):
		frappe.set_user(make_user("settings-pages@example.com", ["Sales Manager"]).name)
		refused = get_boot().unreadable_settings
		# System Manager alone reads the settings of the system: « Defaults » opened a blank page for everybody else
		self.assertIn("System Settings", refused)
		for doctype in ("System Settings", "Email Account", "Assignment Rule"):
			self.assertEqual(doctype in refused, not frappe.has_permission(doctype, "read"), doctype)

	def test_the_automations_are_asked_for_where_their_engine_is(self):
		refuse = patch(
			"frappe.has_permission", side_effect=lambda doctype, *_args, **_kw: doctype != "Automation Flow"
		)
		with patch("crm.www.crm.HAS_AUTOMATION_ENGINE", True), refuse:
			self.assertEqual(get_unreadable_settings(), ["Automation Flow"])
		with patch("crm.www.crm.HAS_AUTOMATION_ENGINE", False), refuse:
			self.assertEqual(get_unreadable_settings(), [])

	def test_who_reads_them_all_keeps_every_page(self):
		self.assertEqual(get_boot().unreadable_settings, [])

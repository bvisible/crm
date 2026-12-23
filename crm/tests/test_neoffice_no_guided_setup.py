# //// Neoffice — added file (no upstream equivalent)
"""Opening /crm on a site that never used it must leave the site as it was.

Upstream's version-16 line creates example leads, deals, tasks and accounts the first time a System Manager opens the
CRM, and sends them through a guided setup. Neither belongs on a company's site: see will_see_guided_setup.
"""

from unittest.mock import patch

import frappe
from frappe.utils import set_request

from crm.api.connector import return_to_connector
from crm.tests import CRMTestCase
from crm.www.crm import get_boot, get_context


class TestNoGuidedSetup(CRMTestCase):
	def setUp(self):
		# a site where nobody has used the CRM, opened by the only kind of account upstream does this to
		frappe.db.set_single_value("FCRM Settings", "setup_completed", 0)
		set_request(method="GET", path="/crm", base_url="https://acme.example.test")
		frappe.set_user("Administrator")
		# the boot asks the browser's session for its token, and a test has none
		self.enterContext(patch("frappe.sessions.get_csrf_token", return_value="token"))
		self.assertIn("System Manager", frappe.get_roles())

	def tearDown(self):
		for key in ("type", "location"):
			frappe.local.response.pop(key, None)
		frappe.db.rollback()

	def test_opening_the_crm_makes_no_example_data(self):
		# get_context commits, because a page is a GET: kept out of the test's transaction
		with patch("crm.demo.api.queue_demo_data") as queue_demo_data, patch.object(frappe.db, "commit"):
			get_context()

		queue_demo_data.assert_not_called()

	def test_the_page_is_not_told_that_a_setup_is_pending(self):
		self.assertFalse(get_boot()["crm_setup_pending"])

	def test_the_connector_goes_straight_back_to_the_gateway(self):
		with patch.dict(frappe.conf, {"mcp_gateway_url": "https://gateway.example.test"}):
			return_to_connector("https://gateway.example.test/connect/return?flow=abc")

		self.assertTrue(frappe.local.response["location"].startswith("https://gateway.example.test/"))

# //// Neoffice — added file (no upstream equivalent)
# //// Proves the security ports this fork keeps while upstream version-15 lacks them (contracts in NEOFFICE_FORK_MARKERS.md): the
# //// ToDo assignment check and the reading of the assignment rules. If one goes red after an upstream merge, upstream put the
# //// old code back: keep the port. The invitation and the deals of a contact left this file on 2026-12-25: upstream v15.1.3
# //// carries both, with tests of its own (test_crm_invitation.py, test_contact_deals.py).

from unittest.mock import patch

import frappe

from crm.api.assignment_rule import duplicate_assignment_rule, get_assignment_rules_list
from crm.permissions.test_org_hierarchy import make_deal, make_user
from crm.tests import CRMTestCase

OWNER = "ports.owner@example.com"
OTHER = "ports.other@example.com"
RULE = "Ports Assignment Rule"


class TestSecurityPorts(CRMTestCase):
	# The accounts are made for each test: `tearDown` rolls the database back, which would take them away after the first one.
	def setUp(self):
		super().setUp()
		make_user(OWNER, roles=["Sales User"])
		make_user(OTHER, roles=["Sales User"])

	def tearDown(self):
		frappe.set_user("Administrator")
		frappe.db.rollback()

	# ToDo ----------------------------------------------------------------------------------------------------------

	def test_an_assignee_cannot_point_their_todo_at_a_deal_they_may_not_write(self):
		own = make_deal(OWNER)
		hidden = make_deal(OTHER)
		with patch.object(frappe, "sendmail"):
			todo = frappe.get_doc(
				{
					"doctype": "ToDo",
					"reference_type": "CRM Deal",
					"reference_name": own.name,
					"allocated_to": OWNER,
					"description": "ports",
				}
			).insert(ignore_permissions=True)

		frappe.set_user(OWNER)
		todo = frappe.get_doc("ToDo", todo.name)
		todo.reference_name = hidden.name

		with self.assertRaises(frappe.PermissionError):
			todo.save()

	# Assignment Rule -----------------------------------------------------------------------------------------------

	def make_rule(self):
		return frappe.get_doc(
			{
				"doctype": "Assignment Rule",
				"name": RULE,
				"document_type": "CRM Lead",
				"rule": "Round Robin",
				"assign_condition": "status == 'New'",
				"users": [{"user": "Administrator"}],
				"assignment_days": [{"day": "Monday"}],
			}
		).insert(ignore_permissions=True)

	def test_an_account_that_may_not_read_the_assignment_rules_gets_none(self):
		self.make_rule()
		portal = make_user("ports.portal@example.com", roles=[])
		for user in (OWNER, portal.name):
			with self.subTest(user=user):
				frappe.set_user(user)
				with self.assertRaises(frappe.PermissionError):
					get_assignment_rules_list()
				with self.assertRaises(frappe.PermissionError):
					duplicate_assignment_rule(RULE, "Ports Copy")

	def test_an_administrator_of_the_site_still_lists_the_assignment_rules(self):
		self.make_rule()
		self.assertIn(RULE, [rule["name"] for rule in get_assignment_rules_list()])

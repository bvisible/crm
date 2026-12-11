# //// Neoffice — added file (no upstream equivalent)
# //// Proves the security ports this fork keeps from upstream `develop` while upstream version-15 lacks them (merge of
# //// 2026-12-11, contracts in NEOFFICE_FORK_MARKERS.md): `accept_invitation`, `get_linked_deals`, the ToDo assignment
# //// check. If one of these goes red after an upstream merge, upstream put the old code back: keep the port.

from unittest.mock import patch

import frappe

from crm.api import accept_invitation
from crm.api.contact import get_linked_deals
from crm.permissions.test_org_hierarchy import make_deal, make_user
from crm.tests import CRMTestCase

OWNER = "ports.owner@example.com"
OTHER = "ports.other@example.com"


class TestSecurityPorts(CRMTestCase):
	# The accounts are made for each test: `tearDown` rolls the database back, which would take them away after the first one.
	def setUp(self):
		super().setUp()
		make_user(OWNER, roles=["Sales User"])
		make_user(OTHER, roles=["Sales User"])

	def tearDown(self):
		frappe.set_user("Administrator")
		frappe.db.rollback()

	def make_invitation(self, email, role="Sales User"):
		with patch.object(frappe, "sendmail"):
			return frappe.get_doc(doctype="CRM Invitation", email=email, role=role).insert(
				ignore_permissions=True
			)

	# accept_invitation ---------------------------------------------------------------------------------------------

	def test_a_guest_with_the_key_of_an_existing_account_is_sent_to_sign_in(self):
		invitation = self.make_invitation(OWNER)
		frappe.set_user("Guest")

		accept_invitation(key=invitation.key)

		self.assertTrue(frappe.local.response["location"].startswith("/login?redirect-to="))
		self.assertEqual(frappe.session.user, "Guest")
		frappe.set_user("Administrator")
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Pending")

	def test_somebody_else_signed_in_is_sent_to_sign_in_too(self):
		invitation = self.make_invitation(OWNER)
		frappe.set_user(OTHER)

		accept_invitation(key=invitation.key)

		self.assertTrue(frappe.local.response["location"].startswith("/login?redirect-to="))
		frappe.set_user("Administrator")
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Pending")

	def test_the_owner_of_the_account_accepts_the_invitation_once_signed_in(self):
		invitation = self.make_invitation(OWNER)
		frappe.set_user(OWNER)

		accept_invitation(key=invitation.key)

		self.assertEqual(frappe.local.response["location"], "/crm")
		frappe.set_user("Administrator")
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Accepted")

	def test_a_sales_manager_cannot_accept_the_invitation_of_an_existing_account_from_the_desk(self):
		manager = make_user("ports.manager@example.com", roles=["Sales Manager"])
		invitation = self.make_invitation(OWNER)
		frappe.set_user(manager.name)

		with self.assertRaises(frappe.PermissionError):
			frappe.get_doc("CRM Invitation", invitation.name).accept_invitation()

	# get_linked_deals ----------------------------------------------------------------------------------------------

	def test_the_deals_of_a_contact_are_those_the_user_may_read(self):
		contact = frappe.get_doc({"doctype": "Contact", "first_name": "Ports Contact"}).insert(
			ignore_permissions=True
		)
		own = make_deal(OWNER)
		other = make_deal(OTHER)
		for deal in (own, other):
			deal.append("contacts", {"contact": contact.name})
			deal.save(ignore_permissions=True)

		frappe.set_user("Administrator")
		self.assertEqual({d["name"] for d in get_linked_deals(contact.name)}, {own.name, other.name})

		frappe.set_user(OWNER)
		self.assertEqual({d["name"] for d in get_linked_deals(contact.name)}, {own.name})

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

# //// Neoffice — added file (no upstream equivalent): a task between colleagues about a deal is not its assignment
# //// (crm/api/todo.py, is_a_task), and an assignment has no due date nobody gave.
from unittest.mock import patch

import frappe
from frappe.utils import add_days, get_datetime, getdate, nowdate

from crm.fcrm.doctype.crm_deal.test_crm_deal import create_test_deal
from crm.permissions.test_org_hierarchy import make_user
from crm.tests import CRMTestCase as FrappeTestCase


class TestATaskAboutADealLeavesItsOwner(FrappeTestCase):
	def setUp(self):
		# Frappe's ToDo is dated of today when nobody says a day; the theme takes that default off, and these tests also run
		# on a site without the theme.
		no_default = patch.object(frappe.get_meta("ToDo").get_field("date"), "default", None)
		no_default.start()
		self.addCleanup(frappe.local.new_doc_templates.pop, "ToDo", None)
		self.addCleanup(no_default.stop)
		frappe.local.new_doc_templates.pop("ToDo", None)
		self.owner = make_user("deal-owner@example.com").name
		self.colleague = make_user("deal-colleague@example.com").name
		self.deal = create_test_deal(organization="Task Org", deal_owner=self.owner)

	def tearDown(self):
		frappe.set_user("Administrator")
		frappe.db.rollback()

	def deal_owner(self):
		return frappe.db.get_value("CRM Deal", self.deal.name, "deal_owner")

	def give(self, title=None):
		"""`neo_title` is the theme's field: set on the document, it reads the same on a site without the theme."""
		todo = frappe.get_doc(
			{
				"doctype": "ToDo",
				"description": "Call them back",
				"allocated_to": self.colleague,
				"reference_type": "CRM Deal",
				"reference_name": self.deal.name,
			}
		)
		todo.neo_title = title
		return todo.insert(ignore_permissions=True)

	def test_a_task_neither_takes_the_deal_nor_frees_it(self):
		task = self.give("Call them back")
		self.assertEqual(self.deal_owner(), self.owner)
		self.assertFalse(
			frappe.db.exists(
				"CRM Notification", {"to_user": self.colleague, "reference_name": self.deal.name}
			)
		)
		task.status = "Cancelled"
		task.save(ignore_permissions=True)
		self.assertEqual(self.deal_owner(), self.owner)

	def test_an_assignment_still_gives_the_deal(self):
		todo = self.give()
		self.assertEqual(self.deal_owner(), self.colleague)
		todo.status = "Cancelled"
		todo.save(ignore_permissions=True)
		self.assertFalse(self.deal_owner())

	def due_dates(self, doctype, name):
		return frappe.get_all(
			"ToDo", filters={"reference_type": doctype, "reference_name": str(name)}, pluck="date"
		)

	def test_an_assignment_says_no_due_date_that_nobody_gave(self):
		self.assertEqual(self.due_dates("CRM Deal", self.deal.name), [None])
		for due, said in (
			(None, None),
			(get_datetime(add_days(nowdate(), 3)), getdate(add_days(nowdate(), 3))),
		):
			task = frappe.get_doc(
				{"doctype": "CRM Task", "title": "Call", "assigned_to": self.colleague, "due_date": due}
			).insert()
			self.assertEqual(self.due_dates("CRM Task", task.name), [said])

# //// Neoffice — added file (no upstream equivalent)
# //// Proves the marked line of `crm_fields_layout/side_panel.py`: whoever may read a lead gets the panel of a lead, whatever the role
# //// that lets them. 16.11 read the layout through the rights of the CRM Fields Layout, which only the CRM's three roles hold: the
# //// panel of a sales representative was empty, and nothing on the screen said why.

import json

import frappe
from frappe.permissions import add_permission
from frappe.tests import IntegrationTestCase

from crm.fcrm.doctype.crm_fields_layout.crm_fields_layout import get_sidepanel_sections

ROLE = "Sales Representative"
READER = "nadia.rochat.panel@example.com"
SECTION = "Details of the panel test"


class TestAReaderOfLeadsGetsItsSidePanel(IntegrationTestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		if not frappe.db.exists("Role", ROLE):
			frappe.get_doc({"doctype": "Role", "role_name": ROLE, "desk_access": 1}).insert()
		if not frappe.db.exists("User", READER):
			frappe.get_doc(
				{"doctype": "User", "email": READER, "first_name": "Nadia", "send_welcome_email": 0}
			).insert(ignore_permissions=True)
		reader = frappe.get_doc("User", READER)
		reader.roles = []
		reader.append("roles", {"role": ROLE})
		reader.save(ignore_permissions=True)
		self.addCleanup(self.as_before)

		saved = frappe.db.get_value("CRM Fields Layout", {"dt": "CRM Lead", "type": "Side Panel"})
		doc = frappe.get_doc("CRM Fields Layout", saved) if saved else frappe.new_doc("CRM Fields Layout")
		doc.update({"dt": "CRM Lead", "type": "Side Panel"})
		doc.layout = json.dumps(
			[{"label": SECTION, "name": "panel_test", "columns": [{"name": "c1", "fields": ["email"]}]}]
		)
		doc.save(ignore_permissions=True)

	def as_before(self):
		frappe.set_user("Administrator")
		frappe.db.rollback()
		frappe.clear_cache()

	def test_who_reads_leads_by_another_role_than_the_crms_gets_the_saved_panel(self):
		add_permission("CRM Lead", ROLE, 0)
		# A site may let every desk account read the layouts: here only the CRM's roles do, as upstream ships it
		frappe.db.delete("Custom DocPerm", {"parent": "CRM Fields Layout", "role": ("in", ("Desk User", "All"))})
		frappe.clear_cache(doctype="CRM Fields Layout")
		frappe.set_user(READER)
		self.assertFalse(frappe.has_permission("CRM Fields Layout", "read"))
		(section,) = get_sidepanel_sections("CRM Lead")
		self.assertEqual(section["label"], SECTION)
		self.assertEqual([f["fieldname"] for f in section["columns"][0]["fields"]], ["email"])

	def test_who_reads_no_deal_gets_no_panel_of_a_deal(self):
		frappe.set_user(READER)
		self.assertRaises(frappe.PermissionError, get_sidepanel_sections, "CRM Deal")

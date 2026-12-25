# //// Neoffice — added file (no upstream equivalent): the bootstrap of the tests writes ERPNext's records only on a site that
# //// has no item group (crm.tests.ensure_erpnext_fixtures, maintenance#3297)

from unittest import skipUnless
from unittest.mock import patch

import frappe
from frappe.utils.nestedset import get_root_of

from crm.tests import CRMTestCase, ensure_erpnext_fixtures

INSTALL = "erpnext.setup.setup_wizard.operations.install_fixtures.install"


@skipUnless(frappe.db and frappe.db.exists("DocType", "Item Group"), "erpnext is not on this site")
class TestTheBootstrapLeavesASetUpSiteAlone(CRMTestCase):
	def _the_root_is_called(self, name):
		"""The root of the item groups under another name, as a site in another language has it; undone with the class."""
		root = get_root_of("Item Group")
		self.assertTrue(root)
		frappe.db.sql(
			"update `tabItem Group` set parent_item_group = %s where parent_item_group = %s", (name, root)
		)
		frappe.db.sql(
			"update `tabItem Group` set name = %s, item_group_name = %s where name = %s", (name, name, root)
		)
		self.assertEqual(get_root_of("Item Group"), name)

	def test_a_site_whose_root_has_another_name_gets_no_record(self):
		self._the_root_is_called("Tous les groupes")
		with patch(INSTALL) as install:
			ensure_erpnext_fixtures()
		install.assert_not_called()

	def test_a_site_with_no_item_group_gets_the_records(self):
		frappe.db.sql("delete from `tabItem Group`")
		with patch(INSTALL) as install:
			ensure_erpnext_fixtures()
		install.assert_called_once_with("India")

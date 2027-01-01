# Copyright (c) 2026, Frappe Technologies Pvt. Ltd. and Contributors
# See license.txt

# //// Neoffice — the tests of the sites that are not on Frappe Cloud
from unittest.mock import patch

import frappe
from frappe.utils import sha256_hash
from frappe.utils.password import update_password

from crm.tests import CRMTestCase
from crm.www.crm import get_context, redirect_to_set_password

STRONG_PASSWORD = "Qx7#mLp2vT9!"


def make_user(email, roles=None):
	"""A user created the way Frappe Cloud and scripts create one: no password."""
	user = frappe.get_doc(
		doctype="User",
		user_type="System User",
		email=email,
		first_name=email.split("@")[0].title(),
		send_welcome_email=0,
	).insert(ignore_permissions=True)

	if roles:
		user.append_roles(*roles)
		user.save(ignore_permissions=True)

	return user


class TestPasswordSetup(CRMTestCase):
	def setUp(self):
		self.user = make_user("no-password@example.com", roles=["System Manager"])
		frappe.db.set_single_value("FCRM Settings", "setup_completed", 1)
		frappe.set_user(self.user.name)
		# //// Neoffice — upstream sends there on every site, we only on Frappe Cloud: what upstream tests is a site of it
		self.enterContext(patch("crm.www.crm.is_fc_site", return_value=True))

	def tearDown(self):
		frappe.set_user("Administrator")
		frappe.local.flags.redirect_location = None
		frappe.local.flags.commit = False
		frappe.local.system_settings = None
		frappe.db.rollback()

	def make_sso_user(self):
		frappe.set_user("Administrator")
		self.user.append("social_logins", {"provider": "google", "userid": "1234567890"})
		self.user.save(ignore_permissions=True)
		frappe.set_user(self.user.name)

	# ---- redirect ----

	def test_redirects_to_set_password_page_with_a_working_key(self):
		with self.assertRaises(frappe.Redirect) as raised:
			redirect_to_set_password()

		# a 301 would be cached by the browser and outlive the key it points at
		self.assertEqual(raised.exception.http_status_code, 302)

		# the reset key is written on a GET, which is rolled back otherwise
		self.assertTrue(frappe.local.flags.commit)

		link = frappe.local.flags.redirect_location
		self.assertIn("/update-password?key=", link)

		key = link.split("key=")[1]
		self.assertEqual(frappe.db.get_value("User", self.user.name, "reset_password_key"), sha256_hash(key))

	def test_no_redirect_for_user_who_has_a_password(self):
		update_password(user=self.user.name, pwd=STRONG_PASSWORD)

		redirect_to_set_password()

		self.assertIsNone(frappe.local.flags.redirect_location)

	def test_no_redirect_for_sso_user(self):
		self.make_sso_user()

		redirect_to_set_password()

		self.assertIsNone(frappe.local.flags.redirect_location)

	def test_crm_page_load_redirects_a_user_without_a_password(self):
		"""The redirect is wired into the page the user actually opens."""
		with self.assertRaises(frappe.Redirect):
			get_context()

		self.assertIn("/update-password?key=", frappe.local.flags.redirect_location)

	# ---- outside Frappe Cloud ----

	# //// Neoffice — added: a person who signs in with the link sent by e-mail has no password, and enters the CRM.
	def test_a_person_who_signs_in_by_link_enters_the_crm(self):
		with patch("crm.www.crm.is_fc_site", return_value=False):
			redirect_to_set_password()

		self.assertFalse(frappe.local.flags.redirect_location)
		self.assertFalse(
			frappe.db.get_value("User", self.user.name, "reset_password_key"), "no key nobody asked for"
		)

	# ---- guided setup ----

	# //// Neoffice — upstream expects no redirect here: its guided setup asks for the password in its first step. We never
	# //// show that setup (will_see_guided_setup), so the password page is asked for whatever `setup_completed` says.
	def test_redirects_while_setup_was_never_completed(self):
		frappe.db.set_single_value("FCRM Settings", "setup_completed", 0)

		# //// Neoffice — the password page, where upstream expects nothing (see above)
		with self.assertRaises(frappe.Redirect):
			redirect_to_set_password()
		self.assertIn("/update-password?key=", frappe.local.flags.redirect_location)

	def test_redirects_non_admin_while_guided_setup_is_pending(self):
		frappe.db.set_single_value("FCRM Settings", "setup_completed", 0)
		frappe.set_user("Administrator")
		self.user.remove_roles("System Manager")
		self.user.append_roles("Sales User")
		frappe.set_user(self.user.name)

		with self.assertRaises(frappe.Redirect):
			redirect_to_set_password()

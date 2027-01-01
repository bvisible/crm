# Copyright (c) 2024, Frappe Technologies Pvt. Ltd. and Contributors
# See license.txt

from contextlib import (
	contextmanager,  # //// Neoffice — for the faked site name of the invitation tests (16.10)
)
from unittest.mock import patch

import frappe
from frappe.tests.utils import FrappeTestCase
from frappe.utils import add_days, now

from crm.permissions.test_org_hierarchy import make_user


class TestCRMInvitation(FrappeTestCase):
	def make_invitation(self, email="invitee@example.com", role="Sales User"):
		"""Create a Pending invitation without actually sending an email."""
		with patch.object(frappe, "sendmail"):
			return frappe.get_doc(
				doctype="CRM Invitation",
				email=email,
				role=role,
			).insert(ignore_permissions=True)

	# //// Neoffice — the invitation e-mail names the product the site calls itself, not "Frappe CRM" (15.10).
	@contextmanager
	def _site_named(self, app_name):
		"""System Settings.app_name reads `app_name`, and ONLY that key does.

		The framework asks the same function for the time zone and for more: a constant answer for every key made the
		frappe v16 job of the Server workflow fail on a time zone called "Atelier" (`No module named 'tzdata'`, 16.10).
		"""
		real_get_system_settings = frappe.get_system_settings

		def get_system_settings(key):
			return app_name if key == "app_name" else real_get_system_settings(key)

		with patch("frappe.get_system_settings", side_effect=get_system_settings):
			yield

	def _sent_invitation(self, app_name="Neoffice", email="brand@example.com", site_language="en"):
		# //// Neoffice — the name is faked through `_site_named`, which leaves every other setting alone (16.10). The site's
		# //// language is chosen too: the mail is written in it (25.12), and a test site may speak French.
		real_get_default = frappe.db.get_default

		def get_default(key, *args, **kwargs):
			return site_language if key == "lang" else real_get_default(key, *args, **kwargs)

		with (
			patch.object(frappe, "sendmail") as sendmail,
			patch.object(frappe.db, "get_default", side_effect=get_default),
			self._site_named(app_name),
		):
			frappe.get_doc(doctype="CRM Invitation", email=email, role="Sales User").insert(
				ignore_permissions=True
			)
		return sendmail.call_args.kwargs

	# //// Neoffice — pins the fake: while the name is faked, the time zone stays the real one (16.10).
	def test_a_faked_site_name_does_not_leak_into_the_other_system_settings(self):
		with self._site_named("Atelier"):
			self.assertEqual(frappe.get_system_settings("app_name"), "Atelier")
			self.assertNotEqual(frappe.get_system_settings("time_zone"), "Atelier")

	def test_invitation_names_neoffice_when_the_site_still_has_a_framework_name(self):
		for framework_name in ("Frappe", "ERPNext", "", None):
			with self.subTest(app_name=framework_name):
				sent = self._sent_invitation(framework_name)
				self.assertEqual(sent["subject"], "You have been invited to join Neoffice CRM")
				self.assertEqual(sent["args"]["title"], "Neoffice CRM")
				# //// Neoffice — no row to delete between the rounds: the class is rolled back at its end (16.10).

	def test_invitation_names_the_name_the_site_chose(self):
		sent = self._sent_invitation("Atelier")
		self.assertEqual(sent["subject"], "You have been invited to join Atelier CRM")

	def test_invitation_body_says_the_title_and_never_frappe(self):
		# //// Neoffice — rendered with what is really sent: the two texts come from crm_invitation.py (25.12)
		args = self._sent_invitation()["args"]
		html = frappe.get_template("templates/emails/crm_invitation.html").render(args)
		self.assertIn("You have been invited to join Neoffice CRM", html)
		# //// Neoffice — the button too, and the link it opens
		self.assertIn("Accept Invitation", html)
		self.assertIn(args["invite_link"], html)
		self.assertNotIn("Frappe", html)

	# //// Neoffice — the invitation was in English on a French site (25.12). `_` is replaced by one that says the language it was
	# //// asked for: a test must not depend on the catalogues compiled on the site it runs on.
	def _languages_of(self, sent):
		html = frappe.get_template("templates/emails/crm_invitation.html").render(sent["args"])
		return {
			text: [language for language in ("de", "en", "fr") if f"[{language}] {text}" in where]
			for text, where in {
				"You have been invited to join Neoffice CRM": sent["subject"] + "|" + html,
				"Accept Invitation": html,
			}.items()
		}

	def _saying_the_language(self):
		return patch(
			"crm.fcrm.doctype.crm_invitation.crm_invitation._",
			side_effect=lambda text, lang=None, context=None: f"[{lang}] {text}",
		)

	def test_invitation_of_someone_new_speaks_the_language_of_the_site(self):
		for site_language in ("fr", "de"):
			with self.subTest(site_language=site_language), self._saying_the_language():
				sent = self._sent_invitation(
					email=f"new.{site_language}@example.com", site_language=site_language
				)
				self.assertTrue(sent["subject"].startswith(f"[{site_language}] "), sent["subject"])
				self.assertEqual(set(map(tuple, self._languages_of(sent).values())), {(site_language,)})

	def test_invitation_of_an_existing_account_speaks_its_own_language(self):
		email = make_user("german.invitee@example.com", roles=["Employee"]).name
		frappe.db.set_value("User", email, "language", "de")
		with self._saying_the_language():
			sent = self._sent_invitation(email=email, site_language="fr")
		self.assertEqual(set(map(tuple, self._languages_of(sent).values())), {("de",)})

	# //// Neoffice — upstream's own tests from here on
	def test_new_invitation_is_pending_with_key(self):
		invitation = self.make_invitation()
		self.assertEqual(invitation.status, "Pending")
		self.assertTrue(invitation.key)
		self.assertEqual(invitation.invited_by, frappe.session.user)

	def test_accept_pending_invitation(self):
		invitation = self.make_invitation()

		invitation.accept()

		self.assertEqual(invitation.status, "Accepted")
		self.assertTrue(invitation.accepted_at)
		self.assertTrue(frappe.db.exists("User", invitation.email))

	def test_accept_clears_key(self):
		"""The key is wiped after acceptance so the invite link cannot be reused."""
		invitation = self.make_invitation()

		invitation.accept()

		self.assertIsNone(invitation.key)
		self.assertFalse(frappe.db.get_value("CRM Invitation", invitation.name, "key"))

	def test_accept_already_accepted_raises(self):
		"""An already-accepted invitation cannot be accepted again."""
		invitation = self.make_invitation()
		invitation.accept()

		invitation.reload()
		with self.assertRaises(frappe.ValidationError):
			invitation.accept()

	def test_accept_expired_invitation_raises(self):
		invitation = self.make_invitation()
		invitation.status = "Expired"
		invitation.save(ignore_permissions=True)

		with self.assertRaises(frappe.ValidationError):
			invitation.accept()

	def test_accept_reports_newly_created_user(self):
		invitation = self.make_invitation(email="brand-new@example.com")

		self.assertTrue(invitation.accept())
		self.assertEqual(frappe.db.get_value("User", invitation.email, "default_app"), "crm")

	def test_accept_reports_existing_user(self):
		frappe.get_doc(
			doctype="User",
			user_type="System User",
			email="already-there@example.com",
			send_welcome_email=0,
			first_name="Already There",
		).insert(ignore_permissions=True)
		invitation = self.make_invitation(email="already-there@example.com")

		self.assertFalse(invitation.accept())

	def test_accept_invitation_sends_new_user_to_set_password(self):
		"""A new user must set a password instead of being logged in directly."""
		from crm.api import accept_invitation

		invitation = self.make_invitation(email="new-invitee@example.com")

		accept_invitation(key=invitation.key)

		self.assertEqual(frappe.local.response["type"], "redirect")
		self.assertIn("/update-password?key=", frappe.local.response["location"])

	def make_user(self, email, *roles):
		user = frappe.get_doc(
			doctype="User",
			user_type="System User",
			email=email,
			send_welcome_email=0,
			first_name=email.split("@")[0],
		).insert(ignore_permissions=True)
		if roles:
			user.add_roles(*roles)
		return user

	def test_accept_invitation_sends_existing_user_to_login(self):
		"""An existing user must sign in first, the key alone does not accept or log in."""
		from crm.api import accept_invitation

		self.make_user("existing-invitee@example.com")
		invitation = self.make_invitation(email="existing-invitee@example.com")

		with patch.object(frappe.local, "login_manager", create=True) as login_manager:
			accept_invitation(key=invitation.key)

		login_manager.login_as.assert_not_called()
		self.assertTrue(frappe.local.response["location"].startswith("/login?redirect-to="))
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Pending")

	def test_accept_invitation_sends_signed_in_existing_user_to_crm(self):
		from crm.api import accept_invitation

		self.make_user("self-invitee@example.com")
		invitation = self.make_invitation(email="self-invitee@example.com")
		frappe.set_user("self-invitee@example.com")
		self.addCleanup(frappe.set_user, "Administrator")

		accept_invitation(key=invitation.key)

		self.assertEqual(frappe.local.response["location"], "/crm")
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Accepted")

	def test_sales_manager_cannot_desk_accept_for_existing_user(self):
		self.make_user("desk-target@example.com")
		invitation = self.make_invitation(email="desk-target@example.com")
		self.make_user("desk-sales-manager@example.com", "Sales Manager", "Sales User")
		frappe.set_user("desk-sales-manager@example.com")
		self.addCleanup(frappe.set_user, "Administrator")

		with self.assertRaises(frappe.PermissionError):
			invitation.accept_invitation()

	def test_desk_accept_mails_new_user_a_set_password_link(self):
		invitation = self.make_invitation(email="desk-invitee@example.com")

		with patch("frappe.core.doctype.user.user.User.send_welcome_mail_to_user") as welcome_mail:
			invitation.accept_invitation()

		welcome_mail.assert_called_once()

	def test_desk_accept_does_not_mail_existing_user(self):
		frappe.get_doc(
			doctype="User",
			user_type="System User",
			email="desk-existing@example.com",
			send_welcome_email=0,
			first_name="Desk Existing",
		).insert(ignore_permissions=True)
		invitation = self.make_invitation(email="desk-existing@example.com")

		with patch("frappe.core.doctype.user.user.User.send_welcome_mail_to_user") as welcome_mail:
			invitation.accept_invitation()

		welcome_mail.assert_not_called()

	def test_expire_invitations_expires_old_pending_invites(self):
		from crm.fcrm.doctype.crm_invitation.crm_invitation import expire_invitations

		invitation = self.make_invitation(email="stale@example.com")
		frappe.db.set_value(
			"CRM Invitation", invitation.name, "creation", add_days(now(), -4), update_modified=False
		)

		expire_invitations()

		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Expired")

	def test_accept_grants_role_to_user(self):
		invitation = self.make_invitation(email="manager@example.com", role="Sales Manager")

		invitation.accept()

		user = frappe.get_doc("User", invitation.email)
		user_roles = {r.role for r in user.roles}
		self.assertIn("Sales Manager", user_roles)
		self.assertIn("Sales User", user_roles)

	def set_sales_manager(self):
		frappe.set_user(make_user("invitation.manager@example.com", ["Sales Manager"]).name)
		self.addCleanup(frappe.set_user, "Administrator")

	def test_sales_manager_can_only_invite_sales_users(self):
		self.set_sales_manager()

		for role in ("System Manager", "Sales Manager"):
			with self.assertRaises(frappe.PermissionError):
				self.insert_as_session_user(email=f"{role.split()[0].lower()}@example.com", role=role)

		invitation = self.insert_as_session_user(email="sales.user@example.com", role="Sales User")
		self.assertTrue(frappe.db.get_value("CRM Invitation", invitation.name, "key"))

	def test_system_manager_can_invite_any_role(self):
		for role in ("System Manager", "Sales Manager", "Sales User"):
			invitation = self.insert_as_session_user(
				email=f"{role.split()[0].lower()}@example.com", role=role
			)
			self.assertTrue(invitation.key)

	def test_role_and_email_cannot_change_after_insert(self):
		invitation = self.make_invitation(email="sales.user@example.com")
		self.set_sales_manager()

		invitation = frappe.get_doc("CRM Invitation", invitation.name)
		invitation.role = "System Manager"
		with self.assertRaises(frappe.CannotChangeConstantError):
			invitation.save()

		invitation.reload()
		invitation.email = "other@example.com"
		with self.assertRaises(frappe.CannotChangeConstantError):
			invitation.save()

	def test_a_closed_invitation_cannot_be_reopened(self):
		invitation = self.make_invitation(role="System Manager")
		self.set_sales_manager()
		for status in ("Expired", "Accepted"):
			with self.subTest(status=status):
				invitation.db_set("status", status)
				doc = frappe.get_doc("CRM Invitation", invitation.name)
				doc.status = "Pending"
				with self.assertRaises(frappe.ValidationError):
					doc.save()

	def test_key_is_only_exposed_through_the_invite(self):
		from frappe.client import get as client_get

		invitation = self.make_invitation(email="sales.user@example.com")
		key = invitation.key
		self.set_sales_manager()

		self.assertIsNone(client_get("CRM Invitation", invitation.name).get("key"))

		doc = frappe.get_doc("CRM Invitation", invitation.name)
		doc.key = "changed"
		doc.save()
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "key"), key)

	def test_guest_can_accept_system_manager_invite(self):
		from crm.api import accept_invitation

		invitation = self.make_invitation(email="admin.invitee@example.com", role="System Manager")
		frappe.set_user("Guest")
		self.addCleanup(frappe.set_user, "Administrator")

		accept_invitation(key=invitation.key)

		frappe.set_user("Administrator")
		self.assertEqual(frappe.db.get_value("CRM Invitation", invitation.name, "status"), "Accepted")

	def insert_as_session_user(self, email, role):
		with patch.object(frappe, "sendmail"):
			return frappe.get_doc(doctype="CRM Invitation", email=email, role=role).insert()

	def test_invite_by_email_reinvites_after_expiry(self):
		from crm.api import invite_by_email

		expired = self.make_invitation(email="expired.invitee@example.com")
		frappe.db.set_value("CRM Invitation", expired.name, "status", "Expired")
		self.make_invitation(email="pending.invitee@example.com")

		with patch.object(frappe, "sendmail"):
			result = invite_by_email("expired.invitee@example.com, pending.invitee@example.com", "Sales User")

		self.assertEqual(result["to_invite"], ["expired.invitee@example.com"])
		self.assertEqual(result["existing_invites"], ["pending.invitee@example.com"])
		self.assertTrue(
			frappe.db.exists("CRM Invitation", {"email": "expired.invitee@example.com", "status": "Pending"})
		)

	def test_invite_by_email_reinvites_when_pending_invitation_is_past_expiry(self):
		"""The daily expiry job may not have run yet, so a stale Pending invite must not block a new one."""
		from crm.api import invite_by_email

		stale = self.make_invitation(email="stale.invitee@example.com")
		frappe.db.set_value(
			"CRM Invitation", stale.name, "creation", add_days(now(), -4), update_modified=False
		)

		with patch.object(frappe, "sendmail"):
			result = invite_by_email("stale.invitee@example.com", "Sales User")

		self.assertEqual(result["to_invite"], ["stale.invitee@example.com"])
		self.assertEqual(frappe.db.get_value("CRM Invitation", stale.name, "status"), "Expired")

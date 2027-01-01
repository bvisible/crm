# //// Neoffice — added file (no upstream equivalent)
# //// Proves `crm.api.session.search_crm_users`: the link query behind « Attribuer à » and the owner fields lists the CRM's users (a
# //// manager could pick nobody but themselves while it asked Frappe's own user search), narrowed by the text and by the screen's list.

import unittest
from unittest import mock

import frappe
from frappe.desk.search import search_link

from crm.api import session

QUERY = "crm.api.session.search_crm_users"
USERS = [
	frappe._dict(name="manager@example.com", full_name="Marie Manager"),
	frappe._dict(name="rep@example.com", full_name="Camille Rey"),
	frappe._dict(name="other@example.com", full_name=""),
]


def search(txt="", filters=None, page_length=20, start=0, users=USERS, allowed=True):
	flags = mock.Mock(side_effect=None if allowed else frappe.PermissionError)
	with (
		mock.patch.object(session, "get_session_role_flags", flags),
		mock.patch.object(session, "get_users", return_value=(users, users)),
	):
		return session.search_crm_users("User", txt, "name", start, page_length, filters)


class TestSearchCrmUsers(unittest.TestCase):
	def test_every_user_of_the_crm_is_listed_with_their_full_name(self):
		found = search()
		self.assertEqual([row[0] for row in found], ["manager@example.com", "rep@example.com", "other@example.com"])
		self.assertEqual(found[1], ("rep@example.com", "Camille Rey"))

	def test_an_account_with_no_full_name_is_shown_by_its_name(self):
		self.assertEqual(search()[2][1], "other@example.com")

	def test_the_text_matches_the_name_or_the_full_name_whatever_its_case(self):
		self.assertEqual([row[0] for row in search("camille")], ["rep@example.com"])
		self.assertEqual([row[0] for row in search("MANAGER@")], ["manager@example.com"])

	def test_the_list_of_the_screen_only_narrows_the_answer(self):
		filters = {"name": ["in", ["rep@example.com", "nobody@example.com"]], "ignore_user_type": 1}
		self.assertEqual([row[0] for row in search(filters=filters)], ["rep@example.com"])

	def test_an_answer_is_one_page(self):
		self.assertEqual(len(search(page_length=2)), 2)
		self.assertEqual([row[0] for row in search(page_length=2, start=2)], ["other@example.com"])

	def test_an_account_outside_the_crm_gets_nothing_at_all(self):
		with self.assertRaises(frappe.PermissionError):
			search(allowed=False)

	def test_frappes_link_search_answers_with_this_query(self):
		"""What a picker really calls: `search_link` with `query`, as `frontend/src/utils/crmUsersQuery.js` names it."""
		filters = '{"name": ["in", ["rep@example.com"]], "ignore_user_type": 1}'
		with (
			mock.patch.object(session, "get_session_role_flags"),
			mock.patch.object(session, "get_users", return_value=(USERS, USERS)),
		):
			found = search_link("User", "cam", query=QUERY, filters=filters, page_length=20)
		self.assertEqual([row["value"] for row in found], ["rep@example.com"])
		self.assertIn("Camille Rey", (found[0].get("label"), found[0]["description"]))

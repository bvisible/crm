# //// Neoffice — added file (no upstream equivalent), on version-16 only: Insights draws the dashboard of the CRM there.
"""The dashboard page goes to Insights where Insights can draw it, and stays the CRM's own everywhere else."""

from unittest.mock import patch

from frappe.tests.utils import FrappeTestCase

from crm.www.crm import is_insights_installed

APPS = ["frappe", "crm", "insights"]


class TestDashboardWithoutTheInsightsIsland(FrappeTestCase):
	def answer(self, apps, islands):
		with (
			patch("crm.www.crm.get_installed_apps", return_value=apps),
			patch("frappe.utils.island.get_ui_islands", return_value=islands),
		):
			return is_insights_installed()

	def test_insights_without_its_island_leaves_the_crm_its_dashboard(self):
		self.assertFalse(self.answer(APPS, ["frappe.chart"]))

	def test_insights_with_its_island_draws_the_dashboard(self):
		self.assertTrue(self.answer(APPS, ["frappe.chart", "insights.dashboard"]))

	def test_no_insights_no_question(self):
		self.assertFalse(self.answer(["frappe", "crm"], ["insights.dashboard"]))

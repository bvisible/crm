# //// Neoffice — added file (no upstream equivalent): the CRM adds its amounts up in the site's currency when nobody chose one
# //// in its settings (crm.utils.get_base_currency), and the rates stored towards the dollar are made again
# //// (crm/patches/v1_0/neoffice_rates_towards_the_sites_currency.py).
from unittest.mock import patch

import frappe
from frappe.tests.roles import as_role

from crm.api.dashboard import get_base_currency_prefix, get_base_currency_symbol
from crm.patches.v1_0 import neoffice_rates_towards_the_sites_currency as rates_patch
from crm.tests import CRMTestCase as FrappeTestCase
from crm.utils import get_base_currency

RATE = 0.9


class TestBaseCurrency(FrappeTestCase):
	def setUp(self):
		self.addCleanup(frappe.db.rollback)
		for code, symbol in (("CHF", "CHF"), ("EUR", "€")):
			if not frappe.db.exists("Currency", code):
				frappe.get_doc({"doctype": "Currency", "currency_name": code, "symbol": symbol}).insert()
			frappe.db.set_value("Currency", code, {"enabled": 1, "symbol": symbol})
		# Expected values are mandatory while forecasting is on; these deals carry none.
		frappe.db.set_single_value("FCRM Settings", "enable_forecasting", 0)
		self.crm_currency(None)
		site = patch.object(frappe.defaults, "get_global_default", side_effect=self.site_default)
		site.start()
		self.addCleanup(site.stop)

	def site_default(self, key):
		return "CHF" if key == "currency" else None

	def crm_currency(self, currency):
		frappe.db.set_single_value("FCRM Settings", "currency", currency)

	def deal(self, currency, rate=RATE):
		"""A deal its seller creates; what it asked of the exchange rate service is in `self.asked`."""
		service = patch("crm.fcrm.doctype.crm_deal.crm_deal.get_exchange_rate", return_value=rate)
		with as_role("sales_user"), service as asked:
			deal = frappe.get_doc(
				{
					"doctype": "CRM Deal",
					"currency": currency,
					"deal_value": 1000,
					"deal_owner": frappe.session.user,
				}
			)
			deal.flags.ignore_mandatory = True
			deal.insert()
		self.asked = [call.args for call in asked.call_args_list]
		return deal.name

	def rate_of(self, deal):
		return frappe.db.get_value("CRM Deal", deal, "exchange_rate")

	def test_without_a_choice_the_amounts_are_in_the_sites_currency(self):
		self.assertEqual(get_base_currency(), "CHF")
		self.assertEqual(get_base_currency_symbol(), "CHF")

	def test_the_currency_chosen_in_the_crm_wins(self):
		self.crm_currency("EUR")
		self.assertEqual(get_base_currency(), "EUR")
		self.assertEqual(get_base_currency_symbol(), "€")

	def test_a_currency_written_in_letters_is_not_glued_to_the_amount(self):
		self.assertEqual(get_base_currency_prefix(), "CHF\u00a0")
		self.crm_currency("EUR")
		self.assertEqual(get_base_currency_prefix(), "€")

	def test_a_deal_in_the_sites_currency_is_not_converted(self):
		deal = self.deal("CHF")
		self.assertEqual(self.rate_of(deal), 1)
		self.assertEqual(self.asked, [])

	def test_a_deal_in_another_currency_is_converted_to_the_sites(self):
		deal = self.deal("EUR")
		self.assertEqual(self.rate_of(deal), RATE)
		self.assertEqual(self.asked, [("EUR", "CHF")])

	def run_the_patch(self, **answer):
		with patch.object(rates_patch, "get_exchange_rate", **answer) as asked:
			rates_patch.execute()
		return [call.args for call in asked.call_args_list]

	def test_the_rates_stored_towards_the_dollar_are_made_again(self):
		francs, euros = self.deal("CHF"), self.deal("EUR")
		for deal in (francs, euros):
			frappe.db.set_value("CRM Deal", deal, "exchange_rate", 1.25)
		asked = self.run_the_patch(return_value=RATE)
		self.assertEqual(self.rate_of(francs), 1)
		self.assertEqual(self.rate_of(euros), RATE)
		self.assertIn(("EUR", "CHF"), asked)
		self.assertNotIn(("CHF", "CHF"), asked)

	def test_the_rates_stay_when_the_crm_has_its_own_currency(self):
		deal = self.deal("CHF")
		frappe.db.set_value("CRM Deal", deal, "exchange_rate", 1.25)
		self.crm_currency("USD")
		self.assertEqual(self.run_the_patch(return_value=RATE), [])
		self.assertEqual(self.rate_of(deal), 1.25)

	def test_a_rate_nobody_answers_stops_no_migration(self):
		francs, euros = self.deal("CHF"), self.deal("EUR")
		for deal in (francs, euros):
			frappe.db.set_value("CRM Deal", deal, "exchange_rate", 1.25)
		self.run_the_patch(side_effect=frappe.ValidationError("no answer"))
		self.assertEqual(self.rate_of(francs), 1)
		self.assertEqual(self.rate_of(euros), 1.25)

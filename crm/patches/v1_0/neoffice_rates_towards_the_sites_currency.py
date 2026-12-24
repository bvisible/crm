# //// Neoffice — added file (no upstream equivalent)
# //// Until now a CRM whose settings name no currency counted in dollars: a deal in the site's own currency was stored with its
# //// rate towards the dollar, and every total multiplied by it. `crm.utils.get_base_currency` now answers the site's currency;
# //// the rates already stored have to follow, or the totals would read converted amounts under the right symbol.
import frappe

from crm.api.exchange_rate import get_exchange_rate
from crm.utils import get_base_currency


def execute():
	# a currency chosen in the CRM was already the one the rates lead to
	if frappe.db.get_single_value("FCRM Settings", "currency"):
		return
	base = get_base_currency()
	if base == "USD":
		return
	for doctype in ("CRM Deal", "CRM Organization"):
		table = frappe.qb.DocType(doctype)
		held = frappe.qb.from_(table).select(table.currency).distinct()
		for currency in held.where(table.currency.isnotnull() & (table.currency != "")).run(pluck=True):
			rate = 1 if currency == base else rate_towards(currency, base)
			if rate:
				frappe.qb.update(table).set(table.exchange_rate, rate).where(table.currency == currency).run()


def rate_towards(currency, base):
	"""Today's rate, or None when the service does not answer: the rate stored stays, and the migration goes on."""
	try:
		return get_exchange_rate(currency, base)
	except Exception:
		frappe.clear_last_message()
		frappe.log_error(
			"CRM exchange rate not made again", f"{currency} to {base}: the stored rate still leads to USD"
		)

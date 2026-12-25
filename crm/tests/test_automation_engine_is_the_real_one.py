# //// Neoffice — added file (no upstream equivalent)
"""The CRM offers its automations where Frappe has the engine, not where another app stands in for it."""

import importlib.util
import sys
import types
from unittest.mock import patch

from frappe.tests.utils import FrappeTestCase

from crm.automation import events

ENGINE = "frappe.automation_engine"


class TestTheAutomationEngineIsTheRealOne(FrappeTestCase):
	def test_an_empty_stand_in_is_not_an_engine(self):
		"""What Commera installs on Frappe 15: the two names an app imports, and nothing behind them."""
		stand_in = types.ModuleType(ENGINE)
		stand_in.emit = lambda *args, **kwargs: None
		stand_in.is_enabled = lambda: False

		with patch.dict(sys.modules, {ENGINE: stand_in}):
			for name in [name for name in sys.modules if name.startswith(ENGINE + ".")]:
				del sys.modules[name]
			self.assertFalse(self.load_events().HAS_AUTOMATION_ENGINE)

	def test_the_engine_of_frappe_is_seen(self):
		try:
			runner = importlib.util.find_spec(ENGINE + ".runner")
		except ModuleNotFoundError:
			runner = None
		self.assertEqual(events.HAS_AUTOMATION_ENGINE, runner is not None)

	@staticmethod
	def load_events():
		"""The module read afresh, without touching the one the site runs."""
		spec = importlib.util.spec_from_file_location("crm_events_read_afresh", events.__file__)
		module = importlib.util.module_from_spec(spec)
		spec.loader.exec_module(module)
		return module

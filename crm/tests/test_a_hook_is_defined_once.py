# //// Neoffice — added file (no upstream equivalent)
# //// Two definitions of one hook in `hooks.py` merge without a conflict, and Python keeps the second one: on 2026-12-30 ours cancelled
# //// the permission checks upstream had just put on `frappe.desk.form.assign_to`. A hook is defined once, or added to by name.

import ast
import unittest
from collections import Counter
from pathlib import Path


def names_defined_twice(source: str) -> list[str]:
	"""The module-level names a plain assignment gives a value to more than once."""
	names = Counter(
		target.id
		for node in ast.parse(source).body
		if isinstance(node, ast.Assign)
		for target in node.targets
		if isinstance(target, ast.Name)
	)
	return sorted(name for name, times in names.items() if times > 1)


class TestAHookIsDefinedOnce(unittest.TestCase):
	def test_no_hook_of_the_crm_hides_another(self):
		hooks = Path(__file__).resolve().parents[1] / "hooks.py"
		self.assertEqual(names_defined_twice(hooks.read_text()), [])

	def test_a_second_definition_is_seen(self):
		self.assertEqual(names_defined_twice("a = {1: 2}\nb = 1\na = {3: 4}\n"), ["a"])

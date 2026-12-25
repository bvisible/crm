import frappe


@frappe.whitelist()
def get_assignment_rules_list():
	# //// Neoffice — security port from upstream version-16 (7f7572fda, not in version-15 at v15.1.3): `get_all` below asks
	# //// no permission, so every signed-in account, a portal one included, read the rules. Drop when version-15 carries it.
	frappe.has_permission("Assignment Rule", "read", throw=True)
	assignment_rules = []
	for docname in frappe.get_all(
		"Assignment Rule", filters={"document_type": ["in", ["CRM Lead", "CRM Deal"]]}
	):
		doc = frappe.get_value(
			"Assignment Rule",
			docname,
			fieldname=[
				"name",
				"description",
				"disabled",
				"priority",
			],
			as_dict=True,
		)
		users_exists = bool(frappe.db.exists("Assignment Rule User", {"parent": docname.name}))
		assignment_rules.append({**doc, "users_exists": users_exists})
	return assignment_rules


@frappe.whitelist()
def duplicate_assignment_rule(docname: str, new_name: str):
	# //// Neoffice — same port: the copy hands the whole rule back
	frappe.has_permission("Assignment Rule", "read", docname, throw=True)
	doc = frappe.get_doc("Assignment Rule", docname)
	doc.name = new_name
	doc.assignment_rule_name = new_name
	doc.insert()
	return doc

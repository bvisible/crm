//// Neoffice — added file (no upstream equivalent).
// The words of a contact's deals and of an organization's deals and contacts. Upstream writes « New {0} » and « No {0} »
// around the noun: French agrees both with it, and read « Nouveau(elle) Affaire », « Aucun Affaires pour le moment ».
// To drop when upstream gives a linked list its own sentences.

/** « New Deal »: the whole phrase where a translator gave it (utils/translatableLabels.js), else « New {0} ». */
export function getNewLabel(noun) {
  const phrase = `New ${noun}`
  const said = __(phrase)
  return said === phrase ? __('New {0}', [__(noun)]) : said
}

/** An empty list, named as its tab or its page is. The context keeps the words of another app of the site away. */
export function getEmptyTitle(plural) {
  return __('No {0} yet', [plural], 'CRM linked records')
}

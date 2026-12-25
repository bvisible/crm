// //// Neoffice — added file (no upstream equivalent), for the « Cancel » of the lost reason (neoffice-maintenance#1354).

/**
 * What a change of stage writes on the form before anything is saved: the stage, and the
 * probability that the "Forecasting Script" of a deal gives it.
 */
const WRITTEN_BY_A_STAGE = ['status', 'probability']

/**
 * Puts a form back as it was before a stage was chosen, and leaves every other unsaved edit alone.
 * A document that has no probability (a lead) does not get one.
 */
export function undoStatusChange(doc, originalDoc) {
  if (!doc || !originalDoc) return
  for (const field of WRITTEN_BY_A_STAGE) {
    if (field in originalDoc) doc[field] = originalDoc[field]
  }
}

// //// Neoffice — added file (no upstream equivalent): « Cancel » on the lost reason gives the form back as it was
// //// (neoffice-maintenance#1354).
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { undoStatusChange } from '../../src/utils/statusChange'

const saved = {
  name: 'CRM-DEAL-1',
  status: 'Qualification',
  probability: 10,
  next_step: '',
}

describe('cancelling the reason of a lost deal', () => {
  it('leaves nothing to save: the stage and its probability are back', () => {
    const doc = { ...saved, status: 'Lost', probability: 0 }
    undoStatusChange(doc, saved)
    expect(doc).toEqual(saved)
  })

  it('keeps what the person was typing elsewhere', () => {
    const doc = { ...saved, status: 'Lost', probability: 0, next_step: 'Call' }
    undoStatusChange(doc, saved)
    expect(doc).toEqual({ ...saved, next_step: 'Call' })
  })

  it('gives no probability to a lead, and survives a card with no form', () => {
    const lead = { name: 'CRM-LEAD-1', status: 'Junk' }
    undoStatusChange(lead, { name: 'CRM-LEAD-1', status: 'New' })
    expect(lead).toEqual({ name: 'CRM-LEAD-1', status: 'New' })
    expect(() => undoStatusChange(undefined, undefined)).not.toThrow()
  })

  it('is what the window calls', () => {
    const modal = readFileSync(
      path.resolve(
        import.meta.dirname,
        '../../src/components/Modals/LostReasonModal.vue',
      ),
      'utf8',
    )
    expect(modal).toContain('undoStatusChange(doc, props.document.originalDoc)')
  })
})

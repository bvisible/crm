//// Neoffice — added file (no upstream equivalent).
// The words of Frappe's shared pieces, in the language of the reader: see sharedWords.js.
import { existsSync, readFileSync } from 'fs'
import path from 'path'
import sharedWords, {
  SHARED_WORDS,
  translateWords,
  wordsForTheCatalogue,
} from '../../sharedWords.js'

const ROOTS = [
  path.resolve(import.meta.dirname, '../../../../frappe/ui/src'),
  path.resolve(import.meta.dirname, '../../node_modules/frappe-ui/src'),
]
const sourceOf = (end) => ROOTS.map((root) => root + end).find(existsSync)
const files = Object.keys(SHARED_WORDS).filter(sourceOf)

// what a rule leaves in a file, evaluated as the page does it
function run(source, end) {
  return new Function(translateWords(source, SHARED_WORDS[end]))()
}

describe('the words of the shared pieces', () => {
  const plain = globalThis.__
  beforeEach(() => {
    globalThis.__ = (word, args = [], context = '') =>
      `${word.replace(/\{(\d+)\}/g, (_, i) => args?.[i])}/${context}`
  })
  afterEach(() => (globalThis.__ = plain))

  it.each(files)('are all still in %s', (end) => {
    const missed = []
    translateWords(
      readFileSync(sourceOf(end), 'utf8'),
      SHARED_WORDS[end],
      (w) => missed.push(w),
    )
    expect(missed).toEqual([])
  })

  // Frappe translates one of them itself (16.69: the words of the phone field): its rule would translate it twice, and is to drop
  it.each(files)('are translated once in %s', (end) => {
    const built = translateWords(
      readFileSync(sourceOf(end), 'utf8'),
      SHARED_WORDS[end],
    )
    expect(built.match(/__\(\s*(?:globalThis\.)?__\([^)]*\)?/g) || []).toEqual(
      [],
    )
  })

  it.each(files.filter((end) => end.endsWith('.vue')))(
    'leave no fixed label in the template of %s',
    (end) => {
      const { code } = sharedWords().transform.call(
        { warn: () => {} },
        readFileSync(sourceOf(end), 'utf8'),
        ROOTS[0] + end,
      )
      const template = code
        .slice(code.indexOf('<template>'), code.lastIndexOf('</template>'))
        .replace(/<!--[\s\S]*?-->/g, '')
      expect(
        template.match(
          /(?<![:#\w-])(?:label|aria-label|title|tooltip|placeholder|empty-?text|today-label)="[A-Z][^"]*"/gi,
        ) || [],
      ).toEqual(
        // an address given as an example is the same in every language
        end.endsWith('FileUploadDialog.vue')
          ? ['placeholder="https://example.com/file.pdf"']
          : [],
      )
    },
  )

  it('are listed for the catalogue when its extractor cannot read them in a rule', () => {
    const source = readFileSync(
      path.resolve(import.meta.dirname, '../../sharedWords.js'),
      'utf8',
    )
    const table = source.replace(/wordsForTheCatalogue = [\s\S]*?\n\]\n/, '')
    const unread = new Set()
    const CALL = /(globalThis\.)?__\('((?:[^'\\]|\\.)*)'(?:, null, '([^']*)')?/g
    for (const [, prefix, word, context] of table
      .replace(/^(\/\*\*|\/\/).*$/gm, '')
      .matchAll(CALL)) {
      if (prefix || context) unread.add(`${word}/${context || ''}`)
    }
    const listed = wordsForTheCatalogue(
      (word, _, context) => `${word}/${context || ''}`,
    )
    expect(listed.sort()).toEqual([...unread].sort())
  })

  it('touch the files of the two packages only', () => {
    const { transform } = sharedWords()
    const code = 'label="Filter"'
    const own = '/bench/apps/crm/frontend/src/components/Filter/Filter.vue'
    expect(transform.call({ warn: () => {} }, code, own)).toBeNull()
    const shared = '/bench/apps/frappe/ui/src/components/Filter/Filter.vue'
    expect(transform.call({ warn: () => {} }, code, shared).code).toBe(
      `:label="__('Filter')"`,
    )
  })

  it('keep the value of an operator and say its label', () => {
    const operator = run(
      'const STRING_TYPES = [];\nconst op = (value, label) => ({\n  label,\n  value,\n});\nreturn op("like", "Like");',
      '/components/Filter/operators.ts',
    )
    expect(operator.value).toBe('like')
    expect(operator.label).toBe('Like/Filter operator')
  })

  it('name the record a link looks for without the prefix of its doctype', () => {
    const link = '/components/Link/Link.vue'
    const search = run(
      'return (props) => `Search ${props.doctype.toLowerCase()}`',
      link,
    )
    globalThis.__ = (word, args) =>
      word === 'Search {0}' ? `Rechercher ${args[0]}` : word
    expect(search({ doctype: 'CRM Territory' })).toBe('Rechercher territory')
    expect(search({ doctype: 'User' })).toBe('Rechercher user')
  })

  it('tell the age and the date of an activity as the rest of the CRM does', () => {
    const end = '/components/ActivityTimeline/utils.ts'
    const built = translateWords(
      readFileSync(sourceOf(end), 'utf8'),
      SHARED_WORDS[end],
    )
    expect(built).toContain('import { timeAgo as ageInWords } from "@/utils"')
    expect(built).toContain('return ageInWords(date)')
    expect(built).not.toContain('fromNow')
    expect(built).toContain(
      'dayInWords(dayjsLocal(date), "ddd, MMM D, YYYY h:mm a")',
    )
  })

  it('leave the label of a column as it is saved', () => {
    const end = '/components/ColumnSettings/ColumnSettings.vue'
    const built = translateWords('{{ column.label }}', SHARED_WORDS[end])
    expect(built).toBe('{{ __(column.label) }}')
    expect(
      Object.keys(SHARED_WORDS).some((e) => e.endsWith('getColumnOptions.ts')),
    ).toBe(false)
  })
})

//// Neoffice — added file (no upstream equivalent).
// Since 16.11 the lists and the records of the CRM are drawn with Frappe's shared pieces (`@framework/ui`) and more of
// frappe-ui, whose words are written in English in their code: « Filter », « Sort », « Load More », « Add Row », « Search
// crm territory »… were English for every reader, on screens that spoke their language before. They go through `__` while
// the app is built. The files stay Frappe's: Insights (`frontend/sharedWords.js`) and Commera replace words the same way.
// To remove, entry by entry, once upstream translates them (`this.warn` below names a word the file no longer has).
//
// Every call is written in full for the extractor of the words to translate; those it cannot read in the text of a rule
// (written `globalThis.__`, or with a context) are listed in `wordsForTheCatalogue`.

/** The word a call translates: "__('Equals', null, 'Filter operator')" -> Equals */
const wordOf = (call) => call.match(/^__\('((?:[^'\\]|\\.)*)'/)[1]

/** A fixed attribute of a template, wherever the file has it: label="Filter" -> :label="__('Filter')" */
const attribute = (name, call) => [
  `${name}="${wordOf(call)}"`,
  `:${name}="${call}"`,
]

/** A button that says the same word to a screen reader and on it: the longer name first, as it ends with the other. */
const button = (name, call) => [
  attribute('aria-label', call),
  attribute(name, call),
]

/** A text of a template on a line of its own. */
const line = (call) => [`\t${wordOf(call)}\n`, `\t{{ ${call} }}\n`]

/** A word of a script, between double quotes, after what precedes it there. */
const said = (before, call) => [
  `${before}"${wordOf(call)}"`,
  `${before}globalThis.${call}`,
]

/** A word a component of frappe-ui shows when it is given none. */
const unlessGiven = (name, call) => [
  `${name}: '${wordOf(call)}',`,
  `${name}: () => globalThis.${call},`,
]

// Read when a label is shown: this module is evaluated before the catalogue arrives.
const OPERATORS = `const operatorWords = () => ({
  "Equals": globalThis.__('Equals', null, 'Filter operator'),
  "Not equals": globalThis.__('Not equals', null, 'Filter operator'),
  "Like": globalThis.__('Like', null, 'Filter operator'),
  "Not like": globalThis.__('Not like', null, 'Filter operator'),
  "In": globalThis.__('In', null, 'Filter operator'),
  "Not in": globalThis.__('Not in', null, 'Filter operator'),
  "Is": globalThis.__('Is', null, 'Filter operator'),
  "Between": globalThis.__('Between', null, 'Filter operator'),
  "Timespan": globalThis.__('Timespan', null, 'Filter operator'),
  "Greater than": globalThis.__('Greater than', null, 'Filter operator'),
  "Less than": globalThis.__('Less than', null, 'Filter operator'),
  "Greater than or equal to": globalThis.__('Greater than or equal to', null, 'Filter operator'),
  "Less than or equal to": globalThis.__('Less than or equal to', null, 'Filter operator'),
});
`

// The fields every doctype can be filtered on; the others say the label of their doctype, in the catalogue already.
const FIELDS = `const fieldWords = () => ({
  "Created By": globalThis.__('Created By', null, 'A filter field'),
  "Last Updated On": globalThis.__('Last Updated On', null, 'A filter field'),
});
`

// The month and the days of a calendar, from the browser, in the language `src/utils/dayInWords.js` reads too.
const CALENDAR = `
const readerLanguage = String(window.user_language || 'en').replace('_', '-')
const monthName = new Intl.DateTimeFormat(readerLanguage, { month: 'short' })
const dayName = new Intl.DateTimeFormat(readerLanguage, { weekday: 'long' })
const months = Array.from({ length: 12 }, (_, month) => monthName.format(new Date(2026, month, 1)))
`

// « Search crm territory »: the doctype by the name the CRM gives it, without the prefix of its technical name.
const SEARCHED = (doctype) =>
  `globalThis.__('Search {0}', [globalThis.__(${doctype}.replace(/^CRM /, "")).toLowerCase()])`

/**
 * The end of a file's path -> what is replaced in it, every time it is there.
 * @type {Record<string, string[][]>}
 */
/** Never called: the words of the table that the extractor does not read there (the test holds one to the other). */
export const wordsForTheCatalogue = (__) => [
  __('Equals', null, 'Filter operator'),
  __('Not equals', null, 'Filter operator'),
  __('Like', null, 'Filter operator'),
  __('Not like', null, 'Filter operator'),
  __('In', null, 'Filter operator'),
  __('Not in', null, 'Filter operator'),
  __('Is', null, 'Filter operator'),
  __('Between', null, 'Filter operator'),
  __('Timespan', null, 'Filter operator'),
  __('Greater than', null, 'Filter operator'),
  __('Less than', null, 'Filter operator'),
  __('Greater than or equal to', null, 'Filter operator'),
  __('Less than or equal to', null, 'Filter operator'),
  __('Created By', null, 'A filter field'),
  __('Last Updated On', null, 'A filter field'),
  __('Search {0}'),
  __('Where', null, 'A filter row'),
  __('And', null, 'A filter row'),
  __('Set', null, 'A filter value'),
  __('Not Set', null, 'A filter value'),
  __('Select a Value'),
  __('1 row'),
  __('{0} rows'),
  __('{0} selected'),
  __('Image'),
  __('Row'),
  __('Row {0}'),
  __('Upload'),
  __('Uploading files'),
  __('1 file'),
  __('{0} files'),
  __('Upload {0} files'),
  __('All private'),
  __('All public'),
  __('Mixed'),
  __('Free', null, 'Proportions of a cropped image'),
  __('1 file uploaded'),
  __('{0} files uploaded'),
  __('{0} uploaded, {1} failed'),
  __('Uploading {0} of {1}'),
  __('Upload failed ({0})'),
  __('network error'),
  __('Only one file allowed.'),
  __('Only {0} files allowed.'),
  __('+{0} more'),
  __('Show {0}'),
  __('Hide {0}'),
  __('No data'),
]

export const SHARED_WORDS = {
  // The bar of a list
  '/components/Filter/Filter.vue': [
    attribute('label', "__('Filter')"),
    ...button('tooltip', "__('Clear All Filters')"),
    attribute('label', "__('Clear All Filters')"),
    [
      '"Where" : "And"',
      `__('Where', null, 'A filter row') : __('And', null, 'A filter row')`,
    ],
    // The search box of the two lists of fields: frappe-ui says « Select option » there by default.
    [
      ':modelValue="null"',
      `:modelValue="null" :placeholder="__('Select field')"`,
    ],
    attribute('placeholder', "__('Select field')"),
    attribute('placeholder', "__('Equals', null, 'Filter operator')"),
    attribute('aria-label', "__('Remove filter')"),
    attribute('label', "__('Add Filter')"),
    line("__('Empty - Choose a field to filter by')"),
  ],
  '/components/Filter/getFilterableFields.ts': [
    ['const toFilterField =', `${FIELDS}const toFilterField =`],
    [
      'label: f.label ?? f.fieldname,',
      "label: fieldWords()[f.label ?? ''] ?? globalThis.__(f.label ?? f.fieldname),",
    ],
  ],
  '/components/Filter/MultiSelectInput.vue': [
    ["'Select options'", "__('Select options')"],
    ['({ label: o, value: o })', '({ label: globalThis.__(o), value: o })'],
  ],
  '/components/Filter/MultiLinkInput.vue': [
    [
      "`Search ${(field.options ?? '').toLowerCase()}`",
      "__('Search {0}', [__((field.options ?? '').replace(/^CRM /, '')).toLowerCase()])",
    ],
    attribute('emptyText', "__('No results found')"),
  ],
  '/components/Filter/operators.ts': [
    ['const STRING_TYPES =', `${OPERATORS}const STRING_TYPES =`],
    [
      '  label,\n  value,\n});',
      '  get label() {\n    return operatorWords()[label] ?? label;\n  },\n  value,\n});',
    ],
  ],
  '/components/Filter/valueControl.ts': [
    [
      'label: "Set"',
      "get label() { return globalThis.__('Set', null, 'A filter value') }",
    ],
    [
      'label: "Not Set"',
      "get label() { return globalThis.__('Not Set', null, 'A filter value') }",
    ],
    // The spans are Frappe's own words, already in its catalogue.
    [
      'label: titleCase(v)',
      'get label() { return globalThis.__(titleCase(v)) }',
    ],
    said('return ', "__('Set', null, 'A filter value')"),
    [
      'const LINK_PLACEHOLDER = "Select a Value";',
      "const linkPlaceholder = () => globalThis.__('Select a Value');",
    ],
    ['return LINK_PLACEHOLDER;', 'return linkPlaceholder();'],
    said('return ', "__('Last Week')"),
    said('return ', "__('Yes')"),
    said('return ', "__('Select an Option')"),
  ],
  '/components/QuickFilter/QuickFilterInputs.vue': [
    [
      '? "Equals" : "Like"',
      "? globalThis.__('Equals', null, 'Filter operator') : globalThis.__('Like', null, 'Filter operator')",
    ],
    [
      "'Show less' : `${hiddenCount} more`",
      "__('Show less') : __('{0} more', [hiddenCount])",
    ],
  ],
  '/components/QuickFilter/QuickFilterCustomize.vue': [
    attribute('label', "__('Add Filter')"),
    attribute('label', "__('Done')"),
  ],
  '/components/QuickFilter/getQuickFilterFields.ts': [
    said('label: ', "__('Name')"),
    [
      'label: f.label ?? f.fieldname,',
      'label: globalThis.__(f.label ?? f.fieldname),',
    ],
  ],
  '/components/SortBy/SortBy.vue': [
    attribute('aria-label', "__('Sort')"),
    [": 'Sort'\"", ": __('Sort')\""],
    [`:label="'Sort'"`, `:label="__('Sort')"`],
    ["'Ascending' : 'Descending'", "__('Ascending') : __('Descending')"],
    attribute('aria-label', "__('Remove sort')"),
  ],
  '/components/SortBy/getSortOptions.ts': [
    ['=> ({\n  label,', '=> ({\n  label: globalThis.__(label),'],
  ],
  // `getColumnOptions.ts` keeps its labels: a column's label is saved with the view, for readers of every language.
  '/components/ColumnSettings/ColumnSettings.vue': [
    attribute('aria-label', "__('Columns')"),
    [": 'Columns'\"", ": __('Columns')\""],
    ['{{ column.label }}', '{{ __(column.label) }}'],
    ['\toption.label\n', '\t__(option.label)\n'],
    ['[column.label]', '[__(column.label)]'],
    ['[option.label]', '[__(option.label)]'],
    ['return label.toLowerCase()', 'return __(label).toLowerCase()'],
    [
      'a.label.localeCompare(b.label)',
      '__(a.label).localeCompare(__(b.label))',
    ],
    ['= model.value[index].label', '= __(model.value[index].label)'],
  ],

  // The rows of a list
  '/experimental/List/List.vue': [
    attribute('aria-label', "__('Select all')"),
    ['`Select ${rowValue(row)}`', "__('Select {0}', [rowValue(row)])"],
    ['>No records<', ">{{ __('No records') }}<"],
  ],
  '/experimental/List/ListBulkBar.vue': [
    [
      '{{ selection.length }} selected',
      "{{ __('{0} selected', [selection.length]) }}",
    ],
    attribute('label', "__('Clear selection')"),
  ],
  '/experimental/List/ListFooter.vue': [
    attribute('label', "__('Load More')"),
    [
      '{{ rowCount }} of {{ totalCount }}{{ totalCapped ? "+" : "" }}',
      "{{ __('{0} of {1}', [rowCount, totalCount + (totalCapped ? '+' : '')]) }}",
    ],
  ],

  // The fields of a record
  '/components/Fields/choices.ts': [
    ['label: value,', 'label: value && globalThis.__(value),'],
  ],
  '/components/Fields/AttachField.vue': [
    attribute('aria-label', "__('Replace')"),
    attribute('aria-label', "__('Clear')"),
    [
      "'Attach image' : 'Attach file'",
      "__('Attach image') : __('Attach file')",
    ],
    [
      '"Attach an image" : "Attach a file"',
      "__('Attach an image') : __('Attach a file')",
    ],
  ],
  '/components/Fields/CodeEditorField.vue': [
    ["'Collapse' : 'Expand'", "__('Collapse') : __('Expand')"],
    attribute('label', "__('Preview')"),
  ],
  '/components/Fields/GeolocationField.vue': [
    ["|| 'Set location'", "|| __('Set location')"],
    attribute('aria-label', "__('Clear')"),
    [
      "'View Location' : 'Set Location'",
      "__('View Location') : __('Set Location')",
    ],
    ["'Close' : 'Cancel'", "__('Close') : __('Cancel')"],
    attribute('label', "__('Save')"),
  ],
  '/components/Fields/ImageField.vue': [
    ['>No image<', ">{{ __('No image') }}<"],
  ],
  '/components/Fields/TableField.vue': [
    [
      '`${n} row${n === 1 ? "" : "s"}`',
      "(n === 1 ? globalThis.__('1 row') : globalThis.__('{0} rows', [n]))",
    ],
    ['`${n} selected`', "globalThis.__('{0} selected', [n])"],
    ['url ? "Image"', "url ? globalThis.__('Image')"],
    [
      '`${props.field.label ?? "Row"} — Row ${editIndex.value + 1}`',
      "`${props.field.label ?? globalThis.__('Row')} — ${globalThis.__('Row {0}', [editIndex.value + 1])}`",
    ],
  ],
  '/components/Fields/TableMultiSelectField.vue': [
    [
      "'Child table metadata unavailable — picker disabled.'",
      "__('Child table metadata unavailable — picker disabled.')",
    ],
  ],
  '/components/Grid/Grid.vue': [
    attribute('aria-label', "__('Select all')"),
    ['`Select row ${rowIndex + 1}`', "__('Select row {0}', [rowIndex + 1])"],
    ["'Drag to reorder'", "__('Drag to reorder')"],
    line("__('No rows')"),
    line("__('No columns to display')"),
    attribute('label', "__('Add Row')"),
  ],
  '/components/Link/Link.vue': [
    attribute('aria-label', "__('Clear')"),
    attribute('aria-label', "__('Edit linked record')"),
    line("__('Create')"),
    ['`Search ${props.doctype.toLowerCase()}`', SEARCHED('props.doctype')],
    said('label: ', "__('Create New')"),
  ],
  '/components/TableMultiSelect/TableMultiSelect.vue': [
    ['placeholder ?? "Select"', "placeholder ?? __('Select')"],
    line("__('Clear All')"),
  ],
  '/components/ConditionBuilder/ConditionBuilder.vue': [
    ['>(required)<', ">{{ __('(required)') }}<"],
  ],
  '/components/ActionMenu/ActionMenu.vue': [
    attribute('aria-label', "__('Selected')"),
  ],

  // A file: chosen, then sent
  '/components/FileUpload/AttachmentsList.vue': [
    attribute('aria-label', "__('Remove')"),
    line("__('No attachments yet.')"),
    attribute('label', "__('Attach')"),
    attribute('title', "__('Attach files')"),
  ],
  '/components/FileUpload/FileUploadDialog.vue': [
    attribute('title', "__('Privacy')"),
    ['>Web link<', ">{{ __('Web link') }}<"],
    ...button('tooltip', "__('Retry')"),
    ...button('tooltip', "__('Crop')"),
    ...button('tooltip', "__('Remove')"),
    ...button('tooltip', "__('Back')"),
    [
      "'Optimization on' : 'Optimize image'",
      "__('Optimization on') : __('Optimize image')",
    ],
    ["'Private' : 'Public'", "__('Private') : __('Public')"],
    attribute('label', "__('Add')"),
    attribute('label', "__('Back')"),
    attribute('label', "__('Cancel')"),
    line("__('Add more')"),
    line("__('or drop files to upload')"),
    ['>Drop files here<', ">{{ __('Drop files here') }}<"],
    attribute('title', "__('Crop image')"),
    ['title: "Upload",', "title: () => globalThis.__('Upload'),"],
    [
      'trayLabel: "Uploading files",',
      "trayLabel: () => globalThis.__('Uploading files'),",
    ],
    said('label: ', "__('Upload from device')"),
    said('label: ', "__('Embed a link')"),
    said('label: ', "__('Take a photo')"),
    [
      '`${count} file${count === 1 ? "" : "s"}`',
      "count === 1 ? globalThis.__('1 file') : globalThis.__('{0} files', [count])",
    ],
    [
      '`Upload ${count} files` : "Upload"',
      "globalThis.__('Upload {0} files', [count]) : globalThis.__('Upload')",
    ],
    [
      '? "All private" : allPublic.value ? "All public" : "Mixed"',
      "? globalThis.__('All private') : allPublic.value ? globalThis.__('All public') : globalThis.__('Mixed')",
    ],
    said('label: ', "__('Make all private')"),
    said('label: ', "__('Make all public')"),
  ],
  '/components/FileUpload/ImageCropper.vue': [
    attribute('aria-label', "__('Rotate left')"),
    attribute('aria-label', "__('Rotate right')"),
    attribute('label', "__('Cancel')"),
    attribute('label', "__('Apply')"),
    said('label: ', "__('Free', null, 'Proportions of a cropped image')"),
  ],
  '/components/FileUpload/UploadTray.vue': [
    attribute('aria-label', "__('Toggle')"),
    attribute('aria-label', "__('Close')"),
    attribute('aria-label', "__('Cancel')"),
    attribute('aria-label', "__('Retry')"),
    line("__('Failed')"),
    [
      '`Uploaded ${done} file${done === 1 ? "" : "s"}`',
      "done === 1 ? globalThis.__('1 file uploaded') : globalThis.__('{0} files uploaded', [done])",
    ],
    [
      '`${done} uploaded, ${failedCount.value} failed`',
      "globalThis.__('{0} uploaded, {1} failed', [done, failedCount.value])",
    ],
    [
      '`Uploading ${done}/${items.length}`',
      "globalThis.__('Uploading {0} of {1}', [done, items.length])",
    ],
  ],
  '/components/FileUpload/sources/CameraSource.vue': [
    ...button('label', "__('Switch camera')"),
    ...button('label', "__('Capture')"),
    ...button('label', "__('Retake')"),
    ...button('label', "__('Use photo')"),
    said('= ', "__('No camera is available on this device.')"),
    said(
      '= ',
      "__('Could not access the camera. Check permissions and try again.')",
    ),
  ],
  '/components/FileUpload/useFileUpload.ts': [
    said('return ', "__('File size exceeds the maximum allowed limit.')"),
    [
      '`Upload failed (${status || "network error"})`',
      "globalThis.__('Upload failed ({0})', [status || globalThis.__('network error')])",
    ],
  ],
  '/components/FileUpload/useUploader.ts': [
    said('? ', "__('Cancelled')"),
    said('|| ', "__('Upload failed')"),
    [
      '`Only ${max} file${max === 1 ? "" : "s"} allowed.`',
      "max === 1 ? globalThis.__('Only one file allowed.') : globalThis.__('Only {0} files allowed.', [max])",
    ],
  ],
  '/components/ActivityTimeline/LoadMoreButton.vue': [
    ['?? "Load more"', "?? __('Load more')"],
  ],
  // the age of an activity and its date, by the functions every other page of the CRM uses
  '/components/ActivityTimeline/utils.ts': [
    [
      'import { dayjsLocal } from "frappe-ui";',
      `import { dayjsLocal } from "frappe-ui";
import { timeAgo as ageInWords } from "@/utils";
import { dayInWords } from "@/utils/dayInWords";`,
    ],
    ['return dayjsLocal(date).fromNow();', 'return ageInWords(date);'],
    [
      'return dayjsLocal(date).format(format);',
      `return format === dateTooltipFormat
    ? dayInWords(dayjsLocal(date), "ddd, MMM D, YYYY h:mm a")
    : dayjsLocal(date).format(format);`,
    ],
  ],
  '/components/ActivityTimeline/AttachmentChip.vue': [
    said(': ', "__('Failed to load file')"),
  ],

  // The controls of frappe-ui a value is chosen with: the same words wherever the CRM uses them.
  '/components/MultiSelect/MultiSelect.vue': [
    unlessGiven('placeholder', "__('Select option')"),
    unlessGiven('emptyText', "__('No results')"),
    [
      '`${selectedOptions.value.length} selected`',
      "globalThis.__('{0} selected', [selectedOptions.value.length])",
    ],
    ['`${maxCount} selected`', "globalThis.__('{0} selected', [maxCount])"],
    ['  Clear All\n', "  {{ __('Clear All') }}\n"],
    ['  Select All\n', "  {{ __('Select All') }}\n"],
  ],
  '/components/Combobox/Combobox.vue': [
    unlessGiven('placeholder', "__('Select option')"),
    unlessGiven('emptyText', "__('No results')"),
  ],
  '/components/Select/Select.vue': [
    unlessGiven('placeholder', "__('Select option')"),
    unlessGiven('emptyText', "__('No options')"),
  ],
  '/components/TimePicker/TimePicker.vue': [
    unlessGiven('placeholder', "__('Select time')"),
  ],
  '/components/DatePicker/DatePicker.vue': [
    attribute('aria-label', "__('Shortcuts')"),
    unlessGiven('placeholder', "__('Select date')"),
    attribute('today-label', "__('Today')"),
  ],
  '/components/DatePicker/DateRangePicker.vue': [
    attribute('aria-label', "__('Shortcuts')"),
    unlessGiven('placeholder', "__('Select range')"),
    attribute('today-label', "__('Today')"),
  ],
  '/components/DatePicker/DateTimePicker.vue': [
    attribute('aria-label', "__('Shortcuts')"),
    unlessGiven('placeholder', "__('Select date & time')"),
    attribute('today-label', "__('Now')"),
    attribute('placeholder', "__('Select time')"),
  ],
  '/components/DatePicker/CalendarPanel.vue': [
    ["import { months } from './utils'", CALENDAR],
    ['WEEKDAYS[date.day()]', 'dayName.format(date.toDate())'],
    ['label="previous"', `:label="__('Previous')"`],
    ['label="next"', `:label="__('Next')"`],
    ['label="cycle-calendar-view"', `:label="__('Select month and year')"`],
    attribute('aria-label', "__('Calendar dates')"),
    attribute('aria-label', "__('Select month and year')"),
    attribute('aria-label', "__('Select year')"),
    attribute('aria-label', "__('Select month')"),
  ],
  // The dashboard's charts.
  '/charts/components/ChartLegend.vue': [
    attribute('placeholder', "__('Search series')"),
    attribute('empty-text', "__('No series match')"),
    [
      '`Show ${items.length - shown.length} more series`',
      "__('Show {0} more series', [items.length - shown.length])",
    ],
    ['`+${count} more`', "globalThis.__('+{0} more', [count])"],
    [
      "`${item.hidden ? 'Show' : 'Hide'} ${item.label}`",
      "item.hidden ? globalThis.__('Show {0}', [item.label]) : globalThis.__('Hide {0}', [item.label])",
    ],
  ],
  '/charts/components/ChartContainer.vue': [
    ['>Loading chart<', ">{{ __('Loading chart') }}<"],
    ['>No data to show<', ">{{ __('No data to show') }}<"],
  ],
  '/charts/NumberCard.vue': [['>No data<', ">{{ __('No data') }}<"]],
  '/charts/CalendarHeatmapChart.vue': [
    ["? 'No data'", "? globalThis.__('No data')"],
  ],
  '/components/InputLabeling/RequiredIndicator.vue': [
    ['>(required)<', ">{{ __('(required)') }}<"],
  ],
}

const PACKAGE = /\/(?:frappe-ui|(?:frappe|@framework)\/ui)\//

/**
 * @param {string} code
 * @param {string[][]} rules
 * @param {(word: string) => void} [missed] told each word the file no longer has
 */
export function translateWords(code, rules, missed = () => {}) {
  return rules.reduce((text, [from, to]) => {
    if (!text.includes(from)) missed(from)
    return text.replaceAll(from, () => to)
  }, code)
}

export default function sharedWords() {
  return {
    name: 'neoffice-shared-words',
    enforce: 'pre',
    /**
     * @param {string} code
     * @param {string} id
     */
    transform(code, id) {
      const path = id.replaceAll('\\', '/')
      const end =
        PACKAGE.test(path) &&
        Object.keys(SHARED_WORDS).find((e) => path.endsWith(e))
      if (!end) return null
      const missed = (/** @type {string} */ from) =>
        this.warn(`${end}: « ${from} » is no longer there`)
      return {
        code: translateWords(code, SHARED_WORDS[end], missed),
        map: null,
      }
    },
  }
}

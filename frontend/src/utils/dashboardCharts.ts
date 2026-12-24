// Chart resolvers (CRM's and contributed apps') return the experimental config shape; these map it to frappe-ui/charts props.
import type {
  BarChartProps,
  ChartValueAxisOptions,
  DonutChartProps,
  NumberCardProps,
  SeriesStyle,
  TimeGrain,
} from 'frappe-ui/charts'

type Row = Record<string, unknown>

interface ValueAxisConfig {
  title?: string
  yMin?: number
  yMax?: number
  echartOptions?: Row
}

interface SeriesConfig {
  name: string
  // //// Neoffice — the legend's text, translated by the API (upstream's legend printed the key: « Won Deals », « Forecasted »)
  label?: string
  type: 'bar' | 'line' | 'area'
  color?: string
  axis?: 'y' | 'y2'
  showDataLabels?: boolean
  showDataPoints?: boolean
  lineType?: 'solid' | 'dashed' | 'dotted'
  stackName?: string
  echartOptions?: Row
}

export interface AxisChartConfig {
  data?: Row[]
  title?: string
  subtitle?: string
  colors?: string[]
  xAxis?: {
    key: string
    type?: 'category' | 'time' | 'value'
    timeGrain?: TimeGrain
    title?: string
    echartOptions?: Row
  }
  yAxis?: ValueAxisConfig
  y2Axis?: ValueAxisConfig
  swapXY?: boolean
  stacked?: boolean
  series?: SeriesConfig[]
  echartOptions?: Row
}

export interface DonutChartConfig {
  data?: Row[]
  title?: string
  subtitle?: string
  colors?: string[]
  categoryColumn: string
  valueColumn: string
  maxSliceCount?: number
  showInlineLabels?: boolean
  echartOptions?: Row
}

export type NumberChartConfig = NumberCardProps & { tooltip?: string }

export type DashboardChartConfig = Partial<
  NumberChartConfig & AxisChartConfig & DonutChartConfig
>

export type AxisChartKind = 'line' | 'area' | 'bar'

export function toNumberCardProps(config: NumberChartConfig): NumberCardProps {
  const props = { ...config }
  delete props.tooltip
  return props
}

//// Neoffice — a stage, a source, a loss reason and a territory are records the CRM installs in English, and « Empty »
//// is what the API says for none: upstream's charts print them as they are. The lists already pass them through `__()`,
//// so does the dashboard. A person's name (`salesperson`) is never translated.
const TRANSLATED_CATEGORIES = ['stage', 'source', 'reason', 'territory']

function translateCategory(rows: Row[], key?: string): Row[] {
  if (!key || !TRANSLATED_CATEGORIES.includes(key)) return rows
  return rows.map((row) =>
    row[key] && typeof row[key] === 'string'
      ? { ...row, [key]: __(row[key]) }
      : row,
  )
}

//// Neoffice — the library groups the smallest slices itself past this number, under an « Others » written in English in
//// its code: grouping them here first gives the word in the user's language.
const DONUT_MAX_SLICES = 9

function groupSmallSlices(rows: Row[], config: DonutChartConfig): Row[] {
  const max = config.maxSliceCount || DONUT_MAX_SLICES
  if (rows.length <= max) return rows
  const { categoryColumn: category, valueColumn: value } = config
  const sorted = [...rows].sort((a, b) => Number(b[value]) - Number(a[value]))
  const rest = sorted.slice(max - 1)
  const total = rest.reduce((sum, row) => sum + Number(row[value]), 0)
  return [
    ...sorted.slice(0, max - 1),
    { [category]: __('Others'), [value]: total },
  ]
}

export function toDonutChartProps(config: DonutChartConfig): DonutChartProps {
  return {
    title: config.title,
    subtitle: config.subtitle,
    //// Neoffice — see `translateCategory` and `groupSmallSlices`; upstream: `config.data || []`
    data: groupSmallSlices(
      translateCategory(config.data || [], config.categoryColumn),
      config,
    ),
    //// Neoffice — the caption in the middle of the ring; without it the library prints the column's name (« Count »)
    centerLabel: config.valueColumn === 'count' ? __('Count') : undefined,
    category: config.categoryColumn,
    value: config.valueColumn,
    maxSlices: config.maxSliceCount,
    showDataLabels: config.showInlineLabels,
    palette: config.colors,
    echartOptions: config.echartOptions,
  }
}

export function getAxisChartKind(config: AxisChartConfig): AxisChartKind {
  const types = new Set((config.series || []).map((s) => s.type))
  if (types.size === 1 && types.has('line')) return 'line'
  if (types.size === 1 && types.has('area')) return 'area'
  return 'bar'
}

function toValueAxis(
  axis?: ValueAxisConfig,
): ChartValueAxisOptions | undefined {
  return (
    axis && {
      title: axis.title,
      min: axis.yMin,
      max: axis.yMax,
      echartOptions: axis.echartOptions,
    }
  )
}

export function toAxisChartProps(config: AxisChartConfig): BarChartProps {
  const series = config.series || []
  const seriesConfig: Record<string, SeriesStyle> = {}
  series.forEach((s, i) => {
    seriesConfig[s.name] = {
      // //// Neoffice — the legend's text, see `SeriesConfig.label`
      label: s.label,
      type: s.type,
      color: s.color || config.colors?.[i],
      showDataLabels: s.showDataLabels,
      showDataPoints: s.showDataPoints,
      dashed: s.lineType === 'dashed' || s.lineType === 'dotted' || undefined,
      stackName: s.stackName,
      echartOptions: s.echartOptions,
    }
  })

  const y2 = series.filter((s) => s.axis === 'y2').map((s) => s.name)

  return {
    title: config.title,
    subtitle: config.subtitle,
    //// Neoffice — see `translateCategory`; upstream: `config.data || []`
    data: translateCategory(config.data || [], config.xAxis?.key),
    x: config.xAxis?.key as string,
    y: series.filter((s) => s.axis !== 'y2').map((s) => s.name),
    y2: y2.length ? y2 : undefined,
    seriesConfig,
    stacked: config.stacked,
    xAxis: {
      title: config.xAxis?.title,
      type: config.xAxis?.type,
      timeGrain: config.xAxis?.timeGrain,
      echartOptions: config.xAxis?.echartOptions,
    },
    yAxis: toValueAxis(config.yAxis),
    y2Axis: toValueAxis(config.y2Axis),
    echartOptions: config.echartOptions,
    ...(getAxisChartKind(config) === 'bar' && { horizontal: config.swapXY }),
  }
}

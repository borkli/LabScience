import type { ComputedResult } from '../../api/analysis'

export function formatNullableNumber(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return '-'
  }
  return new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 4 }).format(value)
}

export function formatDateTime(value: string | null) {
  if (!value) {
    return '-'
  }
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function formatContextLabel(key: string, contextLabels?: Record<string, string>) {
  const explicitLabel = contextLabels?.[key]?.trim()
  if (explicitLabel) {
    return explicitLabel
  }
  if (key === 'time_point' || key === 'level_1') {
    return 'Группа 1'
  }
  if (key === 'replicate' || key === 'level_2') {
    return 'Группа 2'
  }
  if (key === 'condition') {
    return 'Значение строки'
  }
  const normalized = key.replace(/_/g, ' ').trim()
  return normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : 'Контекст'
}

type OrderedContextEntry = {
  key: string
  label: string
  value: string | number
}

export type ResultGroupSection = {
  key: string
  title: string
  primaryLabel: string
  primaryValue: string | number
  secondaryKeys: string[]
  rows: ComputedResult[]
}

export type MetricChartPoint = {
  key: string
  category: string
  n: number
  mean: number | null
  sd: number | null
  sem: number | null
  min: number | null
  max: number | null
  median: number | null
  confidenceInterval: ComputedResult['value']['confidence_interval']
}

export type MetricChart = {
  key: string
  title: string
  xAxisLabel: string
  points: MetricChartPoint[]
}

export type MetricChartSection = {
  key: string
  metricName: string
  splitLabel: string | null
  charts: MetricChart[]
}

export type MetricTimeChartPoint = {
  key: string
  category: string
  seriesName: string
  n: number
  mean: number | null
  sd: number | null
  sem: number | null
  min: number | null
  max: number | null
  median: number | null
  confidenceInterval: ComputedResult['value']['confidence_interval']
}

export type MetricTimeChartSection = {
  key: string
  metricName: string
  xAxisLabel: string
  yAxisLabel: string
  categories: string[]
  seriesNames: string[]
  points: MetricTimeChartPoint[]
}

function getOrderedContextEntries(result: ComputedResult): OrderedContextEntry[] {
  const context = result.value.context ?? {}
  const contextLabels = result.value.context_labels ?? {}
  const groupOrder = result.value.group_order?.length
    ? result.value.group_order.filter((key) => key in context)
    : Object.keys(context)
  const orderedKeys = [...groupOrder, ...Object.keys(context).filter((key) => !groupOrder.includes(key))]

  return orderedKeys.map((key) => ({
    key,
    label: formatContextLabel(key, contextLabels),
    value: context[key] as string | number,
  }))
}

export function buildResultSections(results: ComputedResult[]): ResultGroupSection[] {
  const grouped = new Map<string, ResultGroupSection>()

  for (const result of results) {
    const entries = getOrderedContextEntries(result)
    const [primaryEntry] = entries
    const primaryLabel = primaryEntry?.label ?? 'Группа'
    const primaryValue = primaryEntry?.value ?? (result.group_name || 'Общая группа')
    const sectionKey = `${primaryEntry?.key ?? 'group'}:${String(primaryValue)}`
    const secondaryKeys = entries.slice(1).map((entry) => entry.key)

    if (!grouped.has(sectionKey)) {
      grouped.set(sectionKey, {
        key: sectionKey,
        title: `${primaryLabel}: ${String(primaryValue)}`,
        primaryLabel,
        primaryValue,
        secondaryKeys,
        rows: [],
      })
    }

    const section = grouped.get(sectionKey)
    if (section) {
      section.rows.push(result)
      for (const key of secondaryKeys) {
        if (!section.secondaryKeys.includes(key)) {
          section.secondaryKeys.push(key)
        }
      }
    }
  }

  return Array.from(grouped.values())
}

export function buildMetricChartSections(results: ComputedResult[]): MetricChartSection[] {
  const sections = new Map<string, MetricChartSection>()

  for (const result of results) {
    const metricName = result.metric_name
    const entries = getOrderedContextEntries(result)
    const section = sections.get(metricName) ?? {
      key: metricName,
      metricName,
      splitLabel: entries.length > 1 ? entries[0].label : null,
      charts: [],
    }

    const splitEntry = entries.length > 1 ? entries[0] : null
    const categoryEntries = splitEntry ? entries.slice(1) : entries
    const chartKey = splitEntry ? `${splitEntry.key}:${String(splitEntry.value)}` : 'single'
    const chartTitle = splitEntry ? `${splitEntry.label}: ${String(splitEntry.value)}` : 'Сводный график'
    const xAxisLabel = categoryEntries.length
      ? categoryEntries.map((entry) => entry.label).join(' · ')
      : 'Группа'
    const category = categoryEntries.length
      ? categoryEntries.map((entry) => String(entry.value)).join(' · ')
      : 'Все наблюдения'

    let chart = section.charts.find((item) => item.key === chartKey)
    if (!chart) {
      chart = {
        key: chartKey,
        title: chartTitle,
        xAxisLabel,
        points: [],
      }
      section.charts.push(chart)
    }

    chart.points.push({
      key: result.id,
      category,
      n: result.value.n,
      mean: result.value.mean,
      sd: result.value.sd,
      sem: result.value.sem,
      min: result.value.min,
      max: result.value.max,
      median: result.value.median,
      confidenceInterval: result.value.confidence_interval,
    })

    sections.set(metricName, section)
  }

  return Array.from(sections.values())
}

function isTimeContextEntry(entry: OrderedContextEntry) {
  return (
    entry.key === 'time_point' ||
    entry.key === 'level_1' ||
    /время/i.test(entry.label) ||
    /\d+\s*ч/i.test(String(entry.value))
  )
}

function sortTimeLikeLabels(values: string[]) {
  return [...values].sort((left, right) => {
    const leftNumber = Number.parseFloat(left.replace(',', '.'))
    const rightNumber = Number.parseFloat(right.replace(',', '.'))
    if (Number.isFinite(leftNumber) && Number.isFinite(rightNumber)) {
      return leftNumber - rightNumber
    }
    return left.localeCompare(right, 'ru')
  })
}

export function buildMetricTimeChartSections(results: ComputedResult[]): MetricTimeChartSection[] {
  const sections = new Map<string, MetricTimeChartSection>()

  for (const result of results) {
    const entries = getOrderedContextEntries(result)
    const timeEntry = entries.find(isTimeContextEntry)
    const groupEntry = entries.find((entry) => entry !== timeEntry)
    const fallbackEntry = entries[0]
    const category = String(timeEntry?.value ?? fallbackEntry?.value ?? 'Группа')
    const seriesName = String(groupEntry?.value ?? 'Среднее')
    const xAxisLabel = timeEntry ? 'Время, ч' : groupEntry?.label ?? fallbackEntry?.label ?? 'Группа'
    const metricName = result.metric_name
    const section = sections.get(metricName) ?? {
      key: metricName,
      metricName,
      xAxisLabel,
      yAxisLabel: metricName.includes('%') ? 'Среднее, %' : 'Среднее значение',
      categories: [],
      seriesNames: [],
      points: [],
    }

    if (!section.categories.includes(category)) {
      section.categories.push(category)
    }
    if (!section.seriesNames.includes(seriesName)) {
      section.seriesNames.push(seriesName)
    }

    section.points.push({
      key: result.id,
      category,
      seriesName,
      n: result.value.n,
      mean: result.value.mean,
      sd: result.value.sd,
      sem: result.value.sem,
      min: result.value.min,
      max: result.value.max,
      median: result.value.median,
      confidenceInterval: result.value.confidence_interval,
    })

    sections.set(metricName, section)
  }

  return Array.from(sections.values()).map((section) => ({
    ...section,
    categories: sortTimeLikeLabels(section.categories),
    seriesNames: [...section.seriesNames].sort((left, right) => {
      if (/контроль/i.test(left)) {
        return -1
      }
      if (/контроль/i.test(right)) {
        return 1
      }
      return left.localeCompare(right, 'ru', { numeric: true })
    }),
  }))
}

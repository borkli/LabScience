import { useQuery } from '@tanstack/react-query'
import { DownloadOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Collapse, Empty, Table, Tag, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import type { EChartsOption } from 'echarts'
import ReactECharts from 'echarts-for-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAnalysisRun, type ComputedResult } from '../../api/analysis'
import {
  buildMetricTimeChartSections,
  buildResultSections,
  formatContextLabel,
  formatNullableNumber,
  type MetricTimeChartSection,
} from './analysisView'
import { PageBreadcrumbs } from '../layout/PageBreadcrumbs'

const chartPalette = ['#2f7d78', '#7c9d2f', '#b96e2f', '#5d7f91', '#8f5fa1']
const chartBarWidth = 38

function buildTimeChartOption(section: MetricTimeChartSection): EChartsOption {
  const pointBySeriesAndCategory = new Map<string, MetricTimeChartSection['points'][number]>()

  for (const point of section.points) {
    pointBySeriesAndCategory.set(`${point.seriesName}::${point.category}`, point)
  }

  const maxValue = section.points.reduce((current, point) => {
    const upper = point.mean !== null ? point.mean + (point.sem ?? 0) : 0
    return Math.max(current, upper)
  }, 0)

  const errorData = section.points
    .map((point) => {
      if (point.mean === null || point.sem === null) {
        return null
      }

      return {
        value: [
          section.categories.indexOf(point.category),
          point.mean - point.sem,
          point.mean + point.sem,
          section.seriesNames.indexOf(point.seriesName),
          section.seriesNames.length,
        ],
      }
    })
    .filter((item): item is { value: [number, number, number, number, number] } => item !== null)

  return {
    animationDuration: 250,
    color: chartPalette,
    grid: {
      left: 58,
      right: 28,
      top: 76,
      bottom: 68,
      containLabel: true,
    },
    legend: {
      top: 4,
      left: 0,
      itemWidth: 12,
      itemHeight: 12,
      data: section.seriesNames,
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      formatter: (params: unknown) => {
        const entries = (Array.isArray(params) ? params : [params]) as Array<{
          seriesName?: string
          seriesType?: string
          data?: unknown
          axisValue?: string
        }>
        const category = entries.find((entry) => entry.axisValue)?.axisValue ?? section.xAxisLabel
        const lines = [`<strong>${category}</strong>`]

        for (const entry of entries.filter((item) => item.seriesType === 'bar')) {
          const point = entry.data && typeof entry.data === 'object'
            ? (entry.data as { point?: MetricTimeChartSection['points'][number] }).point
            : undefined
          if (!point) {
            continue
          }

          lines.push(
            `${entry.seriesName}: ${formatNullableNumber(point.mean)}`,
            `n: ${point.n}; SD: ${formatNullableNumber(point.sd)}; SEM: ${formatNullableNumber(point.sem)}`,
          )
          if (point.confidenceInterval) {
            lines.push(
              `95% ДИ: ${formatNullableNumber(point.confidenceInterval.low)} - ${formatNullableNumber(point.confidenceInterval.high)}`,
            )
          }
        }

        return lines.join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      name: section.xAxisLabel,
      nameLocation: 'middle',
      nameGap: 36,
      data: section.categories,
      axisLabel: {
        interval: 0,
      },
    },
    yAxis: {
      type: 'value',
      name: section.yAxisLabel,
      nameLocation: 'middle',
      nameRotate: 90,
      nameGap: 46,
      min: 0,
      max: maxValue > 0 ? Math.ceil(maxValue * 1.28) : undefined,
      splitLine: {
        lineStyle: { color: '#e8efef' },
      },
    },
    series: [
      ...section.seriesNames.map((seriesName) => ({
        name: seriesName,
        type: 'bar' as const,
        data: section.categories.map((category) => {
          const point = pointBySeriesAndCategory.get(`${seriesName}::${category}`)
          return {
            value: point?.mean ?? null,
            point,
          }
        }),
        barWidth: chartBarWidth,
        barGap: '0%',
        barCategoryGap: '56%',
        label: {
          show: true,
          position: 'top' as const,
          distance: 12,
          formatter: ({ value }: { value?: unknown }) =>
            typeof value === 'number' ? formatNullableNumber(value) : '',
          color: '#132f34',
          fontWeight: 600,
        },
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
        },
      })),
      {
        name: 'SEM',
        type: 'custom',
        data: errorData,
        silent: true,
        tooltip: { show: false },
        renderItem: (_params, api) => {
          const categoryIndex = api.value(0) as number
          const lowPoint = api.coord([categoryIndex, api.value(1) as number])
          const highPoint = api.coord([categoryIndex, api.value(2) as number])
          const seriesIndex = api.value(3) as number
          const seriesCount = api.value(4) as number
          const barWidth = chartBarWidth
          const groupWidth = barWidth * seriesCount
          const xOffset = -groupWidth / 2 + barWidth * (seriesIndex + 0.5)
          const x = highPoint[0] + xOffset
          const halfWidth = Math.min(10, barWidth * 0.34)

          return {
            type: 'group',
            children: [
              {
                type: 'line',
                shape: { x1: x, y1: lowPoint[1], x2: x, y2: highPoint[1] },
                style: { stroke: '#153c3b', lineWidth: 1.5 },
              },
              {
                type: 'line',
                shape: { x1: x - halfWidth, y1: lowPoint[1], x2: x + halfWidth, y2: lowPoint[1] },
                style: { stroke: '#153c3b', lineWidth: 1.5 },
              },
              {
                type: 'line',
                shape: { x1: x - halfWidth, y1: highPoint[1], x2: x + halfWidth, y2: highPoint[1] },
                style: { stroke: '#153c3b', lineWidth: 1.5 },
              },
            ],
          }
        },
      },
    ],
  }
}

export function AnalysisRunDetailPage() {
  const { runId } = useParams()
  const navigate = useNavigate()
  const [messageApi, messageContext] = message.useMessage()
  const [isExporting, setIsExporting] = useState(false)

  const analysisRunQuery = useQuery({
    queryKey: ['analysis-run', runId],
    queryFn: () => getAnalysisRun(runId as string),
    enabled: Boolean(runId),
  })
  const analysisRun = analysisRunQuery.data
  const resultSections = useMemo(
    () => buildResultSections(analysisRun?.computed_results ?? []),
    [analysisRun?.computed_results],
  )
  const metricChartSections = useMemo(
    () => buildMetricTimeChartSections(analysisRun?.computed_results ?? []),
    [analysisRun?.computed_results],
  )

  if (!runId) {
    return null
  }

  if (analysisRunQuery.isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Результат расчета не найден"
        description="Проверьте доступ или вернитесь в эксперимент."
        action={<Button onClick={() => navigate('/studies')}>К исследованиям</Button>}
      />
    )
  }

  function handleExportReport() {
    setIsExporting(true)
    window.setTimeout(() => {
      setIsExporting(false)
      messageApi.success('Отчет подготовлен к выгрузке')
    }, 900)
  }

  return (
    <>
      {messageContext}
      <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar__main">
          <PageBreadcrumbs
            backFallbackPath={
              analysisRun
                ? `/studies/${analysisRun.dataset.study_id}/experiments/${analysisRun.dataset.experiment_id}`
                : '/studies'
            }
            items={[
              { label: 'Исследования', path: '/studies' },
              analysisRun
                ? { label: analysisRun.dataset.study_title, path: `/studies/${analysisRun.dataset.study_id}` }
                : { label: 'Исследование' },
              analysisRun
                ? {
                    label: analysisRun.dataset.experiment_title,
                    path: `/studies/${analysisRun.dataset.study_id}/experiments/${analysisRun.dataset.experiment_id}`,
                  }
                : { label: 'Эксперимент' },
              { label: 'Описательная статистика' },
            ]}
          />
          <Typography.Title level={1} className="page-title">
            Описательная статистика
          </Typography.Title>
        </div>
        <div className="page-toolbar__actions">
          <Button icon={<DownloadOutlined />} onClick={handleExportReport} loading={isExporting}>
            Экспортировать
          </Button>
        </div>
      </div>

      <Card
        className="panel panel-section panel-section--scroll-safe"
        title="Результаты"
        loading={analysisRunQuery.isLoading}
      >
        {analysisRun?.error_message ? (
          <Alert type="error" showIcon message="Расчет завершился с ошибкой" description={analysisRun.error_message} />
        ) : null}

        {analysisRun?.computed_results.length ? (
          <div className="analysis-results">
            <Collapse
              className="analysis-results__sections"
              defaultActiveKey={[]}
              items={resultSections.map((section) => {
                const sectionColumns: ColumnsType<ComputedResult> = [
                  { title: 'Показатель', dataIndex: 'metric_name', key: 'metric_name', width: 132 },
                  ...section.secondaryKeys.map((key) => ({
                    title: formatContextLabel(key, section.rows[0]?.value.context_labels),
                    key,
                    width: 116,
                    render: (_: unknown, row: ComputedResult) => row.value.context?.[key] ?? '-',
                  })),
                  {
                    title: 'n',
                    dataIndex: ['value', 'n'],
                    key: 'n',
                    width: 72,
                  },
                  {
                    title: 'Среднее',
                    dataIndex: ['value', 'mean'],
                    key: 'mean',
                    width: 100,
                    render: formatNullableNumber,
                  },
                  {
                    title: 'SD',
                    dataIndex: ['value', 'sd'],
                    key: 'sd',
                    width: 100,
                    render: formatNullableNumber,
                  },
                  {
                    title: 'SEM',
                    dataIndex: ['value', 'sem'],
                    key: 'sem',
                    width: 100,
                    render: formatNullableNumber,
                  },
                  {
                    title: '95% ДИ',
                    key: 'confidence_interval',
                    width: 132,
                    render: (_: unknown, row: ComputedResult) => {
                      const interval = row.value.confidence_interval
                      if (!interval) {
                        return '-'
                      }
                      return `${formatNullableNumber(interval.low)} - ${formatNullableNumber(interval.high)}`
                    },
                  },
                  {
                    title: 'Мин-макс',
                    key: 'range',
                    width: 112,
                    render: (_: unknown, row: ComputedResult) =>
                      `${formatNullableNumber(row.value.min)} - ${formatNullableNumber(row.value.max)}`,
                  },
                  {
                    title: 'Медиана',
                    dataIndex: ['value', 'median'],
                    key: 'median',
                    width: 96,
                    render: formatNullableNumber,
                  },
                ]

                return {
                  key: section.key,
                  label: (
                    <div className="analysis-section-header">
                      <div className="analysis-section-header__title">{section.title}</div>
                      <Tag>{section.rows.length} строк</Tag>
                    </div>
                  ),
                  children: (
                    <div className="analysis-results__table-wrap">
                      <Table
                        className="analysis-results__table"
                        rowKey="id"
                        columns={sectionColumns}
                        dataSource={section.rows}
                        pagination={false}
                        scroll={{ x: 960 }}
                      />
                    </div>
                  ),
                }
              })}
            />
          </div>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Результаты пока не сформированы" />
        )}
      </Card>

      {metricChartSections.length ? (
        <Card
          className="panel panel-section"
          title="Графики"
        >
          <div className="analysis-time-charts">
            {metricChartSections.map((section) => (
              <section key={section.key} id={`chart-${section.key}`} className="analysis-time-chart-card">
                <div className="analysis-chart-card__header">
                  <div>
                    <div className="analysis-chart-card__title">{section.metricName}</div>
                  </div>
                  <Tag>{section.seriesNames.length} групп</Tag>
                </div>
                <ReactECharts
                  option={buildTimeChartOption(section)}
                  className="analysis-time-chart"
                  notMerge
                  lazyUpdate
                />
              </section>
            ))}
          </div>
        </Card>
      ) : null}
      </div>
    </>
  )
}

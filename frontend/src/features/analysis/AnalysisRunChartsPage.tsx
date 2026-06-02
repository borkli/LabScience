import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Empty, Tag, Typography } from 'antd'
import type { EChartsOption } from 'echarts'
import ReactECharts from 'echarts-for-react'
import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAnalysisRun } from '../../api/analysis'
import { PageBreadcrumbs } from '../layout/PageBreadcrumbs'
import { buildMetricChartSections, formatDateTime, formatNullableNumber } from './analysisView'

function buildMetricChartOption(chartTitle: string, categories: string[], points: Array<{
  category: string
  mean: number | null
  sem: number | null
  sd: number | null
  median: number | null
  min: number | null
  max: number | null
  n: number
  confidenceInterval?: { level: number; low: number; high: number } | null
}>) {
  const barData = points.map((point) => ({
    value: point.mean,
    point,
  }))
  const errorData = points
    .map((point, index) => {
      if (point.mean === null || point.sem === null) {
        return null
      }
      return {
        value: [index, point.mean - point.sem, point.mean + point.sem],
      }
    })
    .filter((item): item is { value: [number, number, number] } => item !== null)

  const maxValue = points.reduce((current, point) => {
    const upper = point.mean !== null
      ? point.mean + (point.sem ?? 0)
      : 0
    return Math.max(current, upper)
  }, 0)

  const rotateLabels = categories.some((label) => label.length > 14)

  const option: EChartsOption = {
    animationDuration: 250,
    grid: {
      left: 56,
      right: 24,
      top: 42,
      bottom: rotateLabels ? 92 : 64,
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
      formatter: (params: unknown) => {
        const entries = (Array.isArray(params) ? params : [params]) as Array<{
          seriesType?: string
          data?: unknown
        }>
        const barEntry = entries.find((entry) => entry.seriesType === 'bar')
        const point = barEntry?.data && typeof barEntry.data === 'object'
          ? (barEntry.data as { point?: typeof points[number] }).point
          : undefined
        if (!point) {
          return chartTitle
        }

        const lines = [
          `<strong>${point.category}</strong>`,
          `Среднее: ${formatNullableNumber(point.mean)}`,
          `Число наблюдений (n): ${point.n}`,
          `Стандартное отклонение (SD): ${formatNullableNumber(point.sd)}`,
          `Стандартная ошибка среднего (SEM): ${formatNullableNumber(point.sem)}`,
          `Медиана: ${formatNullableNumber(point.median)}`,
          `Диапазон: ${formatNullableNumber(point.min)} - ${formatNullableNumber(point.max)}`,
        ]

        if (point.confidenceInterval) {
          lines.push(
            `95% доверительный интервал: ${formatNullableNumber(point.confidenceInterval.low)} - ${formatNullableNumber(point.confidenceInterval.high)}`,
          )
        }

        return lines.join('<br/>')
      },
    },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: {
        interval: 0,
        rotate: rotateLabels ? 24 : 0,
      },
    },
    yAxis: {
      type: 'value',
      name: 'Среднее значение',
      min: 0,
      max: maxValue > 0 ? Math.ceil(maxValue * 1.15) : undefined,
      splitLine: {
        lineStyle: {
          color: '#e8efef',
        },
      },
    },
    series: [
      {
        name: 'Среднее',
        type: 'bar',
        data: barData,
        barMaxWidth: 52,
        itemStyle: {
          color: '#2f7d78',
          borderRadius: [8, 8, 0, 0],
        },
      },
      {
        name: 'SEM',
        type: 'custom',
        data: errorData,
        silent: true,
        tooltip: {
          show: false,
        },
        renderItem: (_params, api) => {
          const categoryIndex = api.value(0) as number
          const lowPoint = api.coord([categoryIndex, api.value(1) as number])
          const highPoint = api.coord([categoryIndex, api.value(2) as number])
          const halfWidth = 8

          return {
            type: 'group',
            children: [
              {
                type: 'line',
                shape: {
                  x1: lowPoint[0],
                  y1: lowPoint[1],
                  x2: highPoint[0],
                  y2: highPoint[1],
                },
                style: {
                  stroke: '#153c3b',
                  lineWidth: 1.5,
                },
              },
              {
                type: 'line',
                shape: {
                  x1: lowPoint[0] - halfWidth,
                  y1: lowPoint[1],
                  x2: lowPoint[0] + halfWidth,
                  y2: lowPoint[1],
                },
                style: {
                  stroke: '#153c3b',
                  lineWidth: 1.5,
                },
              },
              {
                type: 'line',
                shape: {
                  x1: highPoint[0] - halfWidth,
                  y1: highPoint[1],
                  x2: highPoint[0] + halfWidth,
                  y2: highPoint[1],
                },
                style: {
                  stroke: '#153c3b',
                  lineWidth: 1.5,
                },
              },
            ],
          }
        },
      },
    ],
  }

  return option
}

export function AnalysisRunChartsPage() {
  const { runId } = useParams()
  const navigate = useNavigate()

  const analysisRunQuery = useQuery({
    queryKey: ['analysis-run', runId],
    queryFn: () => getAnalysisRun(runId as string),
    enabled: Boolean(runId),
  })

  const analysisRun = analysisRunQuery.data
  const metricSections = useMemo(
    () => buildMetricChartSections(analysisRun?.computed_results ?? []),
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
        message="Графики результата недоступны"
        description="Проверьте доступ или вернитесь в эксперимент."
        action={<Button onClick={() => navigate('/studies')}>К исследованиям</Button>}
      />
    )
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar__main">
          <PageBreadcrumbs
            backFallbackPath={analysisRun ? `/analysis-runs/${analysisRun.id}` : '/studies'}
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
              analysisRun ? { label: 'Описательная статистика', path: `/analysis-runs/${analysisRun.id}` } : { label: 'Расчет' },
              { label: 'Графики' },
            ]}
          />
          <Typography.Title level={1} className="page-title">
            Графики результата
          </Typography.Title>
        </div>
        <div className="page-toolbar__actions">
          <Button onClick={() => navigate(`/analysis-runs/${runId}`)}>К таблице результата</Button>
        </div>
      </div>

      <Card className="panel" loading={analysisRunQuery.isLoading}>
        {analysisRun ? (
          <div className="entity-summary">
            <div className="entity-summary__item entity-summary__item--grow">
              <span className="entity-summary__label">Таблица</span>
              <span className="entity-summary__value entity-summary__value--truncate" title={analysisRun.dataset.title}>
                {analysisRun.dataset.title}
              </span>
            </div>
            <div className="entity-summary__item">
              <span className="entity-summary__label">Файл</span>
              <span className="entity-summary__value">{analysisRun.dataset.source_file_name || '-'}</span>
            </div>
            <div className="entity-summary__item">
              <span className="entity-summary__label">Лист</span>
              <span className="entity-summary__value">{analysisRun.dataset.sheet_name || '-'}</span>
            </div>
            <div className="entity-summary__item">
              <span className="entity-summary__label">Выполнен</span>
              <span className="entity-summary__value">{formatDateTime(analysisRun.completed_at)}</span>
            </div>
          </div>
        ) : null}
      </Card>

      <Card className="panel panel-section" title="Схема построения">
        <div className="analysis-chart-notes">
          <Typography.Text>
            Для дипломного сценария графики строятся по каждому показателю отдельно. Если в результате есть временные точки вроде
            {' '}
            <strong>22 ч</strong>
            {' '}
            и
            {' '}
            <strong>44 ч</strong>
            , приложение показывает отдельный график для каждого такого среза.
          </Typography.Text>
          <div className="analysis-chart-notes__tags">
            <Tag color="processing">Столбчатая диаграмма</Tag>
            <Tag color="success">Ошибки: SEM</Tag>
            <Tag color="default">95% CI в tooltip</Tag>
          </div>
        </div>
      </Card>

      {metricSections.length ? (
        metricSections.map((section) => (
          <Card
            key={section.key}
            className="panel panel-section"
            title={section.metricName}
            extra={
              section.splitLabel ? (
                <Typography.Text className="panel-subtitle">Разбиение: {section.splitLabel}</Typography.Text>
              ) : null
            }
          >
            <div className="analysis-chart-grid">
              {section.charts.map((chart) => (
                <section key={chart.key} className="analysis-chart-card">
                  <div className="analysis-chart-card__header">
                    <div>
                      <div className="analysis-chart-card__title">{chart.title}</div>
                      <div className="analysis-chart-card__subtitle">Ось X: {chart.xAxisLabel}</div>
                    </div>
                    <Tag>{chart.points.length} групп</Tag>
                  </div>
                  <ReactECharts
                    option={buildMetricChartOption(
                      `${section.metricName} · ${chart.title}`,
                      chart.points.map((point) => point.category),
                      chart.points,
                    )}
                    className="analysis-chart"
                    notMerge
                    lazyUpdate
                  />
                </section>
              ))}
            </div>
          </Card>
        ))
      ) : (
        <Card className="panel panel-section">
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Для этого расчета пока нет данных для построения графиков" />
        </Card>
      )}
    </div>
  )
}

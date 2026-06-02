import { CalculatorOutlined } from '@ant-design/icons'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Empty, Table, Tag, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { createDatasetAnalysisRun, getExperimentAnalysisRuns, type AnalysisRun } from '../../api/analysis'
import { getExperimentDatasets, type Dataset } from '../../api/imports'

type ExperimentAnalysisPanelProps = {
  experimentId: string
}

function formatDateTime(value: string | null) {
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

function getRunStatusTag(status: AnalysisRun['status']) {
  if (status === 'completed') {
    return <Tag color="success">Выполнен</Tag>
  }
  if (status === 'failed') {
    return <Tag color="error">Ошибка</Tag>
  }
  return <Tag>Ожидает</Tag>
}

export function ExperimentAnalysisPanel({ experimentId }: ExperimentAnalysisPanelProps) {
  const navigate = useNavigate()
  const [messageApi, messageContext] = message.useMessage()

  const datasetsQuery = useQuery({
    queryKey: ['experiment-datasets', experimentId],
    queryFn: () => getExperimentDatasets(experimentId),
    enabled: Boolean(experimentId),
  })

  const runsQuery = useQuery({
    queryKey: ['experiment-analysis-runs', experimentId],
    queryFn: () => getExperimentAnalysisRuns(experimentId),
    enabled: Boolean(experimentId),
  })

  const createRunMutation = useMutation({
    mutationFn: (datasetId: string) => createDatasetAnalysisRun(datasetId, { method: 'descriptive' }),
    onSuccess: (analysisRun) => {
      messageApi.success('Расчет выполнен')
      navigate(`/analysis-runs/${analysisRun.id}`)
    },
    onError: () => {
      messageApi.error('Не удалось выполнить расчет')
    },
  })

  const confirmedTables = useMemo(() => {
    const datasets = (datasetsQuery.data?.results ?? []).filter((dataset) => dataset.status === 'validated')
    const unique = new Map<string, Dataset>()
    for (const dataset of datasets) {
      const key = dataset.template_id
        ? `template::${dataset.template_id}`
        : [dataset.title.trim().toLowerCase(), dataset.sheet_name.trim().toLowerCase()].join('::')
      if (!unique.has(key)) {
        unique.set(key, dataset)
      }
    }
    return Array.from(unique.values())
  }, [datasetsQuery.data?.results])

  const runColumns: ColumnsType<AnalysisRun> = [
    {
      title: 'Таблица',
      key: 'table',
      render: (_, run) => (
        <div>
          <div className="strong-cell">{run.dataset.title}</div>
          <div className="secondary-cell">{[run.dataset.source_file_name, run.dataset.sheet_name].filter(Boolean).join(' · ')}</div>
        </div>
      ),
    },
    {
      title: 'Метод',
      dataIndex: 'method',
      key: 'method',
      width: 220,
      render: () => 'Описательная статистика',
    },
    {
      title: 'Статус',
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (value: AnalysisRun['status']) => getRunStatusTag(value),
    },
    {
      title: 'Завершен',
      dataIndex: 'completed_at',
      key: 'completed_at',
      width: 180,
      render: (value: string | null) => formatDateTime(value),
    },
  ]

  return (
    <>
      {messageContext}
      <Card className="panel panel-section" title="Расчеты">
        {datasetsQuery.isError ? (
          <Alert
            type="error"
            showIcon
            message="Не удалось загрузить список таблиц"
            description="Повторите попытку позже."
          />
        ) : null}

        <div className="analysis-panel">
          <div className="analysis-panel__block">
            {confirmedTables.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Сначала подтвердите хотя бы одну таблицу"
              />
            ) : (
              <div className="analysis-table-list">
                {confirmedTables.map((dataset: Dataset) => (
                  <div key={dataset.id} className="analysis-table-card">
                    <div className="analysis-table-card__main">
                      <div className="analysis-table-card__title">{dataset.title}</div>
                      <div className="analysis-table-card__meta">
                        {[dataset.source_file_name, dataset.sheet_name].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    <Button
                      type="primary"
                      icon={<CalculatorOutlined />}
                      onClick={() => createRunMutation.mutate(dataset.id)}
                      loading={createRunMutation.isPending}
                    >
                      Описательная статистика
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="analysis-panel__block">
            <div className="analysis-panel__block-header">
              <Typography.Title level={5} className="analysis-panel__title">
                Последние расчеты
              </Typography.Title>
            </div>

            {runsQuery.isError ? (
              <Alert
                type="error"
                showIcon
                message="Не удалось загрузить историю расчетов"
                description="Повторите попытку позже."
              />
            ) : runsQuery.data?.results.length ? (
              <Table
                rowKey="id"
                columns={runColumns}
                dataSource={runsQuery.data.results}
                pagination={false}
                scroll={{ x: true }}
                rowClassName="table-row-clickable"
                onRow={(run) => ({
                  onClick: () => navigate(`/analysis-runs/${run.id}`),
                })}
              />
            ) : (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Расчеты по этому эксперименту пока не запускались"
              />
            )}
          </div>
        </div>
      </Card>
    </>
  )
}

import { EllipsisOutlined, PlusOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, Dropdown, Empty, Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageBreadcrumbs } from '../layout/PageBreadcrumbs'
import {
  activateExperiment,
  archiveExperiment,
  getStudy,
  getStudyExperiments,
  type Experiment,
  type ExperimentStatus,
} from '../../api/studies'
import { ExperimentCreateModal } from './ExperimentCreateModal'
import { StatusTag } from './status'

function formatDate(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('ru-RU').format(new Date(value))
}

export function StudyDetailPage() {
  const { studyId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [createExperimentOpen, setCreateExperimentOpen] = useState(false)

  const studyQuery = useQuery({
    queryKey: ['study', studyId],
    queryFn: () => getStudy(studyId as string),
    enabled: Boolean(studyId),
  })

  const experimentsQuery = useQuery({
    queryKey: ['study-experiments', studyId],
    queryFn: () => getStudyExperiments(studyId as string, { page_size: 100 }),
    enabled: Boolean(studyId),
  })

  const activateMutation = useMutation({
    mutationFn: activateExperiment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['study-experiments', studyId] }),
  })

  const archiveMutation = useMutation({
    mutationFn: archiveExperiment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['study-experiments', studyId] }),
  })

  const columns = useMemo<ColumnsType<Experiment>>(
    () => [
      {
        title: 'Название',
        dataIndex: 'title',
        key: 'title',
        width: 260,
        render: (title: string) => (
          <span className="strong-cell strong-cell--truncate" title={title}>
            {title}
          </span>
        ),
      },
      {
        title: 'Статус',
        dataIndex: 'status',
        key: 'status',
        width: 100,
        render: (status: ExperimentStatus) => <StatusTag status={status} />,
      },
      {
        title: 'Начало',
        dataIndex: 'started_at',
        key: 'started_at',
        width: 92,
        render: formatDate,
      },
      {
        title: 'Завершение',
        dataIndex: 'finished_at',
        key: 'finished_at',
        width: 112,
        render: formatDate,
      },
      {
        title: 'Датасеты',
        dataIndex: 'datasets_count',
        key: 'datasets_count',
        width: 88,
        align: 'right',
      },
      {
        title: 'Расчеты',
        dataIndex: 'analysis_runs_count',
        key: 'analysis_runs_count',
        width: 82,
        align: 'right',
      },
      {
        title: '',
        key: 'actions',
        width: 56,
        align: 'right',
        render: (_, experiment) => (
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                ...(experiment.status !== 'active'
                  ? [{ key: 'activate', label: 'Активировать' }]
                  : []),
                ...(experiment.status !== 'archived'
                  ? [{ key: 'archive', label: 'В архив' }]
                  : []),
              ],
              onClick: ({ key }) => {
                if (key === 'activate') {
                  activateMutation.mutate(experiment.id)
                }
                if (key === 'archive') {
                  archiveMutation.mutate(experiment.id)
                }
              },
            }}
          >
            <Button
              size="small"
              icon={<EllipsisOutlined />}
              aria-label="Действия эксперимента"
              onClick={(event) => event.stopPropagation()}
            />
          </Dropdown>
        ),
      },
    ],
    [activateMutation, archiveMutation],
  )

  if (!studyId) {
    return null
  }

  if (studyQuery.isError) {
    return (
      <Alert
        type="error"
        showIcon
        title="Исследование не найдено"
        description="Проверьте доступ или вернитесь к списку исследований."
        action={<Button onClick={() => navigate('/studies')}>К списку</Button>}
      />
    )
  }

  const study = studyQuery.data

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar__main">
          <PageBreadcrumbs
            backFallbackPath="/studies"
            items={[
              { label: 'Исследования', path: '/studies' },
              { label: study?.title ?? 'Исследование' },
            ]}
          />
          <div className="page-title-row">
            <Typography.Title level={1} className="page-title">
              {study?.title ?? 'Исследование'}
            </Typography.Title>
            {study ? <StatusTag status={study.status} /> : null}
          </div>
        </div>
      </div>

      <Card
        className="panel"
        title="Эксперименты"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateExperimentOpen(true)}>
            Создать
          </Button>
        }
      >
        {experimentsQuery.isError ? (
          <Alert type="error" showIcon title="Не удалось загрузить эксперименты" />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={experimentsQuery.data?.results ?? []}
            loading={experimentsQuery.isLoading || experimentsQuery.isFetching}
            pagination={false}
            rowClassName="table-row-clickable"
            onRow={(record) => ({
              onClick: () => navigate(`/studies/${studyId}/experiments/${record.id}`),
            })}
            locale={{
              emptyText: (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Экспериментов пока нет">
                  <Button type="primary" onClick={() => setCreateExperimentOpen(true)}>
                    Создать эксперимент
                  </Button>
                </Empty>
              ),
            }}
            scroll={{ x: 760 }}
          />
        )}
      </Card>

      <ExperimentCreateModal
        open={createExperimentOpen}
        studyId={studyId}
        onClose={() => setCreateExperimentOpen(false)}
      />
    </div>
  )
}

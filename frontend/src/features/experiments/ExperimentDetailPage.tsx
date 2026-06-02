import { useQuery } from '@tanstack/react-query'
import { Alert, Button, Card, Typography } from 'antd'
import { useNavigate, useParams } from 'react-router-dom'
import { getExperiment } from '../../api/studies'
import { ExperimentAnalysisPanel } from './ExperimentAnalysisPanel'
import { ExperimentImportPanel } from './ExperimentImportPanel'
import { PageBreadcrumbs } from '../layout/PageBreadcrumbs'
import { StatusTag } from '../studies/status'

function formatDate(value: string | null) {
  if (!value) {
    return '-'
  }

  return new Intl.DateTimeFormat('ru-RU').format(new Date(value))
}

function formatPeriod(startedAt: string | null, finishedAt: string | null) {
  if (startedAt && finishedAt) {
    return `${formatDate(startedAt)} - ${formatDate(finishedAt)}`
  }

  if (startedAt) {
    return `c ${formatDate(startedAt)}`
  }

  if (finishedAt) {
    return `до ${formatDate(finishedAt)}`
  }

  return 'Не задан'
}

export function ExperimentDetailPage() {
  const { studyId, experimentId } = useParams()
  const navigate = useNavigate()

  const experimentQuery = useQuery({
    queryKey: ['experiment', experimentId],
    queryFn: () => getExperiment(experimentId as string),
    enabled: Boolean(experimentId),
  })

  if (!studyId || !experimentId) {
    return null
  }

  if (experimentQuery.isError) {
    return (
      <Alert
        type="error"
        showIcon
        message="Эксперимент не найден"
        description="Проверьте доступ или вернитесь в карточку исследования."
        action={<Button onClick={() => navigate(`/studies/${studyId}`)}>К исследованию</Button>}
      />
    )
  }

  const experiment = experimentQuery.data

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div className="page-toolbar__main">
          <PageBreadcrumbs
            backFallbackPath={`/studies/${studyId}`}
            items={[
              { label: 'Исследования', path: '/studies' },
              { label: experiment?.study_title ?? 'Исследование', path: `/studies/${studyId}` },
              { label: experiment?.title ?? 'Эксперимент' },
            ]}
          />
          <Typography.Title level={1} className="page-title">
            {experiment?.title ?? 'Эксперимент'}
          </Typography.Title>
        </div>
      </div>

      <Card className="panel" loading={experimentQuery.isLoading}>
        {experiment ? (
          <div className="entity-summary">
            <div className="entity-summary__item entity-summary__item--compact">
              <span className="entity-summary__label">Статус</span>
              <span className="entity-summary__value">
                <StatusTag status={experiment.status} />
              </span>
            </div>
            <div className="entity-summary__item entity-summary__item--grow">
              <span className="entity-summary__label">Исследование</span>
              <span className="entity-summary__value entity-summary__value--truncate" title={experiment.study_title}>
                {experiment.study_title}
              </span>
            </div>
            <div className="entity-summary__item">
              <span className="entity-summary__label">Период</span>
              <span className="entity-summary__value">{formatPeriod(experiment.started_at, experiment.finished_at)}</span>
            </div>
          </div>
        ) : null}
      </Card>

      {experiment ? <ExperimentImportPanel experimentId={experimentId} studyId={experiment.study_id} /> : null}
      {experiment ? <ExperimentAnalysisPanel experimentId={experimentId} /> : null}
    </div>
  )
}

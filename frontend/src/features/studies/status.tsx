import { Tag } from 'antd'
import type { ExperimentStatus, StudyStatus } from '../../api/studies'

const statusConfig: Record<StudyStatus | ExperimentStatus, { label: string }> = {
  draft: { label: 'Черновик' },
  active: { label: 'Активно' },
  archived: { label: 'Архив' },
}

export function StatusTag({ status }: { status: StudyStatus | ExperimentStatus }) {
  const config = statusConfig[status]
  return <Tag className={`status-tag status-tag--${status}`}>{config.label}</Tag>
}

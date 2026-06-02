import { EllipsisOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, Dropdown, Empty, Input, Select, Table, Typography } from 'antd'
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AuthUser } from '../../api/auth'
import {
  activateStudy,
  archiveStudy,
  getStudies,
  type Study,
  type StudyStatus,
} from '../../api/studies'
import { StatusTag } from './status'
import { statusOptions } from './statusOptions'
import { StudyCreateModal } from './StudyCreateModal'

type StudyListPageProps = {
  user: AuthUser
}

const pageSize = 10

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

export function StudyListPage({ user }: StudyListPageProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StudyStatus | undefined>()
  const [createOpen, setCreateOpen] = useState(false)

  const studiesQuery = useQuery({
    queryKey: ['studies', { page, search, status }],
    queryFn: () => getStudies({ page, page_size: pageSize, search: search || undefined, status }),
  })

  const activateMutation = useMutation({
    mutationFn: activateStudy,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['studies'] }),
  })

  const archiveMutation = useMutation({
    mutationFn: archiveStudy,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['studies'] }),
  })

  const columns = useMemo<ColumnsType<Study>>(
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
        width: 112,
        render: (value: StudyStatus) => <StatusTag status={value} />,
      },
      {
        title: 'Подразделение',
        dataIndex: ['department', 'name'],
        key: 'department',
        width: 220,
        ellipsis: true,
      },
      {
        title: 'Эксп.',
        dataIndex: 'experiments_count',
        key: 'experiments_count',
        width: 86,
        align: 'right',
      },
      {
        title: 'Датасеты',
        dataIndex: 'datasets_count',
        key: 'datasets_count',
        width: 104,
        align: 'right',
      },
      {
        title: 'Создал',
        dataIndex: ['created_by', 'full_name'],
        key: 'created_by',
        width: 180,
        render: (name: string, study) => name || study.created_by.email,
        ellipsis: true,
      },
      {
        title: 'Обновлено',
        dataIndex: 'updated_at',
        key: 'updated_at',
        width: 156,
        render: formatDateTime,
      },
      {
        title: '',
        key: 'actions',
        width: 56,
        align: 'right',
        render: (_, study) => (
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                ...(study.status !== 'active' ? [{ key: 'activate', label: 'Активировать' }] : []),
                ...(study.status !== 'archived' ? [{ key: 'archive', label: 'В архив' }] : []),
              ],
              onClick: ({ key }) => {
                if (key === 'activate') {
                  activateMutation.mutate(study.id)
                }
                if (key === 'archive') {
                  archiveMutation.mutate(study.id)
                }
              },
            }}
          >
            <Button
              size="small"
              icon={<EllipsisOutlined />}
              aria-label="Действия исследования"
              onClick={(event) => event.stopPropagation()}
            />
          </Dropdown>
        ),
      },
    ],
    [activateMutation, archiveMutation, navigate],
  )

  function handleTableChange(pagination: TablePaginationConfig) {
    setPage(pagination.current ?? 1)
  }

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div>
          <Typography.Title level={1} className="page-title">
            Исследования
          </Typography.Title>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
          Создать
        </Button>
      </div>

      <Card className="panel">
        <div className="table-toolbar">
          <Input.Search
            allowClear
            placeholder="Поиск по названию"
            onSearch={(value) => {
              setPage(1)
              setSearch(value.trim())
            }}
            className="table-search"
          />
          <Select
            value={status ?? ''}
            options={statusOptions}
            className="status-filter"
            onChange={(value) => {
              setPage(1)
              setStatus(value ? (value as StudyStatus) : undefined)
            }}
          />
          <Button icon={<ReloadOutlined />} onClick={() => studiesQuery.refetch()} />
        </div>

        {studiesQuery.isError ? (
          <Alert
            type="error"
            showIcon
            title="Не удалось загрузить исследования"
            description="Проверьте соединение с backend или повторите запрос."
          />
        ) : (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={studiesQuery.data?.results ?? []}
            loading={studiesQuery.isLoading || studiesQuery.isFetching}
            rowClassName="table-row-clickable"
            onRow={(record) => ({
              onClick: () => navigate(`/studies/${record.id}`),
            })}
            pagination={{
              current: page,
              pageSize,
              total: studiesQuery.data?.count ?? 0,
              showSizeChanger: false,
            }}
            onChange={handleTableChange}
            locale={{
              emptyText: (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Исследований пока нет"
                >
                  <Button type="primary" onClick={() => setCreateOpen(true)}>
                    Создать исследование
                  </Button>
                </Empty>
              ),
            }}
            scroll={{ x: 1080 }}
          />
        )}
      </Card>

      <StudyCreateModal
        open={createOpen}
        user={user}
        onClose={() => setCreateOpen(false)}
        onCreated={(studyId) => {
          setCreateOpen(false)
          navigate(`/studies/${studyId}`)
        }}
      />
    </div>
  )
}

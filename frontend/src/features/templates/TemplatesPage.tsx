import { DeleteOutlined, EditOutlined, FileSearchOutlined } from '@ant-design/icons'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, Drawer, Empty, Input, Popconfirm, Select, Space, Statistic, Table, Tag, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { archiveTemplate, getTemplates, updateTemplate, type DatasetTemplate } from '../../api/imports'
import { getStudies, type Study } from '../../api/studies'

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function buildTemplateModeLabel(template: DatasetTemplate) {
  const mode = template.mapping_config.normalization?.mode
  return mode === 'contextual' ? 'Контекстная' : 'Плоская'
}

function buildMetricsCount(template: DatasetTemplate) {
  return template.mapping_config.columns.filter((column) => column.role === 'value').length
}

function buildContextCount(template: DatasetTemplate) {
  const normalization = template.mapping_config.normalization
  if (!normalization) {
    return template.mapping_config.columns.filter((column) => column.role === 'group').length
  }
  if (normalization.mode === 'flat') {
    return normalization.column_roles?.filter((column) => column.role === 'context_field').length ?? 0
  }
  return normalization.row_rules?.filter((rule) => rule.type === 'context_row').length ?? 0
}

function buildIgnoreRulesCount(template: DatasetTemplate) {
  return (
    template.mapping_config.normalization?.row_rules?.filter(
      (rule) => rule.type === 'ignore_row' || rule.type === 'ignore_section' || rule.type === 'ignore_tail',
    ).length ?? 0
  )
}

function buildAnalysisMethodLabel(template: DatasetTemplate) {
  const method = template.mapping_config.analysis_settings?.method
  return method === 'descriptive' || !method ? 'Описательная статистика' : method
}

function buildChartsCount(template: DatasetTemplate) {
  return template.mapping_config.analysis_settings?.charts?.length ?? 1
}

function buildFieldLabels(template: DatasetTemplate) {
  const labels = template.mapping_config.normalization?.field_labels ?? {}
  return Object.values(labels).filter((label) => label.trim())
}

export function TemplatesPage() {
  const queryClient = useQueryClient()
  const [messageApi, messageContext] = message.useMessage()
  const [searchValue, setSearchValue] = useState('')
  const [selectedStudyId, setSelectedStudyId] = useState<string | undefined>(undefined)
  const [activeTemplate, setActiveTemplate] = useState<DatasetTemplate | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [editingDescription, setEditingDescription] = useState('')

  const studiesQuery = useQuery({
    queryKey: ['studies', 'templates-filter'],
    queryFn: () => getStudies({ page_size: 100, ordering: 'title' }),
  })

  const templatesQuery = useQuery({
    queryKey: ['templates', selectedStudyId ?? 'all', searchValue],
    queryFn: () => getTemplates({ study_id: selectedStudyId, search: searchValue || undefined }),
  })

  const archiveMutation = useMutation({
    mutationFn: (templateId: string) => archiveTemplate(templateId),
    onSuccess: async (_, templateId) => {
      await queryClient.invalidateQueries({ queryKey: ['templates'] })
      if (activeTemplate?.id === templateId) {
        setActiveTemplate(null)
      }
      messageApi.success('Шаблон удален из рабочей области')
    },
    onError: () => {
      messageApi.error('Не удалось удалить шаблон')
    },
  })

  const updateMutation = useMutation({
    mutationFn: (payload: { templateId: string; title: string; description: string }) =>
      updateTemplate(payload.templateId, {
        title: payload.title,
        description: payload.description,
      }),
    onSuccess: async (template) => {
      await queryClient.invalidateQueries({ queryKey: ['templates'] })
      setActiveTemplate(template)
      setEditingTitle(template.title)
      setEditingDescription(template.description)
      messageApi.success('Шаблон обновлен')
    },
    onError: () => {
      messageApi.error('Не удалось обновить шаблон')
    },
  })

  const studies = studiesQuery.data?.results ?? []
  const templates = templatesQuery.data?.results ?? []
  const templatesInUseCount = templates.filter((template) => template.datasets_count > 0).length
  const uniqueStudiesCount = new Set(templates.map((template) => template.study_id)).size

  const currentTemplate = activeTemplate
    ? templates.find((template) => template.id === activeTemplate.id) ?? activeTemplate
    : null

  const columns: ColumnsType<DatasetTemplate> = [
    {
      title: 'Шаблон',
      key: 'title',
      render: (_, template) => (
        <div>
          <div className="strong-cell">{template.title}</div>
          <div className="secondary-cell">{template.study_title}</div>
        </div>
      ),
    },
    {
      title: 'Структура',
      key: 'mode',
      width: 150,
      render: (_, template) => <Tag>{buildTemplateModeLabel(template)}</Tag>,
    },
    {
      title: 'Показатели',
      key: 'metrics',
      width: 120,
      render: (_, template) => buildMetricsCount(template),
    },
    {
      title: 'Метод',
      key: 'analysis_method',
      width: 190,
      render: (_, template) => <Tag color="green">{buildAnalysisMethodLabel(template)}</Tag>,
    },
    {
      title: 'Используется',
      dataIndex: 'datasets_count',
      key: 'datasets_count',
      width: 120,
    },
    {
      title: 'Обновлен',
      dataIndex: 'updated_at',
      key: 'updated_at',
      width: 180,
      render: (value: string) => formatDateTime(value),
    },
    {
      title: '',
      key: 'actions',
      width: 72,
      render: (_, template) => (
        <Popconfirm
          title="Вы уверены?"
          description="Это действие невозможно отменить. Уже созданные настройки останутся в истории эксперимента."
          okText="Удалить"
          cancelText="Отмена"
          okButtonProps={{ danger: true }}
          onConfirm={() => archiveMutation.mutate(template.id)}
        >
          <Button
            type="text"
            danger
            icon={<DeleteOutlined />}
            aria-label="Удалить шаблон"
            onClick={(event) => event.stopPropagation()}
          />
        </Popconfirm>
      ),
    },
  ]

  function handleOpenTemplate(template: DatasetTemplate) {
    setActiveTemplate(template)
    setEditingTitle(template.title)
    setEditingDescription(template.description)
  }

  function handleSaveTemplateDetails() {
    if (!currentTemplate) {
      return
    }
    const normalizedTitle = editingTitle.trim()
    if (!normalizedTitle) {
      messageApi.warning('Введите название шаблона')
      return
    }
    updateMutation.mutate({
      templateId: currentTemplate.id,
      title: normalizedTitle,
      description: editingDescription.trim(),
    })
  }

  return (
    <>
      {messageContext}
      <div className="page-stack">
        <div className="page-toolbar">
          <div className="page-toolbar__main">
            <Typography.Title level={1} className="page-title">
              Шаблоны
            </Typography.Title>
            <Typography.Text className="panel-subtitle">
              Здесь хранятся переиспользуемые настройки обработки таблиц. Шаблон можно применить к новой таблице или
              заменить им текущую настройку.
            </Typography.Text>
          </div>
        </div>

        <div className="templates-overview">
          <Card className="panel">
            <Statistic title="Шаблоны" value={templates.length} />
          </Card>
          <Card className="panel">
            <Statistic title="Используются в таблицах" value={templatesInUseCount} />
          </Card>
          <Card className="panel">
            <Statistic title="Исследования" value={uniqueStudiesCount} />
          </Card>
        </div>

        <Card className="panel panel-section">
          <div className="templates-filters">
            <Input
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              placeholder="Поиск по названию шаблона"
              allowClear
            />
            <Select
              value={selectedStudyId}
              placeholder="Все исследования"
              allowClear
              options={studies.map((study: Study) => ({
                label: study.title,
                value: study.id,
              }))}
              onChange={(value) => setSelectedStudyId(value)}
            />
          </div>

          {templatesQuery.isError ? (
            <Alert
              type="error"
              showIcon
              message="Не удалось загрузить шаблоны"
              description="Повторите попытку позже."
            />
          ) : templates.length ? (
            <Table
              rowKey="id"
              columns={columns}
              dataSource={templates}
              pagination={false}
              rowClassName="table-row-clickable"
              onRow={(template) => ({
                onClick: () => handleOpenTemplate(template),
              })}
            />
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="Шаблоны пока не созданы"
            />
          )}
        </Card>
      </div>

      <Drawer
        title={currentTemplate?.title || 'Шаблон'}
        open={Boolean(currentTemplate)}
        onClose={() => setActiveTemplate(null)}
        width={520}
        destroyOnClose={false}
        extra={
          <Space>
            <Button icon={<EditOutlined />} onClick={handleSaveTemplateDetails} loading={updateMutation.isPending}>
              Сохранить
            </Button>
          </Space>
        }
      >
        {currentTemplate ? (
          <div className="template-drawer">
            <div className="template-drawer__grid">
              <Card className="panel">
                <Statistic title="Показатели" value={buildMetricsCount(currentTemplate)} />
              </Card>
              <Card className="panel">
                <Statistic title="Маркеры структуры" value={buildContextCount(currentTemplate)} />
              </Card>
              <Card className="panel">
                <Statistic title="Правила пропуска" value={buildIgnoreRulesCount(currentTemplate)} />
              </Card>
              <Card className="panel">
                <Statistic title="Связанные таблицы" value={currentTemplate.datasets_count} />
              </Card>
            </div>

            <div className="template-drawer__form">
              <div className="contextual-config__field">
                <span className="contextual-config__label">Название шаблона</span>
                <Input value={editingTitle} onChange={(event) => setEditingTitle(event.target.value)} />
              </div>
              <div className="contextual-config__field">
                <span className="contextual-config__label">Описание</span>
                <Input.TextArea
                  value={editingDescription}
                  onChange={(event) => setEditingDescription(event.target.value)}
                  rows={4}
                  placeholder="Кратко опишите, для каких таблиц подходит этот шаблон."
                />
              </div>
            </div>

            <Card className="panel panel-section" title="Сводка">
              <div className="template-summary">
                <div className="template-summary__row">
                  <span className="template-summary__label">Исследование</span>
                  <span className="template-summary__value">{currentTemplate.study_title}</span>
                </div>
                <div className="template-summary__row">
                  <span className="template-summary__label">Лист-пример</span>
                  <span className="template-summary__value">{currentTemplate.source_sheet_name || '-'}</span>
                </div>
                <div className="template-summary__row">
                  <span className="template-summary__label">Структура</span>
                  <span className="template-summary__value">{buildTemplateModeLabel(currentTemplate)}</span>
                </div>
                <div className="template-summary__row">
                  <span className="template-summary__label">Метод</span>
                  <span className="template-summary__value">{buildAnalysisMethodLabel(currentTemplate)}</span>
                </div>
                <div className="template-summary__row">
                  <span className="template-summary__label">Графики</span>
                  <span className="template-summary__value">{buildChartsCount(currentTemplate)}</span>
                </div>
                <div className="template-summary__row">
                  <span className="template-summary__label">Обновлен</span>
                  <span className="template-summary__value">{formatDateTime(currentTemplate.updated_at)}</span>
                </div>
              </div>
            </Card>

            <Card className="panel panel-section" title="Поля шаблона">
              {buildFieldLabels(currentTemplate).length ? (
                <div className="template-tags">
                  {buildFieldLabels(currentTemplate).map((label) => (
                    <Tag key={label}>{label}</Tag>
                  ))}
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description="Названия полей пока не заданы"
                />
              )}
            </Card>

            <Alert
              type="info"
              showIcon
              icon={<FileSearchOutlined />}
              message="Как использовать шаблон"
              description="Выберите файл и лист в эксперименте, затем примените нужный шаблон перед подтверждением таблицы."
            />
          </div>
        ) : null}
      </Drawer>
    </>
  )
}

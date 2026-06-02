import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AxiosError } from 'axios'
import { DeleteOutlined, DownOutlined, PlusOutlined, QuestionCircleOutlined, UpOutlined } from '@ant-design/icons'
import { Alert, Button, Card, Empty, Input, InputNumber, Modal, Segmented, Select, Switch, Table, Tooltip, Typography, message } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  applyDatasetTemplate,
  buildDatasetNormalizationPreview,
  confirmDatasetNormalization,
  saveDatasetTemplate,
  getTemplates,
  type DatasetAnalysisSettings,
  type DatasetNormalizationProfile,
  getDataset,
  getDatasetMappingPreview,
  getDatasetNormalizationPreview,
  updateDatasetMapping,
  type Dataset,
  type DatasetMappingPreview,
  type DatasetNormalizationPreview,
} from '../../api/imports'
import { PageBreadcrumbs } from '../layout/PageBreadcrumbs'

type MappingRole = 'ignore' | 'group' | 'value'

type MappingColumnDraft = {
  column_index: number
  label: string
  role: MappingRole
}

type PreviewRow = DatasetMappingPreview['rows'][number]
type MappingMode = 'flat' | 'contextual'
type ContextMarkerDraft = {
  id: string
  label: string
  pattern: string
  includeInGrouping: boolean
}

type IgnoreMarkerDraft = {
  id: string
  pattern: string
  scope: 'row' | 'section' | 'tail'
}

type ContextualSettings = {
  sourceColumnIndex: number
  markers: ContextMarkerDraft[]
  ignoreMarkers: IgnoreMarkerDraft[]
  rowValueLabel: string
}

const defaultAnalysisSettings: DatasetAnalysisSettings = {
  method: 'descriptive',
  statistics: ['mean', 'sd', 'sem', 'confidence_interval', 'range', 'median'],
  charts: ['bar_time_grouped'],
  chart_defaults: {
    x_axis: 'time',
    series: 'group',
    error_bars: 'sem',
    value_labels: true,
  },
}

const statisticsOptions = [
  { label: 'Среднее', value: 'mean' },
  { label: 'SD', value: 'sd' },
  { label: 'SEM', value: 'sem' },
  { label: '95% ДИ', value: 'confidence_interval' },
  { label: 'Диапазон', value: 'range' },
  { label: 'Медиана', value: 'median' },
]

const chartOptions = [
  { label: 'Столбчатый', value: 'bar_time_grouped' },
  { label: 'Доли (%)', value: 'bar_percent_grouped' },
  { label: 'Box plot', value: 'boxplot_grouped' },
  { label: 'Тренд', value: 'line_time' },
]

function normalizeAnalysisSettings(settings?: DatasetAnalysisSettings): DatasetAnalysisSettings {
  return {
    ...defaultAnalysisSettings,
    ...(settings ?? {}),
    statistics: settings?.statistics?.length ? settings.statistics : defaultAnalysisSettings.statistics,
    charts: settings?.charts?.length ? settings.charts : defaultAnalysisSettings.charts,
    chart_defaults: {
      ...defaultAnalysisSettings.chart_defaults,
      ...(settings?.chart_defaults ?? {}),
    },
  }
}

const roleOptions = [
  { label: 'Не использовать', value: 'ignore' },
  { label: 'Контекст', value: 'group' },
  { label: 'Показатель', value: 'value' },
]

function buildColumnKey(index: number) {
  let value = index
  let result = ''

  do {
    result = String.fromCharCode(65 + (value % 26)) + result
    value = Math.floor(value / 26) - 1
  } while (value >= 0)

  return result
}

function getHeaderValue(preview: DatasetMappingPreview | undefined, headerRowIndex: number, columnIndex: number) {
  const headerRow = preview?.rows.find((row) => row.row_index === headerRowIndex)
  return headerRow?.values[columnIndex]?.trim() || buildColumnKey(columnIndex)
}

function formatSheetDisplayName(sheetName: string) {
  return sheetName
    .replace(/\s*-\s*[TТ]аблица\s*\d+\s*$/iu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function buildInitialColumns(dataset: Dataset, preview: DatasetMappingPreview) {
  const savedColumns = dataset.mapping_config.columns
  if (Array.isArray(savedColumns) && savedColumns.length > 0) {
    return savedColumns.map((column) => ({
      column_index: column.column_index as number,
      label: String(column.label ?? getHeaderValue(preview, dataset.mapping_config.header_row_index ?? 1, column.column_index as number)),
      role: (column.role as MappingRole) ?? 'ignore',
    }))
  }

  return Array.from({ length: preview.column_count }, (_, index) => ({
    column_index: index,
    label: getHeaderValue(preview, preview.suggested_header_row, index),
    role: 'ignore' as MappingRole,
  }))
}

function buildFieldName(label: string, index: number) {
  const normalized = label
    .toLowerCase()
    .replace(/%/g, ' percent ')
    .replace(/[^a-zA-Zа-яА-Я0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/_+/g, '_')
  return normalized || `column_${index + 1}`
}

function buildNormalizationProfile(
  mode: MappingMode,
  rows: Array<{ column_index: number; sample_label: string; role: MappingRole }>,
  contextualSettings: ContextualSettings,
): DatasetNormalizationProfile {
  const columnRoles = rows.map((row) => ({
    column_index: row.column_index,
    label: row.sample_label,
    role: (row.role === 'value' ? 'metric' : row.role === 'group' ? 'context_field' : 'ignore') as
      | 'ignore'
      | 'context_field'
      | 'metric',
    field_name: row.role === 'ignore' ? undefined : buildFieldName(row.sample_label, row.column_index),
  }))

  const fieldLabels = Object.fromEntries(
    columnRoles
      .filter((item) => item.role !== 'ignore' && item.field_name)
      .map((item) => [item.field_name as string, item.label]),
  )

  if (mode === 'flat') {
    return {
      mode,
      column_roles: columnRoles,
      row_rules: [],
      context_fields: columnRoles.filter((item) => item.role === 'context_field').map((item) => item.field_name ?? 'context'),
      field_labels: fieldLabels,
    }
  }

  const normalizedMarkers = contextualSettings.markers
    .map((marker, index) => {
      const label = marker.label.trim()
      const pattern = marker.pattern.trim()
      if (!label || !pattern) {
        return null
      }
      return {
        fieldName: buildFieldName(label, index),
        label,
        pattern,
        includeInGrouping: marker.includeInGrouping,
      }
    })
    .filter(
      (marker): marker is { fieldName: string; label: string; pattern: string; includeInGrouping: boolean } => marker !== null,
    )
  const normalizedIgnoreMarkers = contextualSettings.ignoreMarkers
    .map((marker) => {
      const pattern = marker.pattern.trim()
      if (!pattern) {
        return null
      }
      return {
        pattern,
        scope: marker.scope,
      }
    })
    .filter((marker): marker is { pattern: string; scope: 'row' | 'section' | 'tail' } => marker !== null)

  const rowValueLabel = contextualSettings.rowValueLabel.trim() || 'Значение'
  const rowValueFieldName = buildFieldName(rowValueLabel, normalizedMarkers.length)

  return {
    mode,
    column_roles: columnRoles.filter((item) => item.column_index !== contextualSettings.sourceColumnIndex),
    row_rules: [
      ...normalizedIgnoreMarkers.map((marker) => ({
        type: (
          marker.scope === 'tail' ? 'ignore_tail' : marker.scope === 'section' ? 'ignore_section' : 'ignore_row'
        ) as 'ignore_row' | 'ignore_section' | 'ignore_tail',
        source_column_index: contextualSettings.sourceColumnIndex,
        match_kind: 'contains' as const,
        pattern: marker.pattern,
      })),
      ...normalizedMarkers.map((marker) => ({
        type: 'context_row' as const,
        source_column_index: contextualSettings.sourceColumnIndex,
        field_name: marker.fieldName,
        match_kind: 'contains' as const,
        pattern: marker.pattern,
        include_in_grouping: marker.includeInGrouping,
      })),
      {
        type: 'data_row',
        source_column_index: contextualSettings.sourceColumnIndex,
        field_name: rowValueFieldName,
        match_kind: 'non_empty',
        pattern: '',
      },
    ],
    context_fields: [...normalizedMarkers.map((marker) => marker.fieldName), rowValueFieldName],
    field_labels: {
      ...fieldLabels,
      ...Object.fromEntries(normalizedMarkers.map((marker) => [marker.fieldName, marker.label])),
      [rowValueFieldName]: rowValueLabel,
    },
  }
}

function createContextMarker(): ContextMarkerDraft {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label: '',
    pattern: '',
    includeInGrouping: true,
  }
}

function createIgnoreMarker(): IgnoreMarkerDraft {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    pattern: '',
    scope: 'tail',
  }
}

function buildInitialContextualSettings(dataset: Dataset | undefined): ContextualSettings {
  const normalization = dataset?.mapping_config.normalization
  const rowRules = normalization?.row_rules ?? []
  const contextRules = rowRules.filter((rule) => rule.type === 'context_row')
  const ignoreRules = rowRules.filter(
    (rule) =>
      rule.type === 'ignore_row' ||
      rule.type === 'summary_row' ||
      rule.type === 'ignore_section' ||
      rule.type === 'ignore_tail',
  )
  const dataRule = rowRules.find((rule) => rule.type === 'data_row')
  const fieldLabels = normalization?.field_labels ?? {}

  return {
    sourceColumnIndex: contextRules[0]?.source_column_index ?? dataRule?.source_column_index ?? 0,
    markers: contextRules.map((rule, index) => ({
      id: `${rule.field_name ?? 'marker'}-${index}`,
      label: fieldLabels[rule.field_name ?? ''] ?? rule.field_name ?? '',
      pattern: rule.pattern ?? '',
      includeInGrouping: typeof rule.include_in_grouping === 'boolean' ? rule.include_in_grouping : index === 0,
    })),
    ignoreMarkers: ignoreRules.map((rule, index) => ({
      id: `ignore-${index}`,
      pattern: rule.pattern ?? '',
      scope: rule.type === 'ignore_tail' ? 'tail' : rule.type === 'ignore_section' ? 'section' : 'row',
    })),
    rowValueLabel: fieldLabels[dataRule?.field_name ?? ''] ?? (dataRule?.field_name === 'condition' ? 'условие' : dataRule?.field_name ?? 'условие'),
  }
}

function getPreviewFieldLabel(fieldName: string, fieldLabels?: Record<string, string>) {
  const explicitLabel = fieldLabels?.[fieldName]?.trim()
  if (explicitLabel) {
    return explicitLabel
  }
  if (fieldName === 'time_point' || fieldName === 'level_1') {
    return 'Группа 1'
  }
  if (fieldName === 'replicate' || fieldName === 'level_2') {
    return 'Группа 2'
  }
  if (fieldName === 'condition') {
    return 'Значение строки'
  }
  return fieldName
    .replace(/_/g, ' ')
    .replace(/^\S/, (char) => char.toUpperCase())
}

function buildNormalizationPreviewColumns(preview: DatasetNormalizationPreview | undefined) {
  const firstRecord = preview?.records[0]
  if (!firstRecord) {
    return []
  }

  const contextKeys = Object.keys(firstRecord.context)
  const metricKeys = Object.keys(firstRecord.metrics)

  return [
    {
      title: 'Строка',
      dataIndex: 'source_row_index',
      key: 'source_row_index',
      width: 88,
      fixed: 'left' as const,
    },
    ...contextKeys.map((key) => ({
      title: getPreviewFieldLabel(key, preview?.normalization.field_labels),
      dataIndex: ['context', key],
      key: `context-${key}`,
      width: 180,
      render: (value: string | number | undefined) => value ?? '-',
    })),
    ...metricKeys.map((key) => ({
      title: getPreviewFieldLabel(key, preview?.normalization.field_labels),
      dataIndex: ['metrics', key],
      key: `metric-${key}`,
      width: 180,
      render: (value: string | number | undefined) => value ?? '-',
    })),
  ]
}

export function DatasetMappingPage() {
  const { datasetId } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [messageApi, messageContext] = message.useMessage()
  const [headerRowIndexOverride, setHeaderRowIndexOverride] = useState<number | null>(null)
  const [columnRoleOverrides, setColumnRoleOverrides] = useState<Record<number, MappingRole>>({})
  const [mappingModeOverride, setMappingModeOverride] = useState<MappingMode | null>(null)
  const [contextualSettingsOverride, setContextualSettingsOverride] = useState<ContextualSettings | null>(null)
  const [isMappingSectionCollapsed, setIsMappingSectionCollapsed] = useState(false)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)
  const [templateTitleDraft, setTemplateTitleDraft] = useState('')
  const [selectedTemplateIdOverride, setSelectedTemplateIdOverride] = useState<string | null>(null)
  const [analysisSettingsOverride, setAnalysisSettingsOverride] = useState<DatasetAnalysisSettings | null>(null)

  const datasetQuery = useQuery({
    queryKey: ['dataset', datasetId],
    queryFn: () => getDataset(datasetId as string),
    enabled: Boolean(datasetId),
  })

  const previewQuery = useQuery({
    queryKey: ['dataset-mapping-preview', datasetId],
    queryFn: () => getDatasetMappingPreview(datasetId as string),
    enabled: Boolean(datasetId),
  })

  const normalizedPreviewQuery = useQuery({
    queryKey: ['dataset-normalization-preview', datasetId],
    queryFn: () => getDatasetNormalizationPreview(datasetId as string),
    enabled: Boolean(datasetId),
  })

  const templatesQuery = useQuery({
    queryKey: ['templates', datasetQuery.data?.study_id],
    queryFn: () => getTemplates({ study_id: datasetQuery.data?.study_id }),
    enabled: Boolean(datasetQuery.data?.study_id),
  })

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      header_row_index: number
      columns: MappingColumnDraft[]
      normalization: DatasetNormalizationProfile
      analysis_settings: DatasetAnalysisSettings
    }) => {
      const updatedDataset = await updateDatasetMapping(datasetId as string, payload)
      if (updatedDataset.template_id) {
        await saveDatasetTemplate(datasetId as string, { template_id: updatedDataset.template_id })
      }
      return updatedDataset
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['dataset', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-mapping-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-normalization-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['templates'] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', dataset?.experiment_id] })
      messageApi.success(
        dataset?.template_id
          ? isTableConfirmed
            ? 'Шаблон обновлен. Подтвердите таблицу заново.'
            : 'Шаблон обновлен'
          : isTableConfirmed
            ? 'Шаблон обновлен. Подтвердите таблицу заново.'
            : 'Шаблон сохранен',
      )
    },
    onError: (error) => {
      messageApi.error(extractApiErrorMessage(error, 'Не удалось сохранить сопоставление'))
    },
  })

  const previewBuildMutation = useMutation({
    mutationFn: (payload: {
      header_row_index: number
      columns: MappingColumnDraft[]
      normalization: DatasetNormalizationProfile
      analysis_settings: DatasetAnalysisSettings
    }) => buildDatasetNormalizationPreview(datasetId as string, payload),
    onError: () => {
      messageApi.error('Не удалось обновить нормализованный предпросмотр')
    },
  })

  const confirmMutation = useMutation({
    mutationFn: async () => {
      await updateDatasetMapping(datasetId as string, buildMappingPayload())
      return confirmDatasetNormalization(datasetId as string)
    },
    onSuccess: async (updatedDataset) => {
      await queryClient.invalidateQueries({ queryKey: ['dataset', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-mapping-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-normalization-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['experiment', updatedDataset.experiment_id] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', updatedDataset.experiment_id] })
      messageApi.success('Таблица подтверждена')
    },
    onError: (error) => {
      messageApi.error(extractApiErrorMessage(error, 'Не удалось подтвердить таблицу'))
    },
  })

  const saveTemplateMutation = useMutation({
    mutationFn: async (payload: { title?: string; template_id?: string }) => {
      await updateDatasetMapping(datasetId as string, buildMappingPayload())
      return saveDatasetTemplate(datasetId as string, payload)
    },
    onSuccess: async (template) => {
      await queryClient.invalidateQueries({ queryKey: ['dataset', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['templates'] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', dataset?.experiment_id] })
      setIsTemplateModalOpen(false)
      setTemplateTitleDraft('')
      messageApi.success(dataset?.template_id ? 'Шаблон обновлен' : `Шаблон сохранен: ${template.title}`)
    },
    onError: (error) => {
      messageApi.error(extractApiErrorMessage(error, 'Не удалось сохранить шаблон'))
    },
  })

  const applyTemplateMutation = useMutation({
    mutationFn: (templateId: string) => applyDatasetTemplate(datasetId as string, { template_id: templateId }),
    onSuccess: async (updatedDataset) => {
      setSelectedTemplateIdOverride(updatedDataset.template_id)
      setHeaderRowIndexOverride(null)
      setColumnRoleOverrides({})
      setMappingModeOverride(null)
      setContextualSettingsOverride(null)
      setAnalysisSettingsOverride(null)
      await queryClient.invalidateQueries({ queryKey: ['dataset', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-mapping-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['dataset-normalization-preview', datasetId] })
      await queryClient.invalidateQueries({ queryKey: ['experiment-datasets', updatedDataset.experiment_id] })
      messageApi.success(
        updatedDataset.status === 'draft'
          ? 'Шаблон применен. Проверьте таблицу и подтвердите ее заново.'
          : 'Шаблон применен',
      )
    },
    onError: (error) => {
      messageApi.error(extractApiErrorMessage(error, 'Не удалось применить шаблон'))
    },
  })

  const dataset = datasetQuery.data
  const preview = previewQuery.data
  const headerRowIndex = headerRowIndexOverride ?? dataset?.mapping_config.header_row_index ?? preview?.suggested_header_row ?? 1
  const initialMappingMode = dataset?.mapping_config.normalization?.mode ?? 'flat'
  const initialContextualSettings = buildInitialContextualSettings(dataset)
  const analysisSettings =
    analysisSettingsOverride ?? normalizeAnalysisSettings(dataset?.mapping_config.analysis_settings)
  const mappingMode = mappingModeOverride ?? initialMappingMode
  const contextualSettings = contextualSettingsOverride ?? initialContextualSettings
  const baseColumnDrafts = !dataset || !preview ? [] : buildInitialColumns(dataset, preview)

  const mappingRows = baseColumnDrafts.map((draft) => ({
    key: draft.column_index,
    column_index: draft.column_index,
    sample_label: getHeaderValue(preview, headerRowIndex, draft.column_index),
    role: columnRoleOverrides[draft.column_index] ?? draft.role,
  }))
  const normalizationProfile = buildNormalizationProfile(mappingMode, mappingRows, contextualSettings)
  const normalizedPreview = previewBuildMutation.data ?? normalizedPreviewQuery.data
  const normalizedPreviewColumns = buildNormalizationPreviewColumns(normalizedPreview)
  const hasMetricColumns = mappingRows.some((row) => row.role === 'value')
  const isTableConfirmed = dataset?.status === 'validated'
  const selectableColumns = mappingRows.map((row) => ({
    label: buildColumnKey(row.column_index),
    value: row.column_index,
  }))
  const availableTemplates = templatesQuery.data?.results ?? []
  const selectedTemplateId =
    selectedTemplateIdOverride === null ? (dataset?.template_id ?? null) : (selectedTemplateIdOverride || null)
  const canApplySelectedTemplate = Boolean(
    selectedTemplateId &&
      dataset &&
      selectedTemplateId !== dataset.template_id &&
      !applyTemplateMutation.isPending,
  )
  const currentTemplateTitle = !dataset?.template_id
    ? 'Еще не создан'
    : dataset.template_title || availableTemplates.find((template) => template.id === dataset.template_id)?.title || 'Без названия'
  const sheetDisplayName = dataset ? formatSheetDisplayName(dataset.sheet_name) || dataset.sheet_name : ''
  const datasetDisplayTitle =
    dataset && sheetDisplayName ? dataset.title.replace(dataset.sheet_name, sheetDisplayName) : dataset?.title

  if (!datasetId) {
    return null
  }

  if (datasetQuery.isError || previewQuery.isError) {
    return (
      <>
        {messageContext}
        <Alert
          type="error"
          showIcon
          message="Не удалось открыть настройку таблицы"
          description="Проверьте доступ к датасету или вернитесь в эксперимент."
          action={<Button onClick={() => navigate('/studies')}>К исследованиям</Button>}
        />
      </>
    )
  }

  function handleRoleChange(columnIndex: number, role: MappingRole) {
    setColumnRoleOverrides((current) => ({
      ...current,
      [columnIndex]: role,
    }))
  }

  function handleHeaderRowChange(nextValue: number | null) {
    if (!nextValue) {
      return
    }

    setHeaderRowIndexOverride(nextValue)
  }

  function updateContextualSettings(patch: Partial<ContextualSettings>) {
    setContextualSettingsOverride((current) => ({
      ...(current ?? contextualSettings),
      ...patch,
    }))
  }

  function addContextMarker() {
    updateContextualSettings({
      markers: [...contextualSettings.markers, createContextMarker()],
    })
  }

  function addIgnoreMarker() {
    updateContextualSettings({
      ignoreMarkers: [...contextualSettings.ignoreMarkers, createIgnoreMarker()],
    })
  }

  function updateContextMarker(markerId: string, patch: Partial<ContextMarkerDraft>) {
    updateContextualSettings({
      markers: contextualSettings.markers.map((marker) => (marker.id === markerId ? { ...marker, ...patch } : marker)),
    })
  }

  function updateIgnoreMarker(markerId: string, patch: Partial<IgnoreMarkerDraft>) {
    updateContextualSettings({
      ignoreMarkers: contextualSettings.ignoreMarkers.map((marker) =>
        marker.id === markerId ? { ...marker, ...patch } : marker,
      ),
    })
  }

  function removeContextMarker(markerId: string) {
    updateContextualSettings({
      markers: contextualSettings.markers.filter((marker) => marker.id !== markerId),
    })
  }

  function removeIgnoreMarker(markerId: string) {
    updateContextualSettings({
      ignoreMarkers: contextualSettings.ignoreMarkers.filter((marker) => marker.id !== markerId),
    })
  }

  function extractApiErrorMessage(error: unknown, fallback: string) {
    if (error instanceof AxiosError) {
      const data = error.response?.data
      if (typeof data === 'string') {
        return data
      }
      if (data && typeof data === 'object') {
        const firstValue = Object.values(data)[0]
        if (Array.isArray(firstValue) && firstValue[0]) {
          return String(firstValue[0])
        }
        if (typeof firstValue === 'string') {
          return firstValue
        }
      }
    }
    return fallback
  }

  function handleSave() {
    saveMutation.mutate(buildMappingPayload())
  }

  function handleRefreshNormalizedPreview() {
    previewBuildMutation.mutate(buildMappingPayload())
  }

  function handleConfirmTable() {
    confirmMutation.mutate()
  }

  function handleSaveTemplate() {
    if (dataset?.template_id) {
      saveTemplateMutation.mutate({ template_id: dataset.template_id })
      return
    }
    setTemplateTitleDraft(dataset?.template_title || dataset?.title || '')
    setIsTemplateModalOpen(true)
  }

  function handleCreateTemplateFromModal() {
    const normalizedTitle = templateTitleDraft.trim()
    if (!normalizedTitle) {
      messageApi.warning('Введите название шаблона')
      return
    }
    saveTemplateMutation.mutate({ title: normalizedTitle })
  }

  function handleApplyTemplate() {
    if (!selectedTemplateId) {
      messageApi.warning('Выберите шаблон')
      return
    }
    applyTemplateMutation.mutate(selectedTemplateId)
  }

  function buildMappingPayload(): {
    header_row_index: number
    columns: MappingColumnDraft[]
    normalization: DatasetNormalizationProfile
    analysis_settings: DatasetAnalysisSettings
  } {
    return {
      header_row_index: headerRowIndex,
      columns: mappingRows.map((draft) => ({
        column_index: draft.column_index,
        label: getHeaderValue(preview, headerRowIndex, draft.column_index),
        role: draft.role as MappingRole,
      })),
      normalization: normalizationProfile,
      analysis_settings: analysisSettings,
    }
  }

  return (
    <>
      {messageContext}
      <div className="page-stack">
        <div className="page-toolbar">
          <div className="page-toolbar__main">
            <PageBreadcrumbs
              backFallbackPath={`/studies/${dataset?.study_id ?? ''}/experiments/${dataset?.experiment_id ?? ''}`}
              items={[
                { label: 'Исследования', path: '/studies' },
                dataset ? { label: dataset.study_title, path: `/studies/${dataset.study_id}` } : { label: 'Исследование' },
                dataset
                  ? {
                      label: dataset.experiment_title,
                      path: `/studies/${dataset.study_id}/experiments/${dataset.experiment_id}`,
                    }
                  : { label: 'Эксперимент' },
                { label: datasetDisplayTitle ?? 'Сопоставление' },
              ]}
            />
            <Typography.Title level={1} className="page-title">
              Настройка таблицы
            </Typography.Title>
          </div>
          <div className="page-toolbar__actions page-toolbar__actions--compact">
            <Button onClick={handleSaveTemplate} loading={saveTemplateMutation.isPending}>
              {dataset?.template_id ? 'Обновить шаблон' : 'Создать шаблон'}
            </Button>
            <Button type="primary" onClick={handleSave} loading={saveMutation.isPending}>
              {dataset?.template_id ? 'Сохранить шаблон' : 'Сохранить'}
            </Button>
          </div>
        </div>

        <Card className="panel" loading={datasetQuery.isLoading || previewQuery.isLoading}>
          {dataset ? (
            <div className="entity-summary">
              <div className="entity-summary__item entity-summary__item--grow">
                <span className="entity-summary__label">Файл</span>
                <span className="entity-summary__value entity-summary__value--truncate" title={dataset.source_file_name || '-'}>
                  {dataset.source_file_name || '-'}
                </span>
              </div>
              <div className="entity-summary__item">
                <span className="entity-summary__label">Лист</span>
                <span className="entity-summary__value">{sheetDisplayName || '-'}</span>
              </div>
              <div className="entity-summary__item entity-summary__item--grow">
                <span className="entity-summary__label">Шаблон</span>
                <span className="entity-summary__value entity-summary__value--truncate" title={currentTemplateTitle}>
                  {currentTemplateTitle}
                </span>
              </div>
              <div className="entity-summary__item entity-summary__item--compact">
                <span className="entity-summary__label">Строка заголовка</span>
                <span className="entity-summary__value">{headerRowIndex}</span>
              </div>
            </div>
          ) : null}
        </Card>

        <Card className="panel panel-section" title="Шаблон">
          <div className="template-apply-panel">
            <div className="template-apply-panel__field">
              <span className="contextual-config__label">Выбрать шаблон</span>
              <Select
                value={selectedTemplateId}
                placeholder="Выберите шаблон"
                options={availableTemplates.map((template) => ({
                  label: template.title,
                  value: template.id,
                }))}
                onChange={(value) => setSelectedTemplateIdOverride(value ?? '')}
                onClear={() => setSelectedTemplateIdOverride('')}
                loading={templatesQuery.isLoading}
                allowClear
              />
            </div>
            <div className="template-apply-panel__actions">
              <Button
                onClick={handleApplyTemplate}
                loading={applyTemplateMutation.isPending}
                disabled={!canApplySelectedTemplate}
                className="template-apply-panel__button"
              >
                Применить шаблон
              </Button>
            </div>
          </div>
        </Card>

        <Card className="panel panel-section" title="Метод обработки">
          <div className="analysis-settings">
            <div className="analysis-settings__field">
              <span className="contextual-config__label">Статистический метод</span>
              <Select
                value={analysisSettings.method}
                options={[
                  { label: 'Описательная статистика', value: 'descriptive' },
                  { label: 'Сравнение двух групп (t-test)', value: 'ttest' },
                  { label: 'Однофакторный ANOVA', value: 'anova' },
                ]}
                onChange={(method) =>
                  setAnalysisSettingsOverride({
                    ...analysisSettings,
                    method,
                  })
                }
              />
            </div>
            <div className="analysis-settings__field">
              <span className="contextual-config__label">Расчеты</span>
              <Select
                mode="multiple"
                value={analysisSettings.statistics}
                options={statisticsOptions}
                maxTagCount="responsive"
                onChange={(statistics) =>
                  setAnalysisSettingsOverride({
                    ...analysisSettings,
                    statistics,
                  })
                }
              />
            </div>
            <div className="analysis-settings__field analysis-settings__field--wide">
              <span className="contextual-config__label">Графики</span>
              <Select
                mode="multiple"
                value={analysisSettings.charts}
                options={chartOptions}
                maxTagCount="responsive"
                onChange={(charts) =>
                  setAnalysisSettingsOverride({
                    ...analysisSettings,
                    charts,
                  })
                }
              />
            </div>
          </div>
        </Card>

        <Card
          className="panel panel-section"
          title="Структура шаблона"
          extra={
            <div className="mapping-card-actions">
              {preview ? (
                <div className="mapping-toolbar">
                  <span className="mapping-toolbar__label">Строка заголовка</span>
                  <InputNumber
                    min={1}
                    max={preview.rows.length}
                    value={headerRowIndex}
                    onChange={handleHeaderRowChange}
                  />
                </div>
              ) : null}
              <Button
                type="text"
                icon={isMappingSectionCollapsed ? <DownOutlined /> : <UpOutlined />}
                onClick={() => setIsMappingSectionCollapsed((current) => !current)}
                aria-label={isMappingSectionCollapsed ? 'Развернуть сопоставление колонок' : 'Свернуть сопоставление колонок'}
              />
              
            </div>
          }
        >
          {isMappingSectionCollapsed ? (
            <div className="mapping-collapsed-summary">
              <Typography.Text>
                {hasMetricColumns
                  ? 'Сопоставление скрыто. Нормализованный предпросмотр остается доступен ниже.'
                  : 'Сопоставление скрыто. Чтобы построить нормализованный предпросмотр, назначьте хотя бы один показатель.'}
              </Typography.Text>
            </div>
          ) : (
            <>
              <div className="mapping-config">
            <div className="mapping-config__row">
              <div className="mapping-config__mode">
                <div className="mapping-config__label-row">
                  <span className="mapping-config__label">Структура</span>
                  <Tooltip
                    placement="topLeft"
                    title={
                      <div className="mapping-tooltip">
                        <strong>Плоская</strong>: одна строка таблицы является отдельным наблюдением.
                        <br />
                        <strong>Контекстная</strong>: часть информации задается строками внутри листа, например временной точкой, серией,
                        повтором или дозой.
                      </div>
                    }
                  >
                    <button type="button" className="mapping-help-button" aria-label="Пояснение по структуре таблицы">
                      <QuestionCircleOutlined />
                    </button>
                  </Tooltip>
                </div>
                <Segmented
                  value={mappingMode}
                  options={[
                    { label: 'Плоская', value: 'flat' },
                    { label: 'Контекстная', value: 'contextual' },
                  ]}
                  onChange={(value) => setMappingModeOverride(value as MappingMode)}
                />
              </div>
              <Button onClick={handleRefreshNormalizedPreview} loading={previewBuildMutation.isPending}>
                Обновить предпросмотр
              </Button>
            </div>

            {mappingMode === 'contextual' ? (
              <>
                <div className="contextual-config">
                  <div className="contextual-config__field">
                    <span className="contextual-config__label">Колонка структуры</span>
                    <Select
                      value={contextualSettings.sourceColumnIndex}
                      options={selectableColumns}
                      onChange={(value) => updateContextualSettings({ sourceColumnIndex: value })}
                    />
                  </div>
                  <div className="contextual-config__field">
                    <div className="mapping-config__label-row">
                      <span className="contextual-config__label">Как назвать остальные значения</span>
                      <Tooltip title="Так будет называться обычное значение из колонки структуры, которое не является маркером. Например: группа, концентрация, условие.">
                        <button type="button" className="mapping-help-button" aria-label="Пояснение к остальным значениям">
                          <QuestionCircleOutlined />
                        </button>
                      </Tooltip>
                    </div>
                    <Input
                      value={contextualSettings.rowValueLabel}
                      onChange={(event) => updateContextualSettings({ rowValueLabel: event.target.value || 'значение' })}
                      placeholder="Например: условие, доза, концентрация, образец"
                    />
                  </div>
                </div>
                <div className="context-markers">
                  <div className="context-markers__header">
                    <div className="mapping-config__label-row">
                      <span className="mapping-config__label">Маркеры структуры</span>
                      <Tooltip title="Маркеры распознают строки, которые задают контекст для следующих строк данных. Например, строка 22ч. задает время экспозиции и сама не попадает в расчеты.">
                        <button type="button" className="mapping-help-button" aria-label="Пояснение к маркерам структуры">
                          <QuestionCircleOutlined />
                        </button>
                      </Tooltip>
                    </div>
                    <Button icon={<PlusOutlined />} onClick={addContextMarker}>
                      Добавить маркер
                    </Button>
                  </div>

                  {contextualSettings.markers.length ? (
                    <div className="context-markers__list">
                      {contextualSettings.markers.map((marker) => (
                        <div key={marker.id} className="context-marker-card">
                          <div className="contextual-config__field">
                            <span className="contextual-config__label">Название поля</span>
                            <Input
                              value={marker.label}
                              onChange={(event) => updateContextMarker(marker.id, { label: event.target.value })}
                              placeholder="Например: серия, этап, повтор, группа"
                            />
                          </div>
                          <div className="contextual-config__field">
                            <span className="contextual-config__label">Текст-маркер</span>
                            <Input
                              value={marker.pattern}
                              onChange={(event) => updateContextMarker(marker.id, { pattern: event.target.value })}
                              placeholder="Например: 22ч., Контроль, серия A"
                            />
                          </div>
                          <div className="context-marker-card__toggle">
                            <span className="contextual-config__label">Учитывать</span>
                            <Switch
                              size="small"
                              checked={marker.includeInGrouping}
                              onChange={(checked) => updateContextMarker(marker.id, { includeInGrouping: checked })}
                            />
                          </div>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => removeContextMarker(marker.id)}
                            aria-label="Удалить маркер"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="context-markers">
                  <div className="context-markers__header">
                    <div className="mapping-config__label-row">
                      <span className="mapping-config__label">Игнорируемые строки</span>
                      <Tooltip title="Правила пропускают технические строки, сводки и блоки итогов. Для Ti-файла удобно пропустить строку Таблица 1 и хвостовой блок, который начинается с Общее.">
                        <button type="button" className="mapping-help-button" aria-label="Пояснение к игнорируемым строкам">
                          <QuestionCircleOutlined />
                        </button>
                      </Tooltip>
                    </div>
                    <Button icon={<PlusOutlined />} onClick={addIgnoreMarker}>
                      Добавить правило
                    </Button>
                  </div>

                  {contextualSettings.ignoreMarkers.length ? (
                    <div className="context-markers__list">
                      {contextualSettings.ignoreMarkers.map((marker) => (
                        <div key={marker.id} className="context-marker-card context-marker-card--compact">
                          <div className="contextual-config__field">
                            <span className="contextual-config__label">Правило</span>
                            <Select
                              value={marker.scope}
                              options={[
                                { label: 'Только строку', value: 'row' },
                                { label: 'Блок до пустой строки', value: 'section' },
                                { label: 'До конца листа', value: 'tail' },
                              ]}
                              onChange={(value) => updateIgnoreMarker(marker.id, { scope: value })}
                            />
                          </div>
                          <div className="contextual-config__field">
                            <span className="contextual-config__label">Текст-маркер</span>
                            <Input
                              value={marker.pattern}
                              onChange={(event) => updateIgnoreMarker(marker.id, { pattern: event.target.value })}
                              placeholder="Например: Общее, Итог, Сводка"
                            />
                          </div>
                          <Button
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => removeIgnoreMarker(marker.id)}
                            aria-label="Удалить правило игнорирования"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              null
            )}

              </div>

              {preview ? (
                <Table<PreviewRow>
                  className="mapping-preview-table"
                  rowKey="row_index"
                  columns={[
                    {
                      title: '№',
                      dataIndex: 'row_index',
                      key: 'row_index',
                      width: 72,
                      fixed: 'left' as const,
                    },
                    ...mappingRows.map((row): ColumnsType<PreviewRow>[number] => ({
                      title: (
                        <div className="mapping-header-cell">
                          <span className="mapping-header-cell__title" title={row.sample_label}>
                            {row.sample_label}
                          </span>
                          <Select
                            className="mapping-header-cell__role"
                            size="small"
                            value={row.role}
                            options={roleOptions}
                            onChange={(value) => handleRoleChange(row.column_index, value as MappingRole)}
                          />
                        </div>
                      ),
                      dataIndex: ['values', row.column_index],
                      key: `column-${row.column_index}`,
                      width: 220,
                      render: (value: string) => value || '-',
                    })),
                  ] as ColumnsType<PreviewRow>}
                  dataSource={preview.rows}
                  pagination={false}
                  scroll={{ x: true }}
                  rowClassName={(record: { row_index: number }) =>
                    record.row_index === headerRowIndex ? 'mapping-preview-row mapping-preview-row--header' : 'mapping-preview-row'
                  }
                />
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Предпросмотр листа пока недоступен" />
              )}
            </>
          )}
        </Card>

        <Card
          className="panel panel-section"
          title="Предпросмотр таблицы для расчетов"
          loading={normalizedPreviewQuery.isLoading}
          extra={
            <Button
              type="primary"
              disabled={
                isTableConfirmed ||
                !hasMetricColumns ||
                !normalizedPreview ||
                normalizedPreview.record_count === 0 ||
                normalizedPreview.issues.length > 0
              }
              onClick={handleConfirmTable}
              loading={confirmMutation.isPending}
            >
              {isTableConfirmed ? 'Таблица подтверждена' : 'Подтвердить таблицу'}
            </Button>
          }
        >
          {isTableConfirmed ? (
            <Alert
              className="form-alert"
              type="success"
              showIcon
              message="Таблица подтверждена"
            />
          ) : null}

          {!hasMetricColumns ? (
            <Alert
              className="form-alert"
              type="warning"
              showIcon
              message="Не выбраны показатели"
              description="Чтобы сформировать нормализованный предпросмотр, назначьте хотя бы одну колонку как показатель."
            />
          ) : null}

          {normalizedPreview?.issues.length ? (
            <Alert
              className="form-alert"
              type="info"
              showIcon
              message="Есть замечания к нормализации"
              description={
                <ul className="mapping-issues">
                  {normalizedPreview.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
              }
            />
          ) : null}

          {normalizedPreview && normalizedPreview.record_count > 0 ? (
            <Table
              rowKey="source_row_index"
              columns={normalizedPreviewColumns}
              dataSource={normalizedPreview.records}
              pagination={false}
              scroll={{ x: true }}
            />
          ) : (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Нормализованные записи пока не сформированы" />
          )}
        </Card>
      </div>
      <Modal
        title="Новый шаблон"
        open={isTemplateModalOpen}
        onOk={handleCreateTemplateFromModal}
        okText="Сохранить"
        cancelText="Отмена"
        confirmLoading={saveTemplateMutation.isPending}
        onCancel={() => {
          if (saveTemplateMutation.isPending) {
            return
          }
          setIsTemplateModalOpen(false)
        }}
      >
        <div className="template-modal">
          <Typography.Text className="panel-subtitle">
            Сохраните текущую настройку как переиспользуемый шаблон для похожих листов.
          </Typography.Text>
          <Input
            value={templateTitleDraft}
            onChange={(event) => setTemplateTitleDraft(event.target.value)}
            placeholder="Например: Титан - контекстный шаблон"
            autoFocus
          />
        </div>
      </Modal>
    </>
  )
}

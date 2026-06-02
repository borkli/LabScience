import { apiClient } from './client'
import type { PaginatedResponse } from './studies'

export type SourceFilePreviewSheet = {
  name: string
  max_row: number
  max_column: number
}

export type SourceFilePreviewMetadata = {
  sheet_count: number
  sheets: SourceFilePreviewSheet[]
}

export type SourceFileParseStatus = 'uploaded' | 'parsed' | 'failed'

export type SourceFile = {
  id: string
  experiment_id: string
  original_name: string
  file_type: 'xlsx' | 'csv'
  size_bytes: number
  checksum: string
  parse_status: SourceFileParseStatus
  preview_metadata: SourceFilePreviewMetadata
  created_at: string
}

export type Dataset = {
  id: string
  experiment_id: string
  experiment_title: string
  study_id: string
  study_title: string
  source_file_id: string | null
  source_file_name: string | null
  template_id: string | null
  template_title: string | null
  title: string
  status: 'draft' | 'validated' | 'failed'
  sheet_name: string
  mapping_config: {
    source: {
      sheet_name: string
    }
    header_row_index?: number
    columns: Array<{
      column_index: number
      label: string
      role: 'ignore' | 'group' | 'value'
    }>
    normalization?: DatasetNormalizationProfile
    analysis_settings?: DatasetAnalysisSettings
  }
  created_at: string
  updated_at: string
  normalized_payload?: {
    normalization: DatasetNormalizationProfile
    record_count: number
    records: DatasetNormalizedPreviewRecord[]
    confirmed_at?: string
  }
}

export type DatasetAnalysisSettings = {
  method: 'descriptive' | 'ttest' | 'anova'
  statistics: string[]
  charts: string[]
  chart_defaults: {
    x_axis: 'time'
    series: 'group'
    error_bars: 'sem'
    value_labels: boolean
  }
}

export type DatasetTemplate = {
  id: string
  study_id: string
  study_title: string
  title: string
  description: string
  source_sheet_name: string
  mapping_config: Dataset['mapping_config']
  datasets_count: number
  created_at: string
  updated_at: string
}

export type DatasetNormalizationColumn = {
  column_index: number
  label: string
  role: 'ignore' | 'context_field' | 'metric'
  field_name?: string
}

export type DatasetNormalizationRule = {
  type: 'context_row' | 'data_row' | 'ignore_row' | 'summary_row' | 'ignore_section' | 'ignore_tail'
  source_column_index?: number
  field_name?: string
  match_kind?: 'regex' | 'contains' | 'equals' | 'empty' | 'non_empty'
  pattern?: string
  include_in_grouping?: boolean
}

export type DatasetNormalizationProfile = {
  mode: 'flat' | 'contextual'
  column_roles?: DatasetNormalizationColumn[]
  row_rules?: DatasetNormalizationRule[]
  context_fields?: string[]
  field_labels?: Record<string, string>
}

export type DatasetMappingPreview = {
  dataset: Dataset
  rows: Array<{
    row_index: number
    values: string[]
  }>
  column_count: number
  suggested_header_row: number
}

export type DatasetNormalizedPreviewRecord = {
  source_row_index: number
  context: Record<string, string | number>
  metrics: Record<string, string | number>
}

export type DatasetNormalizationPreview = {
  dataset: Dataset
  normalization: DatasetNormalizationProfile
  record_count: number
  records: DatasetNormalizedPreviewRecord[]
  issues: string[]
}

export async function getExperimentSourceFiles(experimentId: string) {
  const response = await apiClient.get<PaginatedResponse<SourceFile>>(`/experiments/${experimentId}/source-files/`)
  return response.data
}

export async function uploadExperimentSourceFile(experimentId: string, file: File) {
  const formData = new FormData()
  formData.append('file', file)
  const response = await apiClient.post<SourceFile>(`/experiments/${experimentId}/source-files/`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
  return response.data
}

export async function archiveSourceFile(sourceFileId: string) {
  const response = await apiClient.delete<SourceFile>(`/source-files/${sourceFileId}/archive/`)
  return response.data
}

export async function createExperimentDataset(
  experimentId: string,
  payload: { source_file_id: string; sheet_name: string; title?: string; template_id?: string },
) {
  const response = await apiClient.post<Dataset>(`/experiments/${experimentId}/datasets/`, payload)
  return response.data
}

export async function getExperimentDatasets(experimentId: string) {
  const response = await apiClient.get<PaginatedResponse<Dataset>>(`/experiments/${experimentId}/datasets/`)
  return response.data
}

export async function getDataset(datasetId: string) {
  const response = await apiClient.get<Dataset>(`/datasets/${datasetId}/`)
  return response.data
}

export async function getDatasetMappingPreview(datasetId: string) {
  const response = await apiClient.get<DatasetMappingPreview>(`/datasets/${datasetId}/mapping-preview/`)
  return response.data
}

export async function updateDatasetMapping(
  datasetId: string,
  payload: {
    header_row_index: number
    columns: Array<{ column_index: number; label: string; role: 'ignore' | 'group' | 'value' }>
    normalization?: DatasetNormalizationProfile
    analysis_settings?: DatasetAnalysisSettings
  },
) {
  const response = await apiClient.patch<Dataset>(`/datasets/${datasetId}/mapping/`, payload)
  return response.data
}

export async function getDatasetNormalizationPreview(datasetId: string) {
  const response = await apiClient.get<DatasetNormalizationPreview>(`/datasets/${datasetId}/normalization-preview/`)
  return response.data
}

export async function buildDatasetNormalizationPreview(
  datasetId: string,
  payload: {
    header_row_index: number
    columns: Array<{ column_index: number; label: string; role: 'ignore' | 'group' | 'value' }>
    normalization?: DatasetNormalizationProfile
    analysis_settings?: DatasetAnalysisSettings
  },
) {
  const response = await apiClient.post<DatasetNormalizationPreview>(`/datasets/${datasetId}/normalization-preview/`, payload)
  return response.data
}

export async function confirmDatasetNormalization(datasetId: string) {
  const response = await apiClient.post<Dataset>(`/datasets/${datasetId}/confirm/`)
  return response.data
}

export async function getTemplates(params?: { study_id?: string; search?: string }) {
  const response = await apiClient.get<PaginatedResponse<DatasetTemplate>>('/templates/', { params })
  return response.data
}

export async function createTemplate(payload: { study_id: string; title: string; description?: string }) {
  const response = await apiClient.post<DatasetTemplate>('/templates/', payload)
  return response.data
}

export async function updateTemplate(templateId: string, payload: { title?: string; description?: string }) {
  const response = await apiClient.patch<DatasetTemplate>(`/templates/${templateId}/`, payload)
  return response.data
}

export async function archiveTemplate(templateId: string) {
  const response = await apiClient.delete<DatasetTemplate>(`/templates/${templateId}/archive/`)
  return response.data
}

export async function saveDatasetTemplate(
  datasetId: string,
  payload: { title?: string; description?: string; template_id?: string },
) {
  const response = await apiClient.post<DatasetTemplate>(`/datasets/${datasetId}/save-template/`, payload)
  return response.data
}

export async function applyDatasetTemplate(datasetId: string, payload: { template_id: string }) {
  const response = await apiClient.post<Dataset>(`/datasets/${datasetId}/apply-template/`, payload)
  return response.data
}

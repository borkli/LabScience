import { apiClient } from './client'
import type { Dataset } from './imports'
import type { PaginatedResponse } from './studies'

export type AnalysisMethod = 'descriptive'
export type AnalysisRunStatus = 'pending' | 'completed' | 'failed'

export type AnalysisDatasetBrief = Pick<
  Dataset,
  'id' | 'title' | 'experiment_id' | 'experiment_title' | 'study_id' | 'study_title' | 'source_file_name' | 'sheet_name' | 'status'
>

export type ComputedResult = {
  id: string
  metric_name: string
  group_name: string
  result_type: string
  value: {
    context?: Record<string, string | number>
    context_labels?: Record<string, string>
    group_order?: string[]
    n: number
    mean: number | null
    sd: number | null
    sem: number | null
    min: number | null
    max: number | null
    median: number | null
    confidence_interval?: {
      level: number
      low: number
      high: number
    } | null
  }
  created_at: string
}

export type AnalysisRun = {
  id: string
  dataset: AnalysisDatasetBrief
  status: AnalysisRunStatus
  method: AnalysisMethod
  parameters: Record<string, unknown>
  error_message: string
  computed_results_count: number
  created_at: string
  completed_at: string | null
}

export type AnalysisRunDetail = AnalysisRun & {
  computed_results: ComputedResult[]
}

export async function getExperimentAnalysisRuns(experimentId: string) {
  const response = await apiClient.get<PaginatedResponse<AnalysisRun>>(`/experiments/${experimentId}/analysis-runs/`)
  return response.data
}

export async function createDatasetAnalysisRun(datasetId: string, payload: { method: AnalysisMethod }) {
  const response = await apiClient.post<AnalysisRunDetail>(`/datasets/${datasetId}/analysis-runs/`, payload)
  return response.data
}

export async function getAnalysisRun(runId: string) {
  const response = await apiClient.get<AnalysisRunDetail>(`/analysis-runs/${runId}/`)
  return response.data
}

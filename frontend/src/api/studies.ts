import { apiClient } from './client'

export type PaginatedResponse<T> = {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export type OrganizationBrief = {
  id: string
  name: string
}

export type Department = {
  id: string
  name: string
  description: string
  organization: OrganizationBrief
}

export type UserBrief = {
  id: string
  email: string
  full_name: string
}

export type StudyStatus = 'draft' | 'active' | 'archived'
export type ExperimentStatus = 'draft' | 'active' | 'archived'

export type Study = {
  id: string
  title: string
  description: string
  status: StudyStatus
  department: Department
  created_by: UserBrief
  experiments_count: number
  datasets_count: number
  created_at: string
  updated_at: string
}

export type Experiment = {
  id: string
  study_id: string
  study_title: string
  title: string
  description: string
  started_at: string | null
  finished_at: string | null
  status: ExperimentStatus
  datasets_count: number
  analysis_runs_count: number
  created_at: string
  updated_at: string
}

export type StudyListParams = {
  page?: number
  page_size?: number
  search?: string
  status?: StudyStatus
  ordering?: string
}

export type ExperimentListParams = {
  page?: number
  page_size?: number
  search?: string
  status?: ExperimentStatus
  ordering?: string
}

export type CreateStudyPayload = {
  title: string
  description?: string
  department_id?: string
}

export type CreateExperimentPayload = {
  title: string
  description?: string
  started_at?: string | null
  finished_at?: string | null
}

export async function getDepartments() {
  const response = await apiClient.get<PaginatedResponse<Department>>('/departments/', {
    params: { page_size: 100 },
  })
  return response.data.results
}

export async function getStudies(params: StudyListParams) {
  const response = await apiClient.get<PaginatedResponse<Study>>('/studies/', { params })
  return response.data
}

export async function getStudy(studyId: string) {
  const response = await apiClient.get<Study>(`/studies/${studyId}/`)
  return response.data
}

export async function createStudy(payload: CreateStudyPayload) {
  const response = await apiClient.post<Study>('/studies/', payload)
  return response.data
}

export async function activateStudy(studyId: string) {
  const response = await apiClient.post<Study>(`/studies/${studyId}/activate/`)
  return response.data
}

export async function archiveStudy(studyId: string) {
  const response = await apiClient.post<Study>(`/studies/${studyId}/archive/`)
  return response.data
}

export async function getStudyExperiments(studyId: string, params: ExperimentListParams = {}) {
  const response = await apiClient.get<PaginatedResponse<Experiment>>(`/studies/${studyId}/experiments/`, {
    params,
  })
  return response.data
}

export async function createExperiment(studyId: string, payload: CreateExperimentPayload) {
  const response = await apiClient.post<Experiment>(`/studies/${studyId}/experiments/`, payload)
  return response.data
}

export async function getExperiment(experimentId: string) {
  const response = await apiClient.get<Experiment>(`/experiments/${experimentId}/`)
  return response.data
}

export async function activateExperiment(experimentId: string) {
  const response = await apiClient.post<Experiment>(`/experiments/${experimentId}/activate/`)
  return response.data
}

export async function archiveExperiment(experimentId: string) {
  const response = await apiClient.post<Experiment>(`/experiments/${experimentId}/archive/`)
  return response.data
}

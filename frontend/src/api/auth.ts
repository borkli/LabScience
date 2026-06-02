import { apiClient, authClient, setAccessToken } from './client'

export type AuthUser = {
  id: string
  login: string
  email: string
  first_name: string
  last_name: string
  middle_name: string
  position: string
  role: 'researcher' | 'manager' | 'admin'
  department_id: string | null
  department_name: string | null
}

export type LoginPayload = {
  login: string
  password: string
  remember_me?: boolean
}

export async function login(payload: LoginPayload) {
  const response = await authClient.post<{ access: string; user: AuthUser }>('/auth/login/', payload)
  setAccessToken(response.data.access)
  return response.data
}

export async function refreshSession() {
  const response = await authClient.post<{ access: string }>('/auth/refresh/')
  setAccessToken(response.data.access)
  return response.data
}

export async function getCurrentUser() {
  const response = await apiClient.get<AuthUser>('/auth/me/')
  return response.data
}

export async function logout() {
  await authClient.post('/auth/logout/')
  setAccessToken(null)
}

export async function requestPasswordReset(email: string) {
  await authClient.post('/auth/password-reset/request/', { email })
}

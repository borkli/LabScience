import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

let accessToken: string | null = null

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api',
  withCredentials: true,
})

export const authClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api',
  withCredentials: true,
})

export function setAccessToken(token: string | null) {
  accessToken = token
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true
      const response = await authClient.post('/auth/refresh/')
      setAccessToken(response.data.access)
      originalRequest.headers.Authorization = `Bearer ${response.data.access}`
      return apiClient(originalRequest)
    }

    return Promise.reject(error)
  },
)

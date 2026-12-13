import axios from 'axios'
import { getToken } from '../auth/tokenStorage'
import { env } from '../config/env'
import { handleUnauthorized } from './unauthorized'

export const http = axios.create({
  baseURL: env.apiBaseUrl,
})

http.interceptors.request.use((config) => {
  const token = getToken()

  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`)
  }

  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    handleUnauthorized(error)

    return Promise.reject(error)
  },
)

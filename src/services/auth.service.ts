import * as SecureStore from 'expo-secure-store'
import { api } from './api'

export interface LoginCredentials {
  email: string
  password: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  role: string
  farmId?: string
}

export interface AuthResult {
  user: AuthUser
  accessToken: string
  refreshToken: string
}

export async function login(credentials: LoginCredentials): Promise<AuthResult> {
  const { data } = await api.post<{ user: AuthUser; tokens: { accessToken: string; refreshToken: string } }>(
    '/auth/login',
    credentials,
  )
  await SecureStore.setItemAsync('access_token', data.tokens.accessToken)
  await SecureStore.setItemAsync('refresh_token', data.tokens.refreshToken)
  await SecureStore.setItemAsync('auth_user', JSON.stringify(data.user))
  return { user: data.user, accessToken: data.tokens.accessToken, refreshToken: data.tokens.refreshToken }
}

export async function logout(): Promise<void> {
  await SecureStore.deleteItemAsync('access_token')
  await SecureStore.deleteItemAsync('refresh_token')
  await SecureStore.deleteItemAsync('auth_user')
}

export async function getStoredUser(): Promise<AuthUser | null> {
  const raw = await SecureStore.getItemAsync('auth_user')
  return raw ? (JSON.parse(raw) as AuthUser) : null
}

export async function getStoredToken(): Promise<string | null> {
  return SecureStore.getItemAsync('access_token')
}

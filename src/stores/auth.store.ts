import { create } from 'zustand'
import { login as apiLogin, logout as apiLogout, getStoredUser, AuthUser } from '../services/auth.service'

interface AuthState {
  user: AuthUser | null
  isLoading: boolean
  error: string | null
  isAuthenticated: boolean

  init: () => Promise<void>
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  clearError: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  error: null,
  isAuthenticated: false,

  init: async () => {
    try {
      const user = await getStoredUser()
      set({ user, isAuthenticated: !!user, isLoading: false })
    } catch {
      set({ isLoading: false })
    }
  },

  login: async (email, password) => {
    set({ isLoading: true, error: null })
    try {
      const result = await apiLogin({ email, password })
      set({ user: result.user, isAuthenticated: true, isLoading: false })
    } catch (e: any) {
      const message = e.response?.data?.message ?? 'Erro ao fazer login. Verifique suas credenciais.'
      set({ error: message, isLoading: false })
      throw e
    }
  },

  logout: async () => {
    await apiLogout()
    set({ user: null, isAuthenticated: false })
  },

  clearError: () => set({ error: null }),
}))

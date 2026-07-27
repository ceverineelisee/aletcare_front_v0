"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { SecureStoragePlugin } from "capacitor-secure-storage-plugin"
import {
  ApiError,
  applyAsPsychologist as apiApplyAsPsychologist,
  changePassword as apiChangePassword,
  completeRegistration as apiCompleteRegistration,
  deleteAccount as apiDeleteAccount,
  forgotPassword as apiForgotPassword,
  getProfile,
  loginWithEmail,
  loginWithGoogle,
  loginWithPhone,
  logoutRequest,
  resendVerificationCode,
  resetPassword as apiResetPassword,
  sendVerificationCode,
  updateProfile as apiUpdateProfile,
  type AuthResult,
  type PsychologistApplyPayload,
  type UpdateProfilePayload,
  type User,
} from "./api"

const ACCESS_TOKEN_KEY = "aletcare_access_token"
const REFRESH_TOKEN_KEY = "aletcare_refresh_token"

// Stockage chiffré natif (Keychain iOS / Keystore Android) au lieu de
// localStorage, accessible depuis n'importe quel JS de la WebView.
async function getStoredValue(key: string): Promise<string | null> {
  try {
    const { value } = await SecureStoragePlugin.get({ key })
    return value ?? null
  } catch {
    return null
  }
}

async function setStoredValue(key: string, value: string): Promise<void> {
  await SecureStoragePlugin.set({ key, value })
}

async function removeStoredValue(key: string): Promise<void> {
  await SecureStoragePlugin.remove({ key }).catch(() => {})
}

interface AuthContextValue {
  user: User | null
  accessToken: string | null
  isAuthenticated: boolean
  isLoading: boolean
  sendCode: (target: { phone_number?: string; email?: string }) => Promise<void>
  resendCode: (target: { phone_number?: string; email?: string }) => Promise<void>
  completeRegistration: (payload: {
    phone_number?: string
    email?: string
    code: string
    password: string
    name?: string
  }) => Promise<void>
  loginEmail: (email: string, password: string) => Promise<void>
  loginPhone: (phoneNumber: string, password: string) => Promise<void>
  loginGoogle: (idToken: string) => Promise<void>
  applyAsPsychologist: (payload: PsychologistApplyPayload) => Promise<void>
  forgotPassword: (target: { phone_number?: string; email?: string }) => Promise<void>
  resetPassword: (payload: { phone_number?: string; email?: string; code: string; new_password: string }) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  updateProfile: (payload: UpdateProfilePayload) => Promise<void>
  deleteAccount: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

async function applyAuthResult(
  result: AuthResult,
  setUser: (user: User) => void,
  setAccessToken: (token: string) => void,
) {
  await setStoredValue(ACCESS_TOKEN_KEY, result.access)
  await setStoredValue(REFRESH_TOKEN_KEY, result.refresh)
  setUser(result.user)
  setAccessToken(result.access)
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [accessToken, setAccessToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    async function bootstrap() {
      const storedAccessToken = await getStoredValue(ACCESS_TOKEN_KEY)
      if (!storedAccessToken) {
        if (!cancelled) setIsLoading(false)
        return
      }

      try {
        const profile = await getProfile(storedAccessToken)
        if (cancelled) return
        setUser(profile)
        setAccessToken(storedAccessToken)
      } catch {
        await removeStoredValue(ACCESS_TOKEN_KEY)
        await removeStoredValue(REFRESH_TOKEN_KEY)
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }

    bootstrap()
    return () => {
      cancelled = true
    }
  }, [])

  const value: AuthContextValue = {
    user,
    accessToken,
    isAuthenticated: !!user,
    isLoading,
    sendCode: async (target) => {
      await sendVerificationCode(target)
    },
    resendCode: async (target) => {
      await resendVerificationCode(target)
    },
    completeRegistration: async (payload) => {
      const result = await apiCompleteRegistration(payload)
      await applyAuthResult(result, setUser, setAccessToken)
    },
    loginEmail: async (email, password) => {
      const result = await loginWithEmail(email, password)
      await applyAuthResult(result, setUser, setAccessToken)
    },
    loginPhone: async (phoneNumber, password) => {
      const result = await loginWithPhone(phoneNumber, password)
      await applyAuthResult(result, setUser, setAccessToken)
    },
    loginGoogle: async (idToken) => {
      const result = await loginWithGoogle(idToken)
      await applyAuthResult(result, setUser, setAccessToken)
    },
    applyAsPsychologist: async (payload) => {
      const result = await apiApplyAsPsychologist(payload)
      await applyAuthResult(result, setUser, setAccessToken)
    },
    forgotPassword: async (target) => {
      await apiForgotPassword(target)
    },
    resetPassword: async (payload) => {
      await apiResetPassword(payload)
    },
    changePassword: async (currentPassword, newPassword) => {
      const token = await getStoredValue(ACCESS_TOKEN_KEY)
      if (!token) throw new ApiError("Non authentifié", 401)
      await apiChangePassword(token, currentPassword, newPassword)
    },
    updateProfile: async (payload) => {
      const token = await getStoredValue(ACCESS_TOKEN_KEY)
      if (!token) throw new ApiError("Non authentifié", 401)
      const updated = await apiUpdateProfile(token, payload)
      setUser(updated)
    },
    deleteAccount: async () => {
      const token = await getStoredValue(ACCESS_TOKEN_KEY)
      const refreshToken = await getStoredValue(REFRESH_TOKEN_KEY)
      if (!token || !refreshToken) throw new ApiError("Non authentifié", 401)
      await apiDeleteAccount(token, refreshToken)
      await removeStoredValue(ACCESS_TOKEN_KEY)
      await removeStoredValue(REFRESH_TOKEN_KEY)
      setUser(null)
      setAccessToken(null)
    },
    logout: async () => {
      const refreshToken = await getStoredValue(REFRESH_TOKEN_KEY)
      await removeStoredValue(ACCESS_TOKEN_KEY)
      await removeStoredValue(REFRESH_TOKEN_KEY)
      setUser(null)
      setAccessToken(null)
      if (refreshToken) {
        await logoutRequest(refreshToken).catch(() => {})
      }
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth doit être utilisé à l'intérieur d'un AuthProvider")
  }
  return context
}

export { ApiError }

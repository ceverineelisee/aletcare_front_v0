import { act, renderHook, waitFor } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AuthProvider, useAuth } from "./auth-context"

vi.mock("capacitor-secure-storage-plugin", () => ({
  SecureStoragePlugin: {
    get: vi.fn(),
    set: vi.fn(),
    remove: vi.fn(),
  },
}))

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api")
  return {
    ...actual,
    loginWithEmail: vi.fn(),
    getProfile: vi.fn(),
    logoutRequest: vi.fn(),
    changePassword: vi.fn(),
    updateProfile: vi.fn(),
    deleteAccount: vi.fn(),
  }
})

import { SecureStoragePlugin } from "capacitor-secure-storage-plugin"
import {
  changePassword as apiChangePassword,
  deleteAccount as apiDeleteAccount,
  getProfile,
  loginWithEmail,
  logoutRequest,
  updateProfile as apiUpdateProfile,
} from "./api"

function mockStorage(map: Record<string, string | undefined>) {
  vi.mocked(SecureStoragePlugin.get).mockImplementation(async ({ key }: { key: string }) => {
    const value = map[key]
    if (value === undefined) throw new Error("not found")
    return { value }
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mockStorage({})
  vi.mocked(SecureStoragePlugin.set).mockResolvedValue({ value: "" } as never)
  vi.mocked(SecureStoragePlugin.remove).mockResolvedValue(undefined as never)
})

describe("AuthProvider bootstrap", () => {
  it("stays logged out when no token is stored", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    expect(result.current.isLoading).toBe(true)
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isAuthenticated).toBe(false)
    expect(getProfile).not.toHaveBeenCalled()
  })

  it("restores the session when a valid token is stored", async () => {
    mockStorage({ aletcare_access_token: "stored-token" })
    vi.mocked(getProfile).mockResolvedValue({ id: "1", name: "Jean" } as never)

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.isAuthenticated).toBe(true)
    expect(result.current.accessToken).toBe("stored-token")
    expect(result.current.user).toMatchObject({ id: "1" })
  })

  it("clears the stored tokens when the stored token is rejected by the API", async () => {
    mockStorage({ aletcare_access_token: "expired-token", aletcare_refresh_token: "expired-refresh" })
    vi.mocked(getProfile).mockRejectedValue(new Error("401"))

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    expect(result.current.isAuthenticated).toBe(false)
    expect(SecureStoragePlugin.remove).toHaveBeenCalledWith({ key: "aletcare_access_token" })
    expect(SecureStoragePlugin.remove).toHaveBeenCalledWith({ key: "aletcare_refresh_token" })
  })
})

describe("useAuth outside provider", () => {
  it("throws a clear error", () => {
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/)
  })
})

describe("loginEmail", () => {
  it("persists both tokens and sets the user", async () => {
    vi.mocked(loginWithEmail).mockResolvedValue({
      message: "ok",
      user: { id: "1", name: "Jean" },
      access: "access-1",
      refresh: "refresh-1",
    } as never)

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.loginEmail("jean@example.com", "secret")
    })

    expect(SecureStoragePlugin.set).toHaveBeenCalledWith({ key: "aletcare_access_token", value: "access-1" })
    expect(SecureStoragePlugin.set).toHaveBeenCalledWith({ key: "aletcare_refresh_token", value: "refresh-1" })
    expect(result.current.accessToken).toBe("access-1")
    expect(result.current.isAuthenticated).toBe(true)
  })
})

describe("actions that require an existing session", () => {
  it("changePassword throws without calling the API when there is no stored token", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await expect(result.current.changePassword("old", "new")).rejects.toMatchObject({ status: 401 })
    expect(apiChangePassword).not.toHaveBeenCalled()
  })

  it("updateProfile forwards the stored token and updates the user", async () => {
    mockStorage({ aletcare_access_token: "token-1" })
    vi.mocked(apiUpdateProfile).mockResolvedValue({ id: "1", name: "Nouveau nom" } as never)

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.updateProfile({ name: "Nouveau nom" })
    })

    expect(apiUpdateProfile).toHaveBeenCalledWith("token-1", { name: "Nouveau nom" })
    expect(result.current.user).toMatchObject({ name: "Nouveau nom" })
  })

  it("deleteAccount throws without calling the API when tokens are missing", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await expect(result.current.deleteAccount()).rejects.toMatchObject({ status: 401 })
    expect(apiDeleteAccount).not.toHaveBeenCalled()
  })
})

describe("logout", () => {
  it("clears local state even if the logout request fails", async () => {
    mockStorage({ aletcare_access_token: "token-1", aletcare_refresh_token: "refresh-1" })
    vi.mocked(getProfile).mockResolvedValue({ id: "1", name: "Jean" } as never)
    vi.mocked(logoutRequest).mockRejectedValue(new Error("network down"))

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isAuthenticated).toBe(true)

    await act(async () => {
      await result.current.logout()
    })

    expect(result.current.isAuthenticated).toBe(false)
    expect(result.current.accessToken).toBeNull()
    expect(logoutRequest).toHaveBeenCalledWith("refresh-1")
  })

  it("skips the network call entirely when there is no refresh token stored", async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    await waitFor(() => expect(result.current.isLoading).toBe(false))

    await act(async () => {
      await result.current.logout()
    })

    expect(logoutRequest).not.toHaveBeenCalled()
  })
})

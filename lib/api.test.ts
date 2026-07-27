import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ApiError,
  applyAsPsychologist,
  bookAppointment,
  cancelAppointment,
  changePassword,
  completeRegistration,
  createAvailability,
  createResource,
  deleteAccount,
  deleteAvailability,
  forgotPassword,
  getProfile,
  listAvailability,
  listExpertReviews,
  listMyAppointments,
  loginWithEmail,
  loginWithGoogle,
  loginWithPhone,
  logoutRequest,
  mediaUrl,
  resendVerificationCode,
  resetPassword,
  sendAIMessage,
  sendVerificationCode,
  submitReview,
  updateProfile,
} from "./api"

function mockFetchOnce(body: unknown, init: { status?: number; contentType?: string | null } = {}) {
  const { status = 200, contentType = "application/json" } = init
  const headers = new Headers(contentType ? { "content-type": contentType } : {})
  const response = {
    ok: status >= 200 && status < 300,
    status,
    headers,
    json: vi.fn().mockResolvedValue(body),
  }
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal("fetch", fetchMock)
  return fetchMock
}

function callArgs(fetchMock: ReturnType<typeof vi.fn>, callIndex = 0) {
  const [url, options] = fetchMock.mock.calls[callIndex]
  return { url: url as string, options: options as RequestInit }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe("request() error handling", () => {
  it("returns parsed JSON on success", async () => {
    mockFetchOnce({ id: "1" })
    const result = await getProfile("token")
    expect(result).toEqual({ id: "1" })
  })

  it("returns null when the response has no JSON content-type", async () => {
    mockFetchOnce(null, { contentType: null })
    const result = await logoutRequest("refresh-token")
    expect(result).toBeNull()
  })

  it("throws ApiError using 'error', then 'detail', then 'message'", async () => {
    mockFetchOnce({ error: "Email ou mot de passe incorrect" }, { status: 401 })
    await expect(loginWithEmail("a@b.com", "wrong")).rejects.toMatchObject({
      message: "Email ou mot de passe incorrect",
      status: 401,
    })

    mockFetchOnce({ detail: "Non autorisé" }, { status: 403 })
    await expect(getProfile("token")).rejects.toMatchObject({ message: "Non autorisé" })

    mockFetchOnce({ message: "Erreur serveur" }, { status: 500 })
    await expect(getProfile("token")).rejects.toMatchObject({ message: "Erreur serveur" })
  })

  it("exposes field errors and a generic message when the body has no known key", async () => {
    mockFetchOnce({ email: ["Cette adresse est invalide"] }, { status: 400 })
    try {
      await getProfile("token")
      expect.unreachable("should have thrown")
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError)
      const apiErr = err as ApiError
      expect(apiErr.message).toBe("Une erreur est survenue")
      expect(apiErr.fields).toEqual({ email: ["Cette adresse est invalide"] })
    }
  })
})

describe("auth flows", () => {
  it("sendVerificationCode / resendVerificationCode post the target as-is", async () => {
    const fetchMock = mockFetchOnce({ message: "ok", user_id: "1" })
    await sendVerificationCode({ email: "a@b.com" })
    let { url, options } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/send-code/")).toBe(true)
    expect(JSON.parse(options.body as string)).toEqual({ email: "a@b.com" })

    const fetchMock2 = mockFetchOnce({ message: "ok" })
    await resendVerificationCode({ phone_number: "+24101020304" })
    ;({ url, options } = callArgs(fetchMock2))
    expect(url.endsWith("/api/aletcare/resend-code/")).toBe(true)
    expect(JSON.parse(options.body as string)).toEqual({ phone_number: "+24101020304" })
  })

  it("completeRegistration posts the full payload", async () => {
    const fetchMock = mockFetchOnce({ message: "ok", user: {}, access: "a", refresh: "r" })
    await completeRegistration({ email: "a@b.com", code: "123456", password: "Secret1!", name: "Jean" })
    const { url, options } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/complete-registration/")).toBe(true)
    expect(JSON.parse(options.body as string)).toEqual({
      email: "a@b.com",
      code: "123456",
      password: "Secret1!",
      name: "Jean",
    })
  })

  it("loginWithEmail / loginWithPhone / loginWithGoogle hit their own endpoints", async () => {
    const fetchMock = mockFetchOnce({})
    await loginWithEmail("a@b.com", "secret")
    expect(callArgs(fetchMock).url.endsWith("/api/aletcare/login/email/")).toBe(true)

    const fetchMock2 = mockFetchOnce({})
    await loginWithPhone("+24101020304", "secret")
    expect(callArgs(fetchMock2).url.endsWith("/api/aletcare/login/phone/")).toBe(true)

    const fetchMock3 = mockFetchOnce({})
    await loginWithGoogle("id-token-xyz")
    const { url, options } = callArgs(fetchMock3)
    expect(url.endsWith("/api/aletcare/login/google/")).toBe(true)
    expect(JSON.parse(options.body as string)).toEqual({ id_token: "id-token-xyz" })
  })

  it("getProfile sends the Bearer token", async () => {
    const fetchMock = mockFetchOnce({})
    await getProfile("my-access-token")
    const { options } = callArgs(fetchMock)
    expect((options.headers as Record<string, string>).Authorization).toBe("Bearer my-access-token")
  })

  it("updateProfile PATCHes with the Bearer token and payload", async () => {
    const fetchMock = mockFetchOnce({})
    await updateProfile("token-1", { name: "Nouveau nom", years_of_experience: 5 })
    const { url, options } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/profile/")).toBe(true)
    expect(options.method).toBe("PATCH")
    expect((options.headers as Record<string, string>).Authorization).toBe("Bearer token-1")
    expect(JSON.parse(options.body as string)).toEqual({ name: "Nouveau nom", years_of_experience: 5 })
  })

  it("deleteAccount DELETEs with the refresh token in the body", async () => {
    const fetchMock = mockFetchOnce({})
    await deleteAccount("access-1", "refresh-1")
    const { options } = callArgs(fetchMock)
    expect(options.method).toBe("DELETE")
    expect(JSON.parse(options.body as string)).toEqual({ refresh: "refresh-1" })
  })

  it("forgotPassword / resetPassword / changePassword send the expected bodies", async () => {
    const fetchMock = mockFetchOnce({})
    await forgotPassword({ email: "a@b.com" })
    expect(JSON.parse(callArgs(fetchMock).options.body as string)).toEqual({ email: "a@b.com" })

    const fetchMock2 = mockFetchOnce({})
    await resetPassword({ email: "a@b.com", code: "123456", new_password: "NewPass1!" })
    expect(JSON.parse(callArgs(fetchMock2).options.body as string)).toEqual({
      email: "a@b.com",
      code: "123456",
      new_password: "NewPass1!",
    })

    const fetchMock3 = mockFetchOnce({})
    await changePassword("token", "OldPass1!", "NewPass1!")
    const { options } = callArgs(fetchMock3)
    expect(JSON.parse(options.body as string)).toEqual({
      current_password: "OldPass1!",
      new_password: "NewPass1!",
    })
  })
})

describe("applyAsPsychologist — file stability fix", () => {
  it("reads each file into a fresh Blob instead of forwarding the raw File", async () => {
    const diploma = new File(["diploma content"], "diploma.pdf", { type: "application/pdf" })
    const idDoc = new File(["id content"], "id.pdf", { type: "application/pdf" })
    const arrayBufferSpy = vi.spyOn(diploma, "arrayBuffer")

    const fetchMock = mockFetchOnce({ message: "ok", user: {}, access: "a", refresh: "r" }, { status: 201 })
    await applyAsPsychologist({
      email: "candidat@example.com",
      password: "Secret1!",
      name: "Dr Candidat",
      diploma_document: diploma,
      id_document: idDoc,
    })

    expect(arrayBufferSpy).toHaveBeenCalled()

    const { url, options } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/psychologist/apply/")).toBe(true)
    expect(options.method).toBe("POST")

    const formData = options.body as FormData
    expect(formData.get("email")).toBe("candidat@example.com")
    expect(formData.get("name")).toBe("Dr Candidat")

    const sentDiploma = formData.get("diploma_document") as File
    expect(sentDiploma.name).toBe("diploma.pdf")
    // Ce doit être un NOUVEAU Blob, pas l'objet File original (c'est le correctif
    // pour net::ERR_UPLOAD_FILE_CHANGED sur Android).
    expect(sentDiploma).not.toBe(diploma)
  })

  it("propagates a clean ApiError when the backend rejects the application", async () => {
    mockFetchOnce({ error: "Cette adresse email est déjà utilisée." }, { status: 400 })
    const diploma = new File(["x"], "diploma.pdf", { type: "application/pdf" })
    const idDoc = new File(["x"], "id.pdf", { type: "application/pdf" })

    await expect(
      applyAsPsychologist({
        email: "existe@example.com",
        password: "Secret1!",
        name: "Dr X",
        diploma_document: diploma,
        id_document: idDoc,
      }),
    ).rejects.toMatchObject({ message: "Cette adresse email est déjà utilisée.", status: 400 })
  })
})

describe("createResource — FormData construction", () => {
  it("only appends optional fields when provided", async () => {
    const fetchMock = mockFetchOnce({}, { status: 201 })
    await createResource("token", {
      title: "Gérer son stress",
      resource_type: "article",
      category: "stress",
      content: "Contenu",
    })
    const { options } = callArgs(fetchMock)
    const formData = options.body as FormData
    expect(formData.get("title")).toBe("Gérer son stress")
    expect(formData.get("content")).toBe("Contenu")
    expect(formData.get("video_url")).toBeNull()
    expect(formData.get("video_file")).toBeNull()
  })
})

describe("appointments, experts, reviews, AI — Bearer + shape", () => {
  it("listAvailability includes psychologist_id as a query param", async () => {
    const fetchMock = mockFetchOnce([])
    await listAvailability("token", "psy-123")
    const { url } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/availability/?psychologist_id=psy-123")).toBe(true)
  })

  it("createAvailability posts the payload with the Bearer token", async () => {
    const fetchMock = mockFetchOnce({})
    await createAvailability("token", {
      date: "2026-08-01",
      start_time: "09:00",
      end_time: "10:00",
      consultation_type: "video",
    })
    const { options } = callArgs(fetchMock)
    expect((options.headers as Record<string, string>).Authorization).toBe("Bearer token")
    expect(JSON.parse(options.body as string)).toMatchObject({ consultation_type: "video" })
  })

  it("deleteAvailability / listMyAppointments / book / cancel hit their own paths", async () => {
    const fetchMock = mockFetchOnce(null, { contentType: null })
    await deleteAvailability("token", "slot-1")
    expect(callArgs(fetchMock).url.endsWith("/api/aletcare/availability/slot-1/")).toBe(true)
    expect(callArgs(fetchMock).options.method).toBe("DELETE")

    const fetchMock2 = mockFetchOnce([])
    await listMyAppointments("token")
    expect(callArgs(fetchMock2).url.endsWith("/api/aletcare/appointments/")).toBe(true)

    const fetchMock3 = mockFetchOnce({})
    await bookAppointment("token", "slot-2")
    expect(callArgs(fetchMock3).url.endsWith("/api/aletcare/appointments/slot-2/book/")).toBe(true)

    const fetchMock4 = mockFetchOnce({})
    await cancelAppointment("token", "slot-3")
    expect(callArgs(fetchMock4).url.endsWith("/api/aletcare/appointments/slot-3/cancel/")).toBe(true)
  })

  it("listExpertReviews / submitReview hit the expert's reviews path", async () => {
    const fetchMock = mockFetchOnce([])
    await listExpertReviews("token", "expert-1")
    expect(callArgs(fetchMock).url.endsWith("/api/aletcare/experts/expert-1/reviews/")).toBe(true)

    const fetchMock2 = mockFetchOnce({})
    await submitReview("token", "expert-1", 5, "Très bien")
    const { options } = callArgs(fetchMock2)
    expect(JSON.parse(options.body as string)).toEqual({ rating: 5, comment: "Très bien" })
  })

  it("sendAIMessage posts content with the Bearer token", async () => {
    const fetchMock = mockFetchOnce({ user_message: {}, assistant_message: {}, crisis_detected: false })
    await sendAIMessage("token", "conv-1", "Je suis stressé")
    const { url, options } = callArgs(fetchMock)
    expect(url.endsWith("/api/aletcare/ai-assistant/conversations/conv-1/messages/")).toBe(true)
    expect(JSON.parse(options.body as string)).toEqual({ content: "Je suis stressé" })
  })
})

describe("mediaUrl", () => {
  it("returns null for empty input", () => {
    expect(mediaUrl(null)).toBeNull()
    expect(mediaUrl(undefined)).toBeNull()
    expect(mediaUrl("")).toBeNull()
  })

  it("returns absolute URLs unchanged", () => {
    expect(mediaUrl("https://cdn.example.com/a.png")).toBe("https://cdn.example.com/a.png")
  })

  it("prefixes relative paths with the API base URL", () => {
    const result = mediaUrl("/media/a.png")
    expect(result?.endsWith("/media/a.png")).toBe(true)
    expect(result).not.toBe("/media/a.png")
  })
})

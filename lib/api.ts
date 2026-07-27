const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8007"

export interface User {
  id: string
  email: string | null
  phone_number: string | null
  name: string
  role: "admin" | "user" | "psychologue"
  specialty: string
  bio: string
  avatar: string | null
  is_approved: boolean
  email_verified: boolean
  phone_verified: boolean
  auth_provider: "email" | "phone" | "google"
  workplace: string
  city: string
  languages: string[]
  years_of_experience: number | null
  consultation_price: number | null
  offers_video_consultation: boolean
  offers_phone_consultation: boolean
  offers_in_person_consultation: boolean
  sessions_count: number
  active_days_count: number
  current_streak: number
  created_at: string
  updated_at: string
}

export interface AuthTokens {
  access: string
  refresh: string
}

export interface AuthResult {
  message: string
  user: User
  access: string
  refresh: string
}

export class ApiError extends Error {
  status: number
  fields?: Record<string, string[]>

  constructor(message: string, status: number, fields?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.fields = fields
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  })

  const contentType = response.headers.get("content-type") || ""
  const data = contentType.includes("application/json") ? await response.json() : null

  if (!response.ok) {
    const message = (data && (data.error || data.detail || data.message)) || "Une erreur est survenue"
    const fields = data && typeof data === "object" && !data.error ? data : undefined
    throw new ApiError(message, response.status, fields)
  }

  return data as T
}

export function sendVerificationCode(target: { phone_number?: string; email?: string }) {
  return request<{ message: string; user_id: string }>("/api/aletcare/send-code/", {
    method: "POST",
    body: JSON.stringify(target),
  })
}

export function resendVerificationCode(target: { phone_number?: string; email?: string }) {
  return request<{ message: string }>("/api/aletcare/resend-code/", {
    method: "POST",
    body: JSON.stringify(target),
  })
}

export function completeRegistration(payload: {
  phone_number?: string
  email?: string
  code: string
  password: string
  name?: string
}) {
  return request<AuthResult>("/api/aletcare/complete-registration/", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function loginWithEmail(email: string, password: string) {
  return request<AuthResult>("/api/aletcare/login/email/", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}

export function loginWithPhone(phone_number: string, password: string) {
  return request<AuthResult>("/api/aletcare/login/phone/", {
    method: "POST",
    body: JSON.stringify({ phone_number, password }),
  })
}

export function loginWithGoogle(idToken: string) {
  return request<AuthResult>("/api/aletcare/login/google/", {
    method: "POST",
    body: JSON.stringify({ id_token: idToken }),
  })
}

export function getProfile(accessToken: string) {
  return request<User>("/api/aletcare/profile/", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function logoutRequest(refreshToken: string) {
  return request<{ message: string }>("/api/aletcare/logout/", {
    method: "POST",
    body: JSON.stringify({ refresh: refreshToken }),
  })
}

export interface UpdateProfilePayload {
  name?: string
  bio?: string
  specialty?: string
  workplace?: string
  city?: string
  languages?: string[]
  years_of_experience?: number | null
  consultation_price?: number | null
  offers_video_consultation?: boolean
  offers_phone_consultation?: boolean
  offers_in_person_consultation?: boolean
}

export function updateProfile(accessToken: string, payload: UpdateProfilePayload) {
  return request<User>("/api/aletcare/profile/", {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(payload),
  })
}

export function forgotPassword(target: { phone_number?: string; email?: string }) {
  return request<{ message: string }>("/api/aletcare/forgot-password/", {
    method: "POST",
    body: JSON.stringify(target),
  })
}

export function resetPassword(payload: {
  phone_number?: string
  email?: string
  code: string
  new_password: string
}) {
  return request<{ message: string }>("/api/aletcare/reset-password/", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

export function changePassword(accessToken: string, currentPassword: string, newPassword: string) {
  return request<{ message: string }>("/api/aletcare/profile/change-password/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
  })
}

export function deleteAccount(accessToken: string, refreshToken: string) {
  return request<{ message: string }>("/api/aletcare/profile/", {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ refresh: refreshToken }),
  })
}

export interface PsychologistApplyPayload {
  email: string
  password: string
  name: string
  license_number?: string
  specialty?: string
  diploma_document: File
  id_document: File
}

// Relit le fichier en mémoire avant l'envoi plutôt que de laisser le navigateur
// le relire au moment de la requête réseau. Certains fournisseurs de fichiers
// Android (Google Drive/Photos) rapportent une date de modification instable,
// ce qui fait échouer l'upload avec net::ERR_UPLOAD_FILE_CHANGED si le fichier
// original est relu tardivement.
async function toStableFilePart(file: File): Promise<Blob> {
  const buffer = await file.arrayBuffer()
  return new Blob([buffer], { type: file.type })
}

export async function applyAsPsychologist(payload: PsychologistApplyPayload) {
  const [diplomaBlob, idBlob] = await Promise.all([
    toStableFilePart(payload.diploma_document),
    toStableFilePart(payload.id_document),
  ])

  const formData = new FormData()
  formData.append("email", payload.email)
  formData.append("password", payload.password)
  formData.append("name", payload.name)
  if (payload.license_number) formData.append("license_number", payload.license_number)
  if (payload.specialty) formData.append("specialty", payload.specialty)
  formData.append("diploma_document", diplomaBlob, payload.diploma_document.name)
  formData.append("id_document", idBlob, payload.id_document.name)

  const response = await fetch(`${API_BASE_URL}/api/aletcare/psychologist/apply/`, {
    method: "POST",
    body: formData,
  })

  const contentType = response.headers.get("content-type") || ""
  const data = contentType.includes("application/json") ? await response.json() : null

  if (!response.ok) {
    const message = (data && (data.error || data.detail || data.message)) || "Une erreur est survenue"
    const fields = data && typeof data === "object" && !data.error ? data : undefined
    throw new ApiError(message, response.status, fields)
  }

  return data as AuthResult
}

export interface ResourceAuthor {
  id: string
  name: string
  avatar: string | null
  specialty: string
  is_approved: boolean
}

export type ResourceType = "article" | "video"
// Catégorie libre : quelques valeurs prédéfinies ("anxiety", "depression", "stress",
// "family", "other") sont proposées côté UI, mais toute chaîne est acceptée par le backend.
export type ResourceCategory = string

export interface Resource {
  id: string
  author: ResourceAuthor
  title: string
  resource_type: ResourceType
  category: ResourceCategory
  content: string
  cover_image: string | null
  video_url: string
  video_file: string | null
  created_at: string
  updated_at: string
}

export function listResources(accessToken: string, filters?: { category?: string; type?: string }) {
  const params = new URLSearchParams()
  if (filters?.category) params.set("category", filters.category)
  if (filters?.type) params.set("type", filters.type)
  const qs = params.toString()
  return request<Resource[]>(`/api/aletcare/resources/${qs ? `?${qs}` : ""}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface CreateResourcePayload {
  title: string
  resource_type: ResourceType
  category: ResourceCategory
  content?: string
  cover_image?: File
  video_url?: string
  video_file?: File
}

export async function createResource(accessToken: string, payload: CreateResourcePayload) {
  const formData = new FormData()
  formData.append("title", payload.title)
  formData.append("resource_type", payload.resource_type)
  formData.append("category", payload.category)
  if (payload.content) formData.append("content", payload.content)
  if (payload.cover_image) formData.append("cover_image", payload.cover_image)
  if (payload.video_url) formData.append("video_url", payload.video_url)
  if (payload.video_file) formData.append("video_file", payload.video_file)

  const response = await fetch(`${API_BASE_URL}/api/aletcare/resources/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  })

  const contentType = response.headers.get("content-type") || ""
  const data = contentType.includes("application/json") ? await response.json() : null

  if (!response.ok) {
    const message = (data && (data.error || data.detail || data.message)) || "Une erreur est survenue"
    const fields = data && typeof data === "object" && !data.error ? data : undefined
    throw new ApiError(message, response.status, fields)
  }

  return data as Resource
}

export function mediaUrl(path: string | null | undefined) {
  if (!path) return null
  if (path.startsWith("http")) return path
  return `${API_BASE_URL}${path}`
}

export type ConsultationType = "video" | "phone" | "in_person"
export type AppointmentStatus = "available" | "booked" | "cancelled" | "completed"

export interface AppointmentPerson {
  id: string
  name: string
  avatar: string | null
  specialty: string
}

export interface Appointment {
  id: string
  psychologist: AppointmentPerson
  patient: AppointmentPerson | null
  date: string
  start_time: string
  end_time: string
  consultation_type: ConsultationType
  status: AppointmentStatus
  notes: string
  created_at: string
  updated_at: string
}

export function listAvailability(accessToken: string, psychologistId: string) {
  return request<Appointment[]>(`/api/aletcare/availability/?psychologist_id=${psychologistId}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface CreateAvailabilityPayload {
  date: string
  start_time: string
  end_time: string
  consultation_type: ConsultationType
  notes?: string
}

export function createAvailability(accessToken: string, payload: CreateAvailabilityPayload) {
  return request<Appointment>("/api/aletcare/availability/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify(payload),
  })
}

export function deleteAvailability(accessToken: string, appointmentId: string) {
  return request<null>(`/api/aletcare/availability/${appointmentId}/`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function listMyAppointments(accessToken: string) {
  return request<Appointment[]>("/api/aletcare/appointments/", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function bookAppointment(accessToken: string, appointmentId: string) {
  return request<Appointment>(`/api/aletcare/appointments/${appointmentId}/book/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function cancelAppointment(accessToken: string, appointmentId: string) {
  return request<Appointment>(`/api/aletcare/appointments/${appointmentId}/cancel/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface Expert {
  id: string
  name: string
  avatar: string | null
  specialty: string
  bio: string
  rating_average: number | null
  rating_count: number
  next_available_slot: { date: string; start_time: string } | null
  workplace: string
  city: string
  languages: string[]
  years_of_experience: number | null
  consultation_price: number | null
  offers_video_consultation: boolean
  offers_phone_consultation: boolean
  offers_in_person_consultation: boolean
}

export function listExperts(accessToken: string) {
  return request<Expert[]>("/api/aletcare/experts/", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface ReviewAuthor {
  id: string
  name: string
  avatar: string | null
}

export interface Review {
  id: string
  psychologist: string
  author: ReviewAuthor
  rating: number
  comment: string
  created_at: string
  updated_at: string
}

export function listExpertReviews(accessToken: string, expertId: string) {
  return request<Review[]>(`/api/aletcare/experts/${expertId}/reviews/`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function submitReview(accessToken: string, expertId: string, rating: number, comment: string) {
  return request<Review>(`/api/aletcare/experts/${expertId}/reviews/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ rating, comment }),
  })
}

export type WellnessCategory = "breathing" | "meditation" | "gratitude" | "sounds" | "other"

export interface WellnessAuthor {
  id: string
  name: string
  avatar: string | null
  specialty: string
  is_approved: boolean
}

export interface WellnessExercise {
  id: string
  author: WellnessAuthor
  title: string
  description: string
  category: WellnessCategory
  duration_minutes: number | null
  instructions: string
  cover_image: string | null
  audio_file: string | null
  created_at: string
  updated_at: string
}

export function listWellnessExercises(accessToken: string, category?: string) {
  const qs = category ? `?category=${encodeURIComponent(category)}` : ""
  return request<WellnessExercise[]>(`/api/aletcare/wellness/${qs}`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface CreateWellnessExercisePayload {
  title: string
  description?: string
  category: WellnessCategory
  duration_minutes?: number
  instructions?: string
  cover_image?: File
  audio_file?: File
}

export async function createWellnessExercise(accessToken: string, payload: CreateWellnessExercisePayload) {
  const formData = new FormData()
  formData.append("title", payload.title)
  if (payload.description) formData.append("description", payload.description)
  formData.append("category", payload.category)
  if (payload.duration_minutes !== undefined) formData.append("duration_minutes", String(payload.duration_minutes))
  if (payload.instructions) formData.append("instructions", payload.instructions)
  if (payload.cover_image) formData.append("cover_image", payload.cover_image)
  if (payload.audio_file) formData.append("audio_file", payload.audio_file)

  const response = await fetch(`${API_BASE_URL}/api/aletcare/wellness/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  })

  const contentType = response.headers.get("content-type") || ""
  const data = contentType.includes("application/json") ? await response.json() : null

  if (!response.ok) {
    const message = (data && (data.error || data.detail || data.message)) || "Une erreur est survenue"
    const fields = data && typeof data === "object" && !data.error ? data : undefined
    throw new ApiError(message, response.status, fields)
  }

  return data as WellnessExercise
}

export type SupportSenderType = "user" | "admin"
export type SupportConversationStatus = "open" | "closed"

export interface SupportUser {
  id: string
  name: string
  email: string | null
  phone_number: string | null
  role: "admin" | "user" | "psychologue"
}

export interface SupportMessage {
  id: string
  sender_type: SupportSenderType
  content: string
  created_at: string
}

export interface SupportConversation {
  id: string
  user: SupportUser
  subject: string
  status: SupportConversationStatus
  user_unread: boolean
  admin_unread: boolean
  messages: SupportMessage[]
  created_at: string
  updated_at: string
}

export function listSupportConversations(accessToken: string) {
  return request<SupportConversation[]>("/api/aletcare/support/conversations/", {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function createSupportConversation(accessToken: string, content: string, subject?: string) {
  return request<SupportConversation>("/api/aletcare/support/conversations/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ content, subject }),
  })
}

export function getSupportConversation(accessToken: string, conversationId: string) {
  return request<SupportConversation>(`/api/aletcare/support/conversations/${conversationId}/`, {
    method: "GET",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export function sendSupportMessage(accessToken: string, conversationId: string, content: string) {
  return request<SupportMessage>(`/api/aletcare/support/conversations/${conversationId}/messages/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ content }),
  })
}

export type AIMessageRole = "user" | "assistant"
export type AIConversationStatus = "active" | "closed"

export interface AIMessage {
  id: string
  role: AIMessageRole
  content: string
  is_crisis_flagged: boolean
  created_at: string
}

export interface AIConversation {
  id: string
  status: AIConversationStatus
  crisis_detected: boolean
  suggested_specialties: string[]
  recommendation_summary: string
  messages: AIMessage[]
  created_at: string
  updated_at: string
}

export function createAIConversation(accessToken: string) {
  return request<AIConversation>("/api/aletcare/ai-assistant/conversations/", {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

export interface SendAIMessageResult {
  user_message: AIMessage
  assistant_message: AIMessage
  crisis_detected: boolean
}

export function sendAIMessage(accessToken: string, conversationId: string, content: string) {
  return request<SendAIMessageResult>(`/api/aletcare/ai-assistant/conversations/${conversationId}/messages/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ content }),
  })
}

export function getAIRecommendation(accessToken: string, conversationId: string) {
  return request<AIConversation>(`/api/aletcare/ai-assistant/conversations/${conversationId}/recommend/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  })
}

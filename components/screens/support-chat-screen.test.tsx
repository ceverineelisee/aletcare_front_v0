import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SupportConversation } from "@/lib/api"
import { SupportChatScreen } from "./support-chat-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { listSupportConversations, createSupportConversation, sendSupportMessage } = vi.hoisted(() => ({
  listSupportConversations: vi.fn(),
  createSupportConversation: vi.fn(),
  sendSupportMessage: vi.fn(),
}))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listSupportConversations, createSupportConversation, sendSupportMessage }
})

function makeConversation(overrides: Partial<SupportConversation> = {}): SupportConversation {
  return {
    id: "conv-1",
    user: { id: "user-1", name: "Jean", email: "jean@example.com", phone_number: null, role: "user" },
    subject: "Problème",
    status: "open",
    user_unread: false,
    admin_unread: false,
    messages: [{ id: "m1", sender_type: "user", content: "Bonjour", created_at: "2026-01-01T00:00:00Z" }],
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("SupportChatScreen — no open conversation", () => {
  it("shows the new-conversation form", async () => {
    listSupportConversations.mockResolvedValue([])
    render(<SupportChatScreen onBack={vi.fn()} />)
    expect(await screen.findByPlaceholderText("Sujet (optionnel)")).toBeInTheDocument()
  })

  it("starts a conversation with the subject and message", async () => {
    listSupportConversations.mockResolvedValue([])
    createSupportConversation.mockResolvedValue(makeConversation())
    const user = userEvent.setup()
    render(<SupportChatScreen onBack={vi.fn()} />)

    await screen.findByPlaceholderText("Sujet (optionnel)")
    await user.type(screen.getByPlaceholderText("Sujet (optionnel)"), "Problème de connexion")
    await user.type(screen.getByPlaceholderText("Votre message..."), "Je n'arrive pas à me connecter")
    await user.click(screen.getByRole("button", { name: /envoyer/i }))

    expect(createSupportConversation).toHaveBeenCalledWith(
      "token-1",
      "Je n'arrive pas à me connecter",
      "Problème de connexion",
    )
  })

  it("shows an error message when starting the conversation fails", async () => {
    listSupportConversations.mockResolvedValue([])
    createSupportConversation.mockRejectedValue(new Error("network error"))
    const user = userEvent.setup()
    render(<SupportChatScreen onBack={vi.fn()} />)

    await screen.findByPlaceholderText("Sujet (optionnel)")
    await user.type(screen.getByPlaceholderText("Votre message..."), "Bonjour")
    await user.click(screen.getByRole("button", { name: /envoyer/i }))

    expect(await screen.findByText("Impossible d'envoyer votre message, réessayez")).toBeInTheDocument()
  })

  it("shows an error message when the initial conversation list fails to load", async () => {
    listSupportConversations.mockRejectedValue(new Error("network error"))
    render(<SupportChatScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger vos conversations")).toBeInTheDocument()
  })
})

describe("SupportChatScreen — existing open conversation", () => {
  it("shows existing messages", async () => {
    listSupportConversations.mockResolvedValue([makeConversation()])
    render(<SupportChatScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Bonjour")).toBeInTheDocument()
  })

  it("sends a follow-up message", async () => {
    listSupportConversations.mockResolvedValue([makeConversation()])
    sendSupportMessage.mockResolvedValue({
      id: "m2",
      sender_type: "user",
      content: "Toujours bloqué",
      created_at: "2026-01-01T01:00:00Z",
    })
    const user = userEvent.setup()
    render(<SupportChatScreen onBack={vi.fn()} />)

    await screen.findByText("Bonjour")
    await user.type(screen.getByPlaceholderText("Votre message..."), "Toujours bloqué")
    await user.click(screen.getAllByRole("button").at(-1)!)

    expect(sendSupportMessage).toHaveBeenCalledWith("token-1", "conv-1", "Toujours bloqué")
    expect(await screen.findByText("Toujours bloqué")).toBeInTheDocument()
  })

  it("shows an error and removes the optimistic message when sending fails", async () => {
    listSupportConversations.mockResolvedValue([makeConversation()])
    sendSupportMessage.mockRejectedValue(new Error("network error"))
    const user = userEvent.setup()
    render(<SupportChatScreen onBack={vi.fn()} />)

    await screen.findByText("Bonjour")
    await user.type(screen.getByPlaceholderText("Votre message..."), "Test")
    await user.click(screen.getAllByRole("button").at(-1)!)

    expect(await screen.findByText("Impossible d'envoyer votre message, réessayez")).toBeInTheDocument()
    expect(screen.queryByText("Test")).not.toBeInTheDocument()
  })
})

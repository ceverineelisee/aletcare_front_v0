import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { AIConversation, SendAIMessageResult } from "@/lib/api"
import { AIAssistantScreen } from "./ai-assistant-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { createAIConversation, sendAIMessage, getAIRecommendation } = vi.hoisted(() => ({
  createAIConversation: vi.fn(),
  sendAIMessage: vi.fn(),
  getAIRecommendation: vi.fn(),
}))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, createAIConversation, sendAIMessage, getAIRecommendation }
})

function makeConversation(overrides: Partial<AIConversation> = {}): AIConversation {
  return {
    id: "conv-1",
    status: "active",
    crisis_detected: false,
    suggested_specialties: [],
    recommendation_summary: "",
    messages: [],
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("AIAssistantScreen — bootstrap", () => {
  it("creates a conversation and shows the greeting for an empty conversation", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    expect(await screen.findByText(/qu'est-ce qui vous préoccupe/i)).toBeInTheDocument()
  })

  it("shows the non-crisis safety disclaimer by default", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await screen.findByText(/qu'est-ce qui vous préoccupe/i)
    expect(screen.getByText(/n'est ni un thérapeute ni un service d'urgence/i)).toBeInTheDocument()
  })

  it("shows an error when the conversation cannot be created", async () => {
    createAIConversation.mockRejectedValue(new Error("network error"))
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    expect(
      await screen.findByText("Impossible de démarrer une conversation avec l'assistant"),
    ).toBeInTheDocument()
  })
})

describe("AIAssistantScreen — crisis banner", () => {
  it("shows emergency contacts and hides the normal disclaimer when crisis_detected is true", async () => {
    createAIConversation.mockResolvedValue(makeConversation({ crisis_detected: true }))
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)

    expect(await screen.findByText(/contactez immédiatement les services d'urgence/i)).toBeInTheDocument()
    expect(screen.getByText(/SAMU Social Gabonais · 1488/)).toBeInTheDocument()
    expect(screen.queryByText(/n'est ni un thérapeute ni un service d'urgence/i)).not.toBeInTheDocument()
  })

  it("links each emergency contact to a tel: URL", async () => {
    createAIConversation.mockResolvedValue(makeConversation({ crisis_detected: true }))
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)

    const samuLink = await screen.findByText(/SAMU Social Gabonais/)
    expect(samuLink.closest("a")).toHaveAttribute("href", "tel:1488")
  })

  it("navigates to specialists when 'Parler à un psychologue' is clicked", async () => {
    createAIConversation.mockResolvedValue(makeConversation({ crisis_detected: true }))
    const onNavigateToSpecialists = vi.fn()
    const user = userEvent.setup()
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={onNavigateToSpecialists} />)

    await user.click(await screen.findByRole("button", { name: /parler à un psychologue/i }))
    expect(onNavigateToSpecialists).toHaveBeenCalledWith()
  })
})

describe("AIAssistantScreen — sending messages", () => {
  it("shows the message optimistically, then replaces it with the server response", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    let resolveSend!: (value: SendAIMessageResult) => void
    sendAIMessage.mockImplementation(
      () =>
        new Promise<SendAIMessageResult>((resolve) => {
          resolveSend = resolve
        }),
    )

    const user = userEvent.setup()
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await screen.findByText(/qu'est-ce qui vous préoccupe/i)

    await user.type(screen.getByPlaceholderText(/décrivez ce que vous ressentez/i), "Je suis stressé")
    await user.click(screen.getAllByRole("button").at(-1)!)

    expect(await screen.findByText("Je suis stressé")).toBeInTheDocument()
    expect(sendAIMessage).toHaveBeenCalledWith("token-1", "conv-1", "Je suis stressé")

    resolveSend({
      user_message: { id: "m1", role: "user", content: "Je suis stressé", is_crisis_flagged: false, created_at: "" },
      assistant_message: {
        id: "m2",
        role: "assistant",
        content: "Depuis quand vous sentez-vous ainsi ?",
        is_crisis_flagged: false,
        created_at: "",
      },
      crisis_detected: false,
    })

    expect(await screen.findByText("Depuis quand vous sentez-vous ainsi ?")).toBeInTheDocument()
  })

  it("switches to the crisis banner when the server flags the reply as a crisis", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    sendAIMessage.mockResolvedValue({
      user_message: { id: "m1", role: "user", content: "je n'en peux plus", is_crisis_flagged: true, created_at: "" },
      assistant_message: {
        id: "m2",
        role: "assistant",
        content: "Contactez immédiatement de l'aide.",
        is_crisis_flagged: true,
        created_at: "",
      },
      crisis_detected: true,
    })

    const user = userEvent.setup()
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await screen.findByText(/qu'est-ce qui vous préoccupe/i)

    await user.type(screen.getByPlaceholderText(/décrivez ce que vous ressentez/i), "je n'en peux plus")
    await user.click(screen.getAllByRole("button").at(-1)!)

    expect(await screen.findByText(/contactez immédiatement les services d'urgence/i)).toBeInTheDocument()
  })

  it("removes the optimistic message and shows an error when sending fails", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    sendAIMessage.mockRejectedValue(new Error("network error"))

    const user = userEvent.setup()
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await screen.findByText(/qu'est-ce qui vous préoccupe/i)

    await user.type(screen.getByPlaceholderText(/décrivez ce que vous ressentez/i), "Bonjour")
    await user.click(screen.getAllByRole("button").at(-1)!)

    expect(
      await screen.findByText("L'assistant est momentanément indisponible, réessayez dans un instant"),
    ).toBeInTheDocument()
    expect(screen.queryByText("Bonjour")).not.toBeInTheDocument()
  })

  it("disables the send button while the input is empty", async () => {
    createAIConversation.mockResolvedValue(makeConversation())
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await screen.findByText(/qu'est-ce qui vous préoccupe/i)
    expect(screen.getAllByRole("button").at(-1)!).toBeDisabled()
  })
})

describe("AIAssistantScreen — recommendation", () => {
  function twoUserMessagesConversation() {
    return makeConversation({
      messages: [
        { id: "m1", role: "user", content: "Je suis stressé", is_crisis_flagged: false, created_at: "" },
        { id: "m2", role: "assistant", content: "Depuis quand ?", is_crisis_flagged: false, created_at: "" },
        { id: "m3", role: "user", content: "Depuis un mois", is_crisis_flagged: false, created_at: "" },
      ],
    })
  }

  it("shows the recommendation button once at least 2 user messages exist", async () => {
    createAIConversation.mockResolvedValue(twoUserMessagesConversation())
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    expect(await screen.findByRole("button", { name: /voir ma recommandation/i })).toBeInTheDocument()
  })

  it("hides the recommendation button with fewer than 2 user messages", async () => {
    createAIConversation.mockResolvedValue(makeConversation({
      messages: [{ id: "m1", role: "user", content: "Bonjour", is_crisis_flagged: false, created_at: "" }],
    }))
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={vi.fn()} />)
    await waitFor(() => expect(createAIConversation).toHaveBeenCalled())
    expect(screen.queryByRole("button", { name: /voir ma recommandation/i })).not.toBeInTheDocument()
  })

  it("fetches and displays the recommendation with a navigation button", async () => {
    createAIConversation.mockResolvedValue(twoUserMessagesConversation())
    getAIRecommendation.mockResolvedValue({
      ...twoUserMessagesConversation(),
      suggested_specialties: ["Anxiété", "Stress"],
      recommendation_summary: "Consulter pourrait vous aider.",
    })
    const onNavigateToSpecialists = vi.fn()
    const user = userEvent.setup()
    render(<AIAssistantScreen onBack={vi.fn()} onNavigateToSpecialists={onNavigateToSpecialists} />)

    await user.click(await screen.findByRole("button", { name: /voir ma recommandation/i }))
    expect(getAIRecommendation).toHaveBeenCalledWith("token-1", "conv-1")

    expect(await screen.findByText("Anxiété")).toBeInTheDocument()
    expect(screen.getByText("Consulter pourrait vous aider.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /voir les psychologues correspondants/i }))
    expect(onNavigateToSpecialists).toHaveBeenCalledWith("Anxiété")
  })
})

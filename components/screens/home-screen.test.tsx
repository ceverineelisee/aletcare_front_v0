import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { HomeScreen } from "./home-screen"

afterEach(() => {
  vi.useRealTimers()
})

describe("HomeScreen — greeting", () => {
  it("greets with 'Bonjour' in the morning", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T09:00:00"))
    render(<HomeScreen onNavigate={vi.fn()} onSelectMood={vi.fn()} userName="Jean" />)
    expect(screen.getByText("Bonjour,")).toBeInTheDocument()
  })

  it("greets with 'Bon après-midi' in the afternoon", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T14:00:00"))
    render(<HomeScreen onNavigate={vi.fn()} onSelectMood={vi.fn()} userName="Jean" />)
    expect(screen.getByText("Bon après-midi,")).toBeInTheDocument()
  })

  it("greets with 'Bonsoir' in the evening", () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date("2026-01-01T20:00:00"))
    render(<HomeScreen onNavigate={vi.fn()} onSelectMood={vi.fn()} userName="Jean" />)
    expect(screen.getByText("Bonsoir,")).toBeInTheDocument()
  })

  it("displays the user's name", () => {
    render(<HomeScreen onNavigate={vi.fn()} onSelectMood={vi.fn()} userName="Jean Dupont" />)
    expect(screen.getByText("Jean Dupont")).toBeInTheDocument()
  })
})

describe("HomeScreen — navigation", () => {
  it("navigates to each quick action's screen", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={onNavigate} onSelectMood={vi.fn()} userName="Jean" />)

    await user.click(screen.getByText("Experts"))
    expect(onNavigate).toHaveBeenCalledWith("specialists")

    await user.click(screen.getByText("Rendez-vous"))
    expect(onNavigate).toHaveBeenCalledWith("appointments")

    await user.click(screen.getByText("Bien-être"))
    expect(onNavigate).toHaveBeenCalledWith("wellness")

    await user.click(screen.getByText("Ressources"))
    expect(onNavigate).toHaveBeenCalledWith("resources")
  })

  it("navigates to the AI assistant", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={onNavigate} onSelectMood={vi.fn()} userName="Jean" />)
    await user.click(screen.getByText("Discuter avec l'assistant"))
    expect(onNavigate).toHaveBeenCalledWith("ai-assistant")
  })

  it("navigates to the emergency screen", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={onNavigate} onSelectMood={vi.fn()} userName="Jean" />)
    await user.click(screen.getByRole("button", { name: /besoin d'aide urgente/i }))
    expect(onNavigate).toHaveBeenCalledWith("emergency")
  })

  it("navigates to help from the header button", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={onNavigate} onSelectMood={vi.fn()} userName="Jean" />)

    await user.click(screen.getByLabelText("Aide"))
    expect(onNavigate).toHaveBeenCalledWith("help")
  })

  it("navigates to the profile from the header's unlabeled avatar button", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={onNavigate} onSelectMood={vi.fn()} userName="Jean" />)

    // Le bouton avatar n'a ni texte ni aria-label : seul bouton à nom accessible vide.
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onNavigate).toHaveBeenCalledWith("profile")
  })

  it("reports the selected mood when an emoji is clicked", async () => {
    const onSelectMood = vi.fn()
    const user = userEvent.setup()
    render(<HomeScreen onNavigate={vi.fn()} onSelectMood={onSelectMood} userName="Jean" />)
    await user.click(screen.getByText("😔"))
    expect(onSelectMood).toHaveBeenCalledWith("😔")
  })
})

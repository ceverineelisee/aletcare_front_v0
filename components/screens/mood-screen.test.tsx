import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { MoodScreen } from "./mood-screen"

describe("MoodScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<MoodScreen mood="😊" onBack={onBack} onNavigate={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onBack).toHaveBeenCalled()
  })

  it("shows the mood-specific label and message for a known emoji", () => {
    render(<MoodScreen mood="😔" onBack={vi.fn()} onNavigate={vi.fn()} />)
    expect(screen.getByText("😔")).toBeInTheDocument()
    expect(screen.getByText("Triste")).toBeInTheDocument()
    expect(screen.getByText(/vous n'êtes pas seul/i)).toBeInTheDocument()
  })

  it("falls back to a default message for an unrecognized mood value", () => {
    render(<MoodScreen mood="🤔" onBack={vi.fn()} onNavigate={vi.fn()} />)
    expect(screen.getByText("Neutre")).toBeInTheDocument()
  })

  it("navigates to the suggested screen when a suggestion card is clicked", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<MoodScreen mood="😔" onBack={vi.fn()} onNavigate={onNavigate} />)

    await user.click(screen.getByText("Parler à l'assistant IA"))
    expect(onNavigate).toHaveBeenCalledWith("ai-assistant")

    await user.click(screen.getByText("Trouver un psychologue"))
    expect(onNavigate).toHaveBeenCalledWith("specialists")
  })

  it("shows a different set of suggestions for a positive mood", () => {
    render(<MoodScreen mood="😊" onBack={vi.fn()} onNavigate={vi.fn()} />)
    expect(screen.getByText("Découvrir des exercices de bien-être")).toBeInTheDocument()
    expect(screen.queryByText("Parler à l'assistant IA")).not.toBeInTheDocument()
  })
})

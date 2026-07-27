import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { OnboardingScreen } from "./onboarding-screen"

describe("OnboardingScreen", () => {
  it("shows the first slide by default", () => {
    render(<OnboardingScreen onComplete={vi.fn()} />)
    expect(screen.getByText("Bienvenue sur ALETCARE")).toBeInTheDocument()
  })

  it("advances to the next slide when 'Suivant' is clicked", async () => {
    const user = userEvent.setup()
    render(<OnboardingScreen onComplete={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /suivant/i }))
    expect(screen.getByText("Confidentialité totale")).toBeInTheDocument()
  })

  it("jumps to a slide when its progress dot is clicked", async () => {
    const user = userEvent.setup()
    render(<OnboardingScreen onComplete={vi.fn()} />)
    // Les points de progression sont les seuls boutons sans texte ni aria-label.
    const progressDots = screen.getAllByRole("button", { name: "" })
    await user.click(progressDots[2])
    expect(screen.getByText("Bien-être & Ressources")).toBeInTheDocument()
  })

  it("shows 'Commencer' on the last slide and calls onComplete when clicked", async () => {
    const onComplete = vi.fn()
    const user = userEvent.setup()
    render(<OnboardingScreen onComplete={onComplete} />)

    for (let i = 0; i < 5; i++) {
      await user.click(screen.getByRole("button", { name: /suivant/i }))
    }

    expect(screen.getByText("En cas d'urgence")).toBeInTheDocument()
    const finishButton = screen.getByRole("button", { name: /commencer/i })
    await user.click(finishButton)
    expect(onComplete).toHaveBeenCalled()
  })

  it("calls onComplete immediately when 'Passer' is clicked", async () => {
    const onComplete = vi.fn()
    const user = userEvent.setup()
    render(<OnboardingScreen onComplete={onComplete} />)
    await user.click(screen.getByRole("button", { name: /passer/i }))
    expect(onComplete).toHaveBeenCalled()
  })
})

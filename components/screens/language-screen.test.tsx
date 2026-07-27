import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { LanguageScreen } from "./language-screen"

describe("LanguageScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<LanguageScreen onBack={onBack} />)
    await user.click(screen.getByRole("button"))
    expect(onBack).toHaveBeenCalled()
  })

  it("marks French as available with a checkmark and no 'coming soon' label", () => {
    const { container } = render(<LanguageScreen onBack={vi.fn()} />)
    const frenchRow = screen.getByText("Français").closest("div.flex")!
    expect(frenchRow.querySelector(".lucide-check")).toBeInTheDocument()
    expect(screen.getByText("Français").parentElement?.textContent).not.toMatch(/bientôt disponible/i)
    expect(container.querySelectorAll(".lucide-check")).toHaveLength(1)
  })

  it("marks English and Spanish as not available yet", () => {
    render(<LanguageScreen onBack={vi.fn()} />)
    expect(screen.getByText("English")).toBeInTheDocument()
    expect(screen.getByText("Español")).toBeInTheDocument()
    expect(screen.getAllByText("Bientôt disponible")).toHaveLength(2)
  })
})

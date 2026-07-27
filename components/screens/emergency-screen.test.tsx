import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { EmergencyScreen } from "./emergency-screen"

describe("EmergencyScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<EmergencyScreen onBack={onBack} onNavigate={vi.fn()} />)
    await user.click(screen.getByRole("button"))
    expect(onBack).toHaveBeenCalled()
  })

  it("renders the SAMU contact with a working tel: link", () => {
    render(<EmergencyScreen onBack={vi.fn()} onNavigate={vi.fn()} />)
    const link = screen.getByText("1488")
    expect(link.closest("a")).toHaveAttribute("href", "tel:1488")
  })

  it("renders both Sapeurs-Pompiers numbers as separate tel: links", () => {
    render(<EmergencyScreen onBack={vi.fn()} onNavigate={vi.fn()} />)
    expect(screen.getByText("011 76 15 20").closest("a")).toHaveAttribute("href", "tel:011761520")
    expect(screen.getByText("011 74 09 55").closest("a")).toHaveAttribute("href", "tel:011740955")
  })

  it("navigates to the specialists screen", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<EmergencyScreen onBack={vi.fn()} onNavigate={onNavigate} />)
    await user.click(screen.getByText("Parler à un psychologue"))
    expect(onNavigate).toHaveBeenCalledWith("specialists")
  })
})

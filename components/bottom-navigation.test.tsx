import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { BottomNavigation } from "./bottom-navigation"

describe("BottomNavigation", () => {
  it("renders all five nav items", () => {
    render(<BottomNavigation activeScreen="home" onNavigate={vi.fn()} />)
    for (const label of ["Accueil", "Bien-être", "Experts", "Ressources", "Profil"]) {
      expect(screen.getByText(label)).toBeInTheDocument()
    }
  })

  it("calls onNavigate with the clicked item's id", async () => {
    const onNavigate = vi.fn()
    const user = userEvent.setup()
    render(<BottomNavigation activeScreen="home" onNavigate={onNavigate} />)

    await user.click(screen.getByText("Experts"))
    expect(onNavigate).toHaveBeenCalledWith("specialists")

    await user.click(screen.getByText("Profil"))
    expect(onNavigate).toHaveBeenCalledWith("profile")
  })

  it("highlights the active screen's item", () => {
    render(<BottomNavigation activeScreen="wellness" onNavigate={vi.fn()} />)
    const activeButton = screen.getByText("Bien-être").closest("button")
    const inactiveButton = screen.getByText("Accueil").closest("button")
    expect(activeButton?.className).toContain("text-primary")
    expect(inactiveButton?.className).not.toContain("text-primary")
  })
})

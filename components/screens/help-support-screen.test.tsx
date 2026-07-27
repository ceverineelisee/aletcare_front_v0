import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import { HelpSupportScreen } from "./help-support-screen"

vi.mock("./support-chat-screen", () => ({
  SupportChatScreen: () => <div data-testid="support-chat-screen" />,
}))

describe("HelpSupportScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<HelpSupportScreen onBack={onBack} />)
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onBack).toHaveBeenCalled()
  })

  it("shows the emergency disclaimer with the Gabonese numbers", () => {
    render(<HelpSupportScreen onBack={vi.fn()} />)
    expect(screen.getByText(/samu social gabonais \(1488\)/i)).toBeInTheDocument()
  })

  it("expands a FAQ item to reveal its answer", async () => {
    const user = userEvent.setup()
    render(<HelpSupportScreen onBack={vi.fn()} />)

    const question = screen.getByText("Comment supprimer mon compte ?")
    // Radix Accordion ne monte le contenu qu'une fois l'item ouvert (pas juste masqué en CSS).
    expect(screen.queryByText(/Rendez-vous dans Profil > Confidentialité/)).not.toBeInTheDocument()

    await user.click(question)
    expect(await screen.findByText(/Rendez-vous dans Profil > Confidentialité/)).toBeInTheDocument()
  })

  it("opens the support chat when the messaging card is clicked", async () => {
    const user = userEvent.setup()
    render(<HelpSupportScreen onBack={vi.fn()} />)
    await user.click(screen.getByText("Messagerie support"))
    expect(screen.getByTestId("support-chat-screen")).toBeInTheDocument()
  })

  it("links to the support email address", () => {
    render(<HelpSupportScreen onBack={vi.fn()} />)
    expect(screen.getByText("aletsoincare@gmail.com").closest("a")).toHaveAttribute(
      "href",
      "mailto:aletsoincare@gmail.com",
    )
  })
})

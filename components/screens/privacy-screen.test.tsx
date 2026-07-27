import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { PrivacyScreen } from "./privacy-screen"

const deleteAccount = vi.fn()
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ deleteAccount }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe("PrivacyScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<PrivacyScreen onBack={onBack} />)
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onBack).toHaveBeenCalled()
  })

  it("opens a confirmation dialog before deleting the account", async () => {
    const user = userEvent.setup()
    render(<PrivacyScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /supprimer mon compte/i }))
    expect(await screen.findByText("Supprimer votre compte ?")).toBeInTheDocument()
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it("does not delete the account when the dialog is cancelled", async () => {
    const user = userEvent.setup()
    render(<PrivacyScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /supprimer mon compte/i }))
    await user.click(await screen.findByRole("button", { name: /annuler/i }))
    expect(deleteAccount).not.toHaveBeenCalled()
  })

  it("deletes the account when the deletion is confirmed", async () => {
    deleteAccount.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PrivacyScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /supprimer mon compte/i }))
    await user.click(await screen.findByRole("button", { name: /supprimer définitivement/i }))
    expect(deleteAccount).toHaveBeenCalled()
  })

  it("shows the backend's error message when deletion fails", async () => {
    deleteAccount.mockRejectedValue(new ApiError("Non authentifié", 401))
    const user = userEvent.setup()
    render(<PrivacyScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /supprimer mon compte/i }))
    await user.click(await screen.findByRole("button", { name: /supprimer définitivement/i }))
    expect(await screen.findByText("Non authentifié")).toBeInTheDocument()
  })
})

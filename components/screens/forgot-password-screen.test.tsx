import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { ForgotPasswordScreen } from "./forgot-password-screen"

const forgotPassword = vi.fn()
const resetPassword = vi.fn()
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ forgotPassword, resetPassword }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe("ForgotPasswordScreen — request step", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<ForgotPasswordScreen onBack={onBack} onDone={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /retour/i }))
    expect(onBack).toHaveBeenCalled()
  })

  it("requests a code by email and moves to the reset step", async () => {
    forgotPassword.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ForgotPasswordScreen onBack={vi.fn()} onDone={vi.fn()} />)

    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.click(screen.getByRole("button", { name: /envoyer le code/i }))

    expect(forgotPassword).toHaveBeenCalledWith({ email: "jean@example.com" })
    expect(
      await screen.findByText("Si un compte existe avec ces informations, un code de réinitialisation a été envoyé."),
    ).toBeInTheDocument()
    expect(screen.getByText("Nouveau mot de passe")).toBeInTheDocument()
  })

  it("requests a code by phone when that method is selected", async () => {
    forgotPassword.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ForgotPasswordScreen onBack={vi.fn()} onDone={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: /téléphone/i }))
    await user.type(screen.getByLabelText("Numéro de téléphone"), "+24101020304")
    await user.click(screen.getByRole("button", { name: /envoyer le code/i }))

    expect(forgotPassword).toHaveBeenCalledWith({ phone_number: "+24101020304" })
  })

  it("shows the backend's error message on failure", async () => {
    forgotPassword.mockRejectedValue(new ApiError("Erreur serveur", 500))
    const user = userEvent.setup()
    render(<ForgotPasswordScreen onBack={vi.fn()} onDone={vi.fn()} />)

    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.click(screen.getByRole("button", { name: /envoyer le code/i }))

    expect(await screen.findByText("Erreur serveur")).toBeInTheDocument()
  })
})

describe("ForgotPasswordScreen — reset step navigation", () => {
  async function goToResetStep(user: ReturnType<typeof userEvent.setup>) {
    forgotPassword.mockResolvedValue(undefined)
    render(<ForgotPasswordScreen onBack={vi.fn()} onDone={vi.fn()} />)
    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.click(screen.getByRole("button", { name: /envoyer le code/i }))
    await screen.findByText("Nouveau mot de passe")
  }

  it("can go back to the request step", async () => {
    const user = userEvent.setup()
    await goToResetStep(user)

    // Deux boutons "Retour" coexistent sur cet écran : celui du header (onBack,
    // toujours en premier dans le DOM) et celui qui revient à l'étape précédente.
    const backButtons = screen.getAllByRole("button", { name: /^retour$/i })
    await user.click(backButtons[backButtons.length - 1])
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
  })

  it("disables the reset button until both the code and password are long enough", async () => {
    const user = userEvent.setup()
    await goToResetStep(user)

    const resetButton = screen.getByRole("button", { name: /réinitialiser le mot de passe/i })
    expect(resetButton).toBeDisabled()

    await user.type(screen.getByLabelText("Nouveau mot de passe"), "NewPass1!")
    expect(resetButton).toBeDisabled() // code toujours vide
  })
})

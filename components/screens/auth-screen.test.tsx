import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { AuthScreen } from "./auth-screen"

const loginEmail = vi.fn()
const loginPhone = vi.fn()
const loginGoogle = vi.fn()
const sendCode = vi.fn()
const completeRegistration = vi.fn()

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ loginEmail, loginPhone, loginGoogle, sendCode, completeRegistration }),
}))

const signInWithGoogle = vi.fn()
vi.mock("@/lib/google-auth", () => ({
  signInWithGoogle: () => signInWithGoogle(),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe("AuthScreen — login", () => {
  it("renders the email login form by default", () => {
    render(<AuthScreen />)
    expect(screen.getByLabelText("Email")).toBeInTheDocument()
    expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /se connecter/i })).toBeInTheDocument()
  })

  it("switches to phone method and updates the identifier field", async () => {
    const user = userEvent.setup()
    render(<AuthScreen />)
    await user.click(screen.getByRole("button", { name: /téléphone/i }))
    expect(screen.getByLabelText("Numéro de téléphone")).toBeInTheDocument()
  })

  it("submits email + password to loginEmail", async () => {
    loginEmail.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "secret123")
    await user.click(screen.getByRole("button", { name: /se connecter/i }))

    expect(loginEmail).toHaveBeenCalledWith("jean@example.com", "secret123")
  })

  it("submits phone + password to loginPhone", async () => {
    loginPhone.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole("button", { name: /téléphone/i }))
    await user.type(screen.getByLabelText("Numéro de téléphone"), "+24101020304")
    await user.type(screen.getByLabelText("Mot de passe"), "secret123")
    await user.click(screen.getByRole("button", { name: /se connecter/i }))

    expect(loginPhone).toHaveBeenCalledWith("+24101020304", "secret123")
  })

  it("shows the ApiError message when login fails", async () => {
    loginEmail.mockRejectedValue(new ApiError("Email ou mot de passe incorrect", 401))
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "wrong")
    await user.click(screen.getByRole("button", { name: /se connecter/i }))

    expect(await screen.findByText("Email ou mot de passe incorrect")).toBeInTheDocument()
  })
})

describe("AuthScreen — signup", () => {
  it("sends a verification code by email and moves to the OTP step", async () => {
    sendCode.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole("tab", { name: /inscription/i }))
    await user.type(screen.getByLabelText("Nom"), "Jean Dupont")
    await user.type(screen.getByLabelText("Email"), "jean@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "secret123")
    await user.click(screen.getByRole("button", { name: /créer mon compte/i }))

    expect(sendCode).toHaveBeenCalledWith({ email: "jean@example.com" })
    expect(await screen.findByText("Entrez le code reçu")).toBeInTheDocument()
  })

  it("sends a verification code by phone when that method is selected", async () => {
    sendCode.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole("tab", { name: /inscription/i }))
    await user.click(screen.getByRole("button", { name: /téléphone/i }))
    await user.type(screen.getByLabelText("Nom"), "Jean Dupont")
    await user.type(screen.getByLabelText("Numéro de téléphone"), "+24101020304")
    await user.type(screen.getByLabelText("Mot de passe"), "secret123")
    await user.click(screen.getByRole("button", { name: /créer mon compte/i }))

    expect(sendCode).toHaveBeenCalledWith({ phone_number: "+24101020304" })
  })
})

describe("AuthScreen — Google", () => {
  it("logs in with Google on success", async () => {
    signInWithGoogle.mockResolvedValue("id-token-xyz")
    loginGoogle.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole("button", { name: /continuer avec google/i }))

    expect(signInWithGoogle).toHaveBeenCalled()
    expect(loginGoogle).toHaveBeenCalledWith("id-token-xyz")
  })

  it("shows an error message when Google sign-in fails", async () => {
    signInWithGoogle.mockRejectedValue(new Error("popup closed"))
    const user = userEvent.setup()
    render(<AuthScreen />)

    await user.click(screen.getByRole("button", { name: /continuer avec google/i }))

    expect(await screen.findByText("popup closed")).toBeInTheDocument()
    expect(loginGoogle).not.toHaveBeenCalled()
  })
})

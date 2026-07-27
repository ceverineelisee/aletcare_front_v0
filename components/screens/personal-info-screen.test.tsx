import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { PersonalInfoScreen } from "./personal-info-screen"

const updateProfile = vi.fn()
const changePassword = vi.fn()
let mockUser: { name: string; email: string | null; phone_number: string | null; auth_provider: string } = {
  name: "Jean Dupont",
  email: "jean@example.com",
  phone_number: "+24101020304",
  auth_provider: "email",
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser, updateProfile, changePassword }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockUser = {
    name: "Jean Dupont",
    email: "jean@example.com",
    phone_number: "+24101020304",
    auth_provider: "email",
  }
})

describe("PersonalInfoScreen — profile form", () => {
  it("pre-fills name, and shows disabled email/phone fields", () => {
    render(<PersonalInfoScreen onBack={vi.fn()} />)
    expect(screen.getByLabelText("Nom")).toHaveValue("Jean Dupont")
    expect(screen.getByLabelText("Email")).toHaveValue("jean@example.com")
    expect(screen.getByLabelText("Email")).toBeDisabled()
    expect(screen.getByLabelText("Téléphone")).toHaveValue("+24101020304")
    expect(screen.getByLabelText("Téléphone")).toBeDisabled()
  })

  it("updates the name and shows a success message", async () => {
    updateProfile.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonalInfoScreen onBack={vi.fn()} />)

    await user.clear(screen.getByLabelText("Nom"))
    await user.type(screen.getByLabelText("Nom"), "Nouveau Nom")
    await user.click(screen.getByRole("button", { name: /^enregistrer$/i }))

    expect(updateProfile).toHaveBeenCalledWith({ name: "Nouveau Nom" })
    expect(await screen.findByText("Profil mis à jour.")).toBeInTheDocument()
  })

  it("shows the backend's error message on failure", async () => {
    updateProfile.mockRejectedValue(new ApiError("Une erreur est survenue", 400))
    const user = userEvent.setup()
    render(<PersonalInfoScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /^enregistrer$/i }))
    expect(await screen.findByText("Une erreur est survenue")).toBeInTheDocument()
  })
})

describe("PersonalInfoScreen — password section", () => {
  it("hides the password form for Google-linked accounts", () => {
    mockUser = { ...mockUser, auth_provider: "google" }
    render(<PersonalInfoScreen onBack={vi.fn()} />)
    expect(screen.queryByText("Changer le mot de passe")).not.toBeInTheDocument()
  })

  it("shows the password form for email accounts and submits it", async () => {
    changePassword.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<PersonalInfoScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Mot de passe actuel"), "OldPass1!")
    await user.type(screen.getByLabelText("Nouveau mot de passe"), "NewPass1!")
    await user.click(screen.getByRole("button", { name: /changer le mot de passe/i }))

    expect(changePassword).toHaveBeenCalledWith("OldPass1!", "NewPass1!")
    expect(await screen.findByText("Mot de passe modifié avec succès.")).toBeInTheDocument()
  })

  it("shows an error message when the password change fails", async () => {
    changePassword.mockRejectedValue(new ApiError("Mot de passe actuel incorrect", 400))
    const user = userEvent.setup()
    render(<PersonalInfoScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Mot de passe actuel"), "wrong")
    await user.type(screen.getByLabelText("Nouveau mot de passe"), "NewPass1!")
    await user.click(screen.getByRole("button", { name: /changer le mot de passe/i }))

    expect(await screen.findByText("Mot de passe actuel incorrect")).toBeInTheDocument()
  })
})

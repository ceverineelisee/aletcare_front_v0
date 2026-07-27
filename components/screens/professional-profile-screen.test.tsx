import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { ProfessionalProfileScreen } from "./professional-profile-screen"

const updateProfile = vi.fn()
let mockUser = {
  bio: "",
  specialty: "",
  workplace: "",
  city: "",
  languages: [] as string[],
  years_of_experience: null as number | null,
  consultation_price: null as number | null,
  offers_video_consultation: false,
  offers_phone_consultation: false,
  offers_in_person_consultation: false,
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser, updateProfile }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockUser = {
    bio: "",
    specialty: "",
    workplace: "",
    city: "",
    languages: [],
    years_of_experience: null,
    consultation_price: null,
    offers_video_consultation: false,
    offers_phone_consultation: false,
    offers_in_person_consultation: false,
  }
})

describe("ProfessionalProfileScreen — pre-fill", () => {
  it("joins existing languages with a comma", () => {
    mockUser = { ...mockUser, languages: ["Français", "Anglais"] }
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)
    expect(screen.getByLabelText("Langues parlées")).toHaveValue("Français, Anglais")
  })

  it("pre-fills numeric fields as strings", () => {
    mockUser = { ...mockUser, years_of_experience: 5, consultation_price: 15000 }
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)
    expect(screen.getByLabelText("Années d'expérience")).toHaveValue(5)
    expect(screen.getByLabelText("Prix (FCFA)")).toHaveValue(15000)
  })
})

describe("ProfessionalProfileScreen — submit payload transformation", () => {
  it("splits, trims and filters the languages field into an array", async () => {
    updateProfile.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Langues parlées"), "Français,  Anglais ,")
    await user.click(screen.getByRole("button", { name: /enregistrer/i }))

    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ languages: ["Français", "Anglais"] }),
    )
  })

  it("converts numeric fields to numbers, or null when empty", async () => {
    updateProfile.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Années d'expérience"), "7")
    await user.click(screen.getByRole("button", { name: /enregistrer/i }))

    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ years_of_experience: 7, consultation_price: null }),
    )
  })

  it("submits the three consultation-type switches", async () => {
    updateProfile.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)

    await user.click(screen.getByText("Vidéo").closest("div")!.querySelector("button[role='switch']")!)
    await user.click(screen.getByRole("button", { name: /enregistrer/i }))

    expect(updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        offers_video_consultation: true,
        offers_phone_consultation: false,
        offers_in_person_consultation: false,
      }),
    )
  })

  it("shows a success message after saving", async () => {
    updateProfile.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /enregistrer/i }))
    expect(await screen.findByText("Profil professionnel mis à jour.")).toBeInTheDocument()
  })

  it("shows the backend's error message on failure", async () => {
    updateProfile.mockRejectedValue(new ApiError("Une erreur est survenue", 400))
    const user = userEvent.setup()
    render(<ProfessionalProfileScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /enregistrer/i }))
    expect(await screen.findByText("Une erreur est survenue")).toBeInTheDocument()
  })
})

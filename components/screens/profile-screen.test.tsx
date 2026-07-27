import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { User } from "@/lib/api"
import { ProfileScreen } from "./profile-screen"

const setTheme = vi.fn()
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", setTheme }),
}))

const logout = vi.fn()
let mockUser: User | null = null
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ user: mockUser, logout }),
}))

vi.mock("./personal-info-screen", () => ({
  PersonalInfoScreen: () => <div data-testid="personal-info-screen" />,
}))
vi.mock("./professional-profile-screen", () => ({
  ProfessionalProfileScreen: () => <div data-testid="professional-profile-screen" />,
}))
vi.mock("./privacy-screen", () => ({ PrivacyScreen: () => <div data-testid="privacy-screen" /> }))
vi.mock("./language-screen", () => ({ LanguageScreen: () => <div data-testid="language-screen" /> }))
vi.mock("./help-support-screen", () => ({ HelpSupportScreen: () => <div data-testid="help-support-screen" /> }))

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "1",
    email: "jean@example.com",
    phone_number: null,
    name: "Jean Dupont",
    role: "user",
    specialty: "",
    bio: "",
    avatar: null,
    is_approved: true,
    email_verified: true,
    phone_verified: false,
    auth_provider: "email",
    workplace: "",
    city: "",
    languages: [],
    years_of_experience: null,
    consultation_price: null,
    offers_video_consultation: false,
    offers_phone_consultation: false,
    offers_in_person_consultation: false,
    sessions_count: 0,
    active_days_count: 0,
    current_streak: 0,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockUser = makeUser()
})

describe("ProfileScreen — identity card", () => {
  it("shows the display name, email and initials", () => {
    mockUser = makeUser({ name: "Jean Dupont", email: "jean@example.com" })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText("Jean Dupont")).toBeInTheDocument()
    expect(screen.getByText("jean@example.com")).toBeInTheDocument()
    expect(screen.getByText("JD")).toBeInTheDocument()
  })

  it("labels a Google-linked account", () => {
    mockUser = makeUser({ auth_provider: "google" })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText("Connecté via Google")).toBeInTheDocument()
  })
})

describe("ProfileScreen — real stats", () => {
  it("renders sessions_count and active_days_count as-is", () => {
    mockUser = makeUser({ sessions_count: 12, active_days_count: 28, current_streak: 0 })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText("12")).toBeInTheDocument()
    expect(screen.getByText("28")).toBeInTheDocument()
  })

  it("shows the fire emoji only when the streak is positive", () => {
    mockUser = makeUser({ current_streak: 7 })
    const { rerender } = render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText("🔥 7")).toBeInTheDocument()

    mockUser = makeUser({ current_streak: 0 })
    rerender(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.queryByText(/🔥/)).not.toBeInTheDocument()
  })
})

describe("ProfileScreen — psychologist-specific UI", () => {
  it("shows the pending-validation banner for an unapproved psychologist", () => {
    mockUser = makeUser({ role: "psychologue", is_approved: false })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText(/en attente de validation/i)).toBeInTheDocument()
  })

  it("hides the banner once the psychologist is approved", () => {
    mockUser = makeUser({ role: "psychologue", is_approved: true })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.queryByText(/en attente de validation/i)).not.toBeInTheDocument()
  })

  it("shows 'Profil professionnel' only for psychologists", () => {
    mockUser = makeUser({ role: "user" })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.queryByText("Profil professionnel")).not.toBeInTheDocument()

    mockUser = makeUser({ role: "psychologue" })
    render(<ProfileScreen onBack={vi.fn()} />)
    expect(screen.getByText("Profil professionnel")).toBeInTheDocument()
  })
})

describe("ProfileScreen — navigation and actions", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<ProfileScreen onBack={onBack} />)
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onBack).toHaveBeenCalled()
  })

  it("navigates to the personal info section on click", async () => {
    const user = userEvent.setup()
    render(<ProfileScreen onBack={vi.fn()} />)
    await user.click(screen.getByText("Informations personnelles"))
    expect(screen.getByTestId("personal-info-screen")).toBeInTheDocument()
  })

  it("logs out when the logout button is clicked", async () => {
    const user = userEvent.setup()
    render(<ProfileScreen onBack={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: /se déconnecter/i }))
    expect(logout).toHaveBeenCalled()
  })

  it("toggles dark mode via the switch", async () => {
    const user = userEvent.setup()
    render(<ProfileScreen onBack={vi.fn()} />)
    const darkModeRow = screen.getByText("Mode sombre").closest("div.flex.items-center.justify-between")
    const switchEl = darkModeRow?.querySelector("button[role='switch']")
    expect(switchEl).toBeTruthy()
    await user.click(switchEl as Element)
    expect(setTheme).toHaveBeenCalledWith("dark")
  })
})

import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { AletcareApp } from "./aletcare-app"

let mockAuthState: { user: { name: string } | null; isAuthenticated: boolean; isLoading: boolean } = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
}
vi.mock("@/lib/auth-context", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  useAuth: () => mockAuthState,
}))

vi.mock("./screens/onboarding-screen", () => ({
  OnboardingScreen: ({ onComplete }: { onComplete: () => void }) => (
    <button onClick={onComplete}>Terminer l'onboarding</button>
  ),
}))
vi.mock("./screens/auth-screen", () => ({
  AuthScreen: () => <div data-testid="auth-screen" />,
}))
vi.mock("./screens/home-screen", () => ({
  HomeScreen: ({
    onNavigate,
    onSelectMood,
    userName,
  }: {
    onNavigate: (s: string) => void
    onSelectMood: (mood: string) => void
    userName?: string
  }) => (
    <div data-testid="home-screen">
      <span>{userName ?? "sans nom"}</span>
      <button onClick={() => onNavigate("emergency")}>Aller à urgence</button>
      <button onClick={() => onNavigate("profile")}>Aller au profil</button>
      <button onClick={() => onNavigate("ai-assistant")}>Aller à l'assistant</button>
      <button onClick={() => onSelectMood("😔")}>Sélectionner une humeur triste</button>
    </div>
  ),
}))
vi.mock("./screens/mood-screen", () => ({
  MoodScreen: ({ mood, onBack }: { mood: string; onBack: () => void }) => (
    <div data-testid="mood-screen">
      <span>humeur sélectionnée : {mood}</span>
      <button onClick={onBack}>Retour à l'accueil</button>
    </div>
  ),
}))
vi.mock("./screens/wellness-screen", () => ({ WellnessScreen: () => <div data-testid="wellness-screen" /> }))
vi.mock("./screens/resources-screen", () => ({ ResourcesScreen: () => <div data-testid="resources-screen" /> }))
vi.mock("./screens/profile-screen", () => ({
  ProfileScreen: ({ onBack }: { onBack: () => void }) => (
    <div data-testid="profile-screen">
      <button onClick={onBack}>Retour à l'accueil</button>
    </div>
  ),
}))
vi.mock("./screens/appointments-screen", () => ({
  AppointmentsScreen: () => <div data-testid="appointments-screen" />,
}))
vi.mock("./screens/specialists-screen", () => ({
  SpecialistsScreen: ({ initialSearchQuery }: { initialSearchQuery?: string }) => (
    <div data-testid="specialists-screen">recherche initiale : {initialSearchQuery ?? "aucune"}</div>
  ),
}))
vi.mock("./screens/emergency-screen", () => ({
  EmergencyScreen: () => <div data-testid="emergency-screen" />,
}))
vi.mock("./screens/ai-assistant-screen", () => ({
  AIAssistantScreen: ({ onNavigateToSpecialists }: { onNavigateToSpecialists: (q?: string) => void }) => (
    <button onClick={() => onNavigateToSpecialists("Anxiété")}>Voir les psychologues pour Anxiété</button>
  ),
}))
vi.mock("./screens/help-support-screen", () => ({
  HelpSupportScreen: () => <div data-testid="help-support-screen" />,
}))

async function dismissOnboarding(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: /terminer l'onboarding/i }))
}

beforeEach(() => {
  vi.clearAllMocks()
  mockAuthState = { user: null, isAuthenticated: false, isLoading: false }
})

describe("AletcareApp — onboarding and auth gating", () => {
  it("shows onboarding first, regardless of auth state", () => {
    mockAuthState = { user: { name: "Jean" }, isAuthenticated: true, isLoading: false }
    render(<AletcareApp />)
    expect(screen.getByRole("button", { name: /terminer l'onboarding/i })).toBeInTheDocument()
  })

  it("shows a loading spinner after onboarding while auth is still resolving", async () => {
    mockAuthState = { user: null, isAuthenticated: false, isLoading: true }
    const user = userEvent.setup()
    const { container } = render(<AletcareApp />)
    await dismissOnboarding(user)
    expect(container.querySelector(".animate-spin")).toBeInTheDocument()
  })

  it("shows the auth screen once onboarding is done and the user is not authenticated", async () => {
    const user = userEvent.setup()
    render(<AletcareApp />)
    await dismissOnboarding(user)
    expect(screen.getByTestId("auth-screen")).toBeInTheDocument()
  })

  it("shows the home screen with bottom navigation once authenticated", async () => {
    mockAuthState = { user: { name: "Jean" }, isAuthenticated: true, isLoading: false }
    const user = userEvent.setup()
    render(<AletcareApp />)
    await dismissOnboarding(user)

    expect(screen.getByTestId("home-screen")).toBeInTheDocument()
    expect(screen.getByText("Jean")).toBeInTheDocument()
    expect(screen.getByText("Accueil")).toBeInTheDocument() // item de BottomNavigation
  })
})

describe("AletcareApp — screen navigation", () => {
  async function renderAuthenticated(user: ReturnType<typeof userEvent.setup>) {
    mockAuthState = { user: { name: "Jean" }, isAuthenticated: true, isLoading: false }
    render(<AletcareApp />)
    await dismissOnboarding(user)
  }

  it("hides the bottom navigation on a non-main screen (emergency)", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Aller à urgence"))
    expect(screen.getByTestId("emergency-screen")).toBeInTheDocument()
    expect(screen.queryByText("Accueil")).not.toBeInTheDocument()
  })

  it("keeps the bottom navigation visible on a main screen (profile)", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Aller au profil"))
    expect(screen.getByTestId("profile-screen")).toBeInTheDocument()
    expect(screen.getByText("Accueil")).toBeInTheDocument()
  })

  it("returns to home when a screen's onBack is triggered", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Aller au profil"))
    await user.click(screen.getByText("Retour à l'accueil"))
    expect(screen.getByTestId("home-screen")).toBeInTheDocument()
  })

  it("forwards the suggested specialty as a search query when navigating from the AI assistant", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Aller à l'assistant"))
    await user.click(screen.getByText("Voir les psychologues pour Anxiété"))

    expect(screen.getByTestId("specialists-screen")).toHaveTextContent("recherche initiale : Anxiété")
  })

  it("forwards the selected mood when navigating from a home screen mood emoji", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Sélectionner une humeur triste"))

    expect(screen.getByTestId("mood-screen")).toHaveTextContent("humeur sélectionnée : 😔")
    expect(screen.queryByText("Accueil")).not.toBeInTheDocument()
  })

  it("returns to home when the mood screen's onBack is triggered", async () => {
    const user = userEvent.setup()
    await renderAuthenticated(user)

    await user.click(screen.getByText("Sélectionner une humeur triste"))
    await user.click(screen.getByText("Retour à l'accueil"))
    expect(screen.getByTestId("home-screen")).toBeInTheDocument()
  })
})

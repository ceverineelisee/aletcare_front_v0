import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { WellnessExercise } from "@/lib/api"
import { WellnessScreen } from "./wellness-screen"

let mockAuth: { user: { role: string; is_approved?: boolean } | null; accessToken: string | null } = {
  user: { role: "user" },
  accessToken: "token-1",
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => mockAuth,
}))

const { listWellnessExercises } = vi.hoisted(() => ({ listWellnessExercises: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listWellnessExercises }
})

vi.mock("./publish-wellness-screen", () => ({
  PublishWellnessScreen: () => <div data-testid="publish-wellness-screen" />,
}))

function makeExercise(overrides: Partial<WellnessExercise> = {}): WellnessExercise {
  return {
    id: "ex-1",
    author: { id: "psy-1", name: "Dr Psy", avatar: null, specialty: "Anxiété", is_approved: true },
    title: "Respiration guidée",
    description: "Un exercice simple",
    category: "breathing",
    duration_minutes: 5,
    instructions: "Respirez profondément",
    cover_image: null,
    audio_file: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockAuth = { user: { role: "user" }, accessToken: "token-1" }
})

describe("WellnessScreen — publish permission", () => {
  it("shows the publish button for an admin", async () => {
    mockAuth = { user: { role: "admin" }, accessToken: "token-1" }
    listWellnessExercises.mockResolvedValue([])
    render(<WellnessScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Aucun exercice publié pour le moment")).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(2) // retour + publier
  })

  it("shows the publish button for an approved psychologist", async () => {
    mockAuth = { user: { role: "psychologue", is_approved: true }, accessToken: "token-1" }
    listWellnessExercises.mockResolvedValue([])
    render(<WellnessScreen onBack={vi.fn()} />)
    await screen.findByText("Aucun exercice publié pour le moment")
    expect(screen.getAllByRole("button")).toHaveLength(2)
  })

  it("hides the publish button for an unapproved psychologist", async () => {
    mockAuth = { user: { role: "psychologue", is_approved: false }, accessToken: "token-1" }
    listWellnessExercises.mockResolvedValue([])
    render(<WellnessScreen onBack={vi.fn()} />)
    await screen.findByText("Aucun exercice publié pour le moment")
    expect(screen.getAllByRole("button")).toHaveLength(1) // seulement retour
  })

  it("hides the publish button for a patient", async () => {
    listWellnessExercises.mockResolvedValue([])
    render(<WellnessScreen onBack={vi.fn()} />)
    await screen.findByText("Aucun exercice publié pour le moment")
    expect(screen.getAllByRole("button")).toHaveLength(1)
  })
})

describe("WellnessScreen — list and details", () => {
  it("renders exercises with category and duration", async () => {
    listWellnessExercises.mockResolvedValue([makeExercise()])
    render(<WellnessScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Respiration guidée")).toBeInTheDocument()
    expect(screen.getByText("Respiration")).toBeInTheDocument()
    expect(screen.getByText("5 min")).toBeInTheDocument()
  })

  it("expands an exercise to show its instructions", async () => {
    listWellnessExercises.mockResolvedValue([makeExercise()])
    const user = userEvent.setup()
    render(<WellnessScreen onBack={vi.fn()} />)

    await user.click(await screen.findByText("Respiration guidée"))
    expect(screen.getByText("Respirez profondément")).toBeInTheDocument()
  })

  it("shows an error message when loading fails", async () => {
    listWellnessExercises.mockRejectedValue(new Error("network error"))
    render(<WellnessScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger les exercices")).toBeInTheDocument()
  })

  it("opens the publish screen when the add button is clicked", async () => {
    mockAuth = { user: { role: "admin" }, accessToken: "token-1" }
    listWellnessExercises.mockResolvedValue([])
    const user = userEvent.setup()
    render(<WellnessScreen onBack={vi.fn()} />)
    await screen.findByText("Aucun exercice publié pour le moment")

    const buttons = screen.getAllByRole("button")
    await user.click(buttons[1])
    expect(screen.getByTestId("publish-wellness-screen")).toBeInTheDocument()
  })
})

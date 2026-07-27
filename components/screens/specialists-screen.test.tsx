import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Expert } from "@/lib/api"
import { SpecialistsScreen } from "./specialists-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { listExperts } = vi.hoisted(() => ({ listExperts: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listExperts }
})

vi.mock("./book-appointment-screen", () => ({
  BookAppointmentScreen: ({ expert }: { expert: Expert }) => (
    <div data-testid="book-appointment-screen">{expert.name}</div>
  ),
}))

function daysFromToday(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

function makeExpert(overrides: Partial<Expert> = {}): Expert {
  return {
    id: "psy-1",
    name: "Dr Guilaine",
    avatar: null,
    specialty: "Anxiété",
    bio: "",
    rating_average: null,
    rating_count: 0,
    next_available_slot: null,
    workplace: "",
    city: "",
    languages: [],
    years_of_experience: null,
    consultation_price: null,
    offers_video_consultation: true,
    offers_phone_consultation: false,
    offers_in_person_consultation: false,
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("SpecialistsScreen — list", () => {
  it("pre-fills the search input from initialSearchQuery", async () => {
    listExperts.mockResolvedValue([])
    render(<SpecialistsScreen onBack={vi.fn()} initialSearchQuery="Guilaine" />)
    expect(await screen.findByDisplayValue("Guilaine")).toBeInTheDocument()
  })

  it("shows the singular/plural count of specialists", async () => {
    listExperts.mockResolvedValue([makeExpert()])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("1 spécialiste disponible")).toBeInTheDocument()
  })

  it("shows the plural count with more than one specialist", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ id: "1", name: "Dr A" }),
      makeExpert({ id: "2", name: "Dr B" }),
    ])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("2 spécialistes disponibles")).toBeInTheDocument()
  })

  it("shows the empty state", async () => {
    listExperts.mockResolvedValue([])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Aucun spécialiste trouvé")).toBeInTheDocument()
  })

  it("shows an error message when loading fails", async () => {
    listExperts.mockRejectedValue(new Error("network error"))
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger les experts")).toBeInTheDocument()
  })

  it("filters by search query across name and specialty", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ id: "1", name: "Dr Guilaine", specialty: "Anxiété" }),
      makeExpert({ id: "2", name: "Dr Autre", specialty: "Stress" }),
    ])
    const user = userEvent.setup()
    render(<SpecialistsScreen onBack={vi.fn()} />)
    await screen.findByText("Dr Guilaine")

    await user.type(screen.getByPlaceholderText(/rechercher un spécialiste/i), "stress")
    expect(screen.queryByText("Dr Guilaine")).not.toBeInTheDocument()
    expect(screen.getByText("Dr Autre")).toBeInTheDocument()
  })

  it("filters by specialty tab", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ id: "1", name: "Dr Guilaine", specialty: "Anxiété" }),
      makeExpert({ id: "2", name: "Dr Autre", specialty: "Stress" }),
    ])
    const user = userEvent.setup()
    render(<SpecialistsScreen onBack={vi.fn()} />)
    await screen.findByText("Dr Guilaine")

    await user.click(screen.getByRole("button", { name: "Stress" }))
    expect(screen.queryByText("Dr Guilaine")).not.toBeInTheDocument()
    expect(screen.getByText("Dr Autre")).toBeInTheDocument()
  })
})

describe("SpecialistsScreen — ratings", () => {
  it("shows the average rating and review count when available", async () => {
    listExperts.mockResolvedValue([makeExpert({ rating_average: 4.5, rating_count: 12 })])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("4.5")).toBeInTheDocument()
    expect(screen.getByText("(12 avis)")).toBeInTheDocument()
  })

  it("shows a fallback message when there are no reviews yet", async () => {
    listExperts.mockResolvedValue([makeExpert({ rating_average: null })])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Aucun avis pour le moment")).toBeInTheDocument()
  })
})

describe("SpecialistsScreen — availability and booking", () => {
  it("shows 'Aucun créneau disponible' and disables booking without a slot", async () => {
    listExperts.mockResolvedValue([makeExpert({ next_available_slot: null })])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    await screen.findByText("Dr Guilaine")
    expect(screen.getAllByText("Aucun créneau disponible")).toHaveLength(2) // ligne dispo + bouton
    expect(screen.getByRole("button", { name: /aucun créneau disponible/i })).toBeDisabled()
  })

  it("shows 'aujourd'hui' for a slot today", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ next_available_slot: { date: daysFromToday(0), start_time: "14:00:00" } }),
    ])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Disponible aujourd'hui, 14:00")).toBeInTheDocument()
  })

  it("shows 'demain' for a slot tomorrow", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ next_available_slot: { date: daysFromToday(1), start_time: "09:30:00" } }),
    ])
    render(<SpecialistsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Disponible demain, 09:30")).toBeInTheDocument()
  })

  it("opens the booking screen when a slot is available", async () => {
    listExperts.mockResolvedValue([
      makeExpert({ next_available_slot: { date: daysFromToday(0), start_time: "14:00:00" } }),
    ])
    const user = userEvent.setup()
    render(<SpecialistsScreen onBack={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /prendre rendez-vous/i }))
    expect(screen.getByTestId("book-appointment-screen")).toBeInTheDocument()
  })
})

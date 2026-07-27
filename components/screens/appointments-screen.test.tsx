import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Appointment } from "@/lib/api"
import { AppointmentsScreen } from "./appointments-screen"

function daysFromToday(offset: number) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

const FUTURE_DATE = daysFromToday(5)
const PAST_DATE = daysFromToday(-5)

let mockAuth: { user: { role: string } | null; accessToken: string | null } = {
  user: { role: "user" },
  accessToken: "token-1",
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => mockAuth,
}))

const { listMyAppointments, cancelAppointment, deleteAvailability } = vi.hoisted(() => ({
  listMyAppointments: vi.fn(),
  cancelAppointment: vi.fn(),
  deleteAvailability: vi.fn(),
}))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listMyAppointments, cancelAppointment, deleteAvailability }
})

vi.mock("./add-availability-screen", () => ({
  AddAvailabilityScreen: () => <div data-testid="add-availability-screen" />,
}))

function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: "apt-1",
    psychologist: { id: "psy-1", name: "Dr Psy", avatar: null, specialty: "Anxiété" },
    patient: { id: "patient-1", name: "Jean Patient", avatar: null, specialty: "" },
    date: FUTURE_DATE,
    start_time: "10:00:00",
    end_time: "11:00:00",
    consultation_type: "video",
    status: "booked",
    notes: "",
    created_at: "2026-06-01T00:00:00Z",
    updated_at: "2026-06-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockAuth = { user: { role: "user" }, accessToken: "token-1" }
})

describe("AppointmentsScreen — role-based UI", () => {
  it("shows the add-slot button only for psychologists", async () => {
    listMyAppointments.mockResolvedValue([])
    mockAuth = { user: { role: "psychologue" }, accessToken: "token-1" }
    render(<AppointmentsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Aucun rendez-vous à venir")).toBeInTheDocument()
    // bouton retour + bouton d'ajout + 2 onglets
    expect(screen.getAllByRole("button")).toHaveLength(4)
  })

  it("hides the add-slot button for patients", async () => {
    listMyAppointments.mockResolvedValue([])
    render(<AppointmentsScreen onBack={vi.fn()} />)
    await screen.findByText("Aucun rendez-vous à venir")
    // bouton retour + 2 onglets, pas de bouton d'ajout
    expect(screen.getAllByRole("button")).toHaveLength(3)
  })
})

describe("AppointmentsScreen — upcoming/past split", () => {
  it("shows future non-cancelled appointments in the upcoming tab", async () => {
    listMyAppointments.mockResolvedValue([
      makeAppointment({ id: "future", date: FUTURE_DATE }),
      makeAppointment({ id: "past", date: PAST_DATE }),
      makeAppointment({ id: "cancelled-future", date: FUTURE_DATE, status: "cancelled" }),
    ])
    render(<AppointmentsScreen onBack={vi.fn()} />)

    await waitFor(() => expect(listMyAppointments).toHaveBeenCalledWith("token-1"))
    expect(await screen.findAllByText("Dr Psy")).toHaveLength(1)
  })

  it("moves past and cancelled appointments to the 'Passés' tab", async () => {
    listMyAppointments.mockResolvedValue([
      makeAppointment({ id: "past", date: PAST_DATE }),
      makeAppointment({ id: "cancelled-future", date: FUTURE_DATE, status: "cancelled" }),
    ])
    const user = userEvent.setup()
    render(<AppointmentsScreen onBack={vi.fn()} />)

    expect(await screen.findByText("Aucun rendez-vous à venir")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /passés/i }))
    expect(screen.getAllByText("Dr Psy")).toHaveLength(2)
  })
})

describe("AppointmentsScreen — patient actions", () => {
  it("cancels a booked appointment", async () => {
    listMyAppointments.mockResolvedValue([makeAppointment({ id: "apt-1", status: "booked" })])
    cancelAppointment.mockResolvedValue(makeAppointment({ status: "cancelled" }))
    const user = userEvent.setup()
    render(<AppointmentsScreen onBack={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /annuler/i }))
    expect(cancelAppointment).toHaveBeenCalledWith("token-1", "apt-1")
    await waitFor(() => expect(listMyAppointments).toHaveBeenCalledTimes(2))
  })

  it("shows an error message when cancellation fails", async () => {
    listMyAppointments.mockResolvedValue([makeAppointment({ id: "apt-1", status: "booked" })])
    cancelAppointment.mockRejectedValue(new Error("network error"))
    const user = userEvent.setup()
    render(<AppointmentsScreen onBack={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /annuler/i }))
    expect(await screen.findByText("Impossible d'annuler ce rendez-vous")).toBeInTheDocument()
  })
})

describe("AppointmentsScreen — psychologist actions", () => {
  it("deletes an available slot", async () => {
    mockAuth = { user: { role: "psychologue" }, accessToken: "token-1" }
    listMyAppointments.mockResolvedValue([
      makeAppointment({ id: "slot-1", status: "available", patient: null }),
    ])
    deleteAvailability.mockResolvedValue(null)
    const user = userEvent.setup()
    render(<AppointmentsScreen onBack={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /supprimer le créneau/i }))
    expect(deleteAvailability).toHaveBeenCalledWith("token-1", "slot-1")
    await waitFor(() => expect(listMyAppointments).toHaveBeenCalledTimes(2))
  })

  it("shows 'Créneau disponible' instead of a person's name for available slots", async () => {
    mockAuth = { user: { role: "psychologue" }, accessToken: "token-1" }
    listMyAppointments.mockResolvedValue([
      makeAppointment({ id: "slot-1", status: "available", patient: null }),
    ])
    render(<AppointmentsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Créneau disponible")).toBeInTheDocument()
  })
})

describe("AppointmentsScreen — loading and error states", () => {
  it("shows an error message when loading fails", async () => {
    listMyAppointments.mockRejectedValue(new Error("network error"))
    render(<AppointmentsScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger les rendez-vous")).toBeInTheDocument()
  })
})

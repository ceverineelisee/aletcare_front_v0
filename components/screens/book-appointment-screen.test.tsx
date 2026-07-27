import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import type { Appointment, Expert } from "@/lib/api"
import { BookAppointmentScreen } from "./book-appointment-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { listAvailability, bookAppointment } = vi.hoisted(() => ({
  listAvailability: vi.fn(),
  bookAppointment: vi.fn(),
}))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listAvailability, bookAppointment }
})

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

function makeSlot(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: "slot-1",
    psychologist: { id: "psy-1", name: "Dr Guilaine", avatar: null, specialty: "Anxiété" },
    patient: null,
    date: "2026-06-20",
    start_time: "10:00:00",
    end_time: "11:00:00",
    consultation_type: "video",
    status: "available",
    notes: "",
    created_at: "2026-06-01T00:00:00Z",
    updated_at: "2026-06-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("BookAppointmentScreen — slots", () => {
  it("loads slots for the given expert", async () => {
    listAvailability.mockResolvedValue([makeSlot()])
    render(<BookAppointmentScreen expert={makeExpert()} onBack={vi.fn()} onBooked={vi.fn()} />)
    await screen.findByText("10:00")
    expect(listAvailability).toHaveBeenCalledWith("token-1", "psy-1")
  })

  it("shows the empty state", async () => {
    listAvailability.mockResolvedValue([])
    render(<BookAppointmentScreen expert={makeExpert()} onBack={vi.fn()} onBooked={vi.fn()} />)
    expect(await screen.findByText("Aucun créneau disponible pour le moment")).toBeInTheDocument()
  })

  it("shows an error message when loading fails", async () => {
    listAvailability.mockRejectedValue(new Error("network error"))
    render(<BookAppointmentScreen expert={makeExpert()} onBack={vi.fn()} onBooked={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger les créneaux")).toBeInTheDocument()
  })
})

describe("BookAppointmentScreen — booking", () => {
  it("books a slot and shows the confirmation screen", async () => {
    listAvailability.mockResolvedValue([makeSlot()])
    bookAppointment.mockResolvedValue(makeSlot({ status: "booked" }))
    const user = userEvent.setup()
    render(<BookAppointmentScreen expert={makeExpert({ name: "Dr Guilaine" })} onBack={vi.fn()} onBooked={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /réserver/i }))
    expect(bookAppointment).toHaveBeenCalledWith("token-1", "slot-1")
    expect(await screen.findByText("Rendez-vous confirmé")).toBeInTheDocument()
    expect(screen.getByText(/votre rendez-vous avec dr guilaine est réservé/i)).toBeInTheDocument()
  })

  it("calls onBooked from the confirmation screen", async () => {
    listAvailability.mockResolvedValue([makeSlot()])
    bookAppointment.mockResolvedValue(makeSlot({ status: "booked" }))
    const onBooked = vi.fn()
    const user = userEvent.setup()
    render(<BookAppointmentScreen expert={makeExpert()} onBack={vi.fn()} onBooked={onBooked} />)

    await user.click(await screen.findByRole("button", { name: /réserver/i }))
    await user.click(await screen.findByRole("button", { name: /voir mes rendez-vous/i }))
    expect(onBooked).toHaveBeenCalled()
  })

  it("shows an error message and stays on the list when booking fails", async () => {
    listAvailability.mockResolvedValue([makeSlot()])
    bookAppointment.mockRejectedValue(new ApiError("Ce créneau n'est plus disponible", 400))
    const user = userEvent.setup()
    render(<BookAppointmentScreen expert={makeExpert()} onBack={vi.fn()} onBooked={vi.fn()} />)

    await user.click(await screen.findByRole("button", { name: /réserver/i }))
    expect(await screen.findByText("Ce créneau n'est plus disponible")).toBeInTheDocument()
    expect(screen.queryByText("Rendez-vous confirmé")).not.toBeInTheDocument()
  })
})

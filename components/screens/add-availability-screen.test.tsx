import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { AddAvailabilityScreen } from "./add-availability-screen"

let mockAuth: {
  user: {
    offers_video_consultation: boolean
    offers_phone_consultation: boolean
    offers_in_person_consultation: boolean
  } | null
  accessToken: string | null
} = {
  user: { offers_video_consultation: true, offers_phone_consultation: true, offers_in_person_consultation: false },
  accessToken: "token-1",
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => mockAuth,
}))

const { createAvailability } = vi.hoisted(() => ({ createAvailability: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, createAvailability }
})

beforeEach(() => {
  vi.clearAllMocks()
  mockAuth = {
    user: { offers_video_consultation: true, offers_phone_consultation: true, offers_in_person_consultation: false },
    accessToken: "token-1",
  }
})

describe("AddAvailabilityScreen — no consultation type configured", () => {
  it("shows a warning instead of the form when no consultation type is enabled", () => {
    mockAuth = {
      user: { offers_video_consultation: false, offers_phone_consultation: false, offers_in_person_consultation: false },
      accessToken: "token-1",
    }
    render(<AddAvailabilityScreen onBack={vi.fn()} onCreated={vi.fn()} />)
    expect(screen.getByText(/vous n'avez activé aucun type de consultation/i)).toBeInTheDocument()
    expect(screen.queryByLabelText("Date")).not.toBeInTheDocument()
  })
})

describe("AddAvailabilityScreen — form", () => {
  it("only shows the enabled consultation type options", () => {
    render(<AddAvailabilityScreen onBack={vi.fn()} onCreated={vi.fn()} />)
    expect(screen.getByRole("button", { name: "Vidéo" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Téléphone" })).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Présentiel" })).not.toBeInTheDocument()
  })

  it("creates the slot with the default (first) consultation type", async () => {
    createAvailability.mockResolvedValue({})
    const onCreated = vi.fn()
    const user = userEvent.setup()
    render(<AddAvailabilityScreen onBack={vi.fn()} onCreated={onCreated} />)

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-06-20" } })
    fireEvent.change(screen.getByLabelText("Début"), { target: { value: "09:00" } })
    fireEvent.change(screen.getByLabelText("Fin"), { target: { value: "10:00" } })
    await user.click(screen.getByRole("button", { name: /créer le créneau/i }))

    expect(createAvailability).toHaveBeenCalledWith("token-1", {
      date: "2026-06-20",
      start_time: "09:00",
      end_time: "10:00",
      consultation_type: "video",
    })
    expect(onCreated).toHaveBeenCalled()
  })

  it("creates the slot with a manually selected consultation type", async () => {
    createAvailability.mockResolvedValue({})
    const user = userEvent.setup()
    render(<AddAvailabilityScreen onBack={vi.fn()} onCreated={vi.fn()} />)

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-06-20" } })
    fireEvent.change(screen.getByLabelText("Début"), { target: { value: "09:00" } })
    fireEvent.change(screen.getByLabelText("Fin"), { target: { value: "10:00" } })
    await user.click(screen.getByRole("button", { name: "Téléphone" }))
    await user.click(screen.getByRole("button", { name: /créer le créneau/i }))

    expect(createAvailability).toHaveBeenCalledWith(
      "token-1",
      expect.objectContaining({ consultation_type: "phone" }),
    )
  })

  it("shows the backend's error message on failure", async () => {
    createAvailability.mockRejectedValue(new ApiError("La date ne peut pas être dans le passé.", 400))
    const user = userEvent.setup()
    render(<AddAvailabilityScreen onBack={vi.fn()} onCreated={vi.fn()} />)

    fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2020-01-01" } })
    fireEvent.change(screen.getByLabelText("Début"), { target: { value: "09:00" } })
    fireEvent.change(screen.getByLabelText("Fin"), { target: { value: "10:00" } })
    await user.click(screen.getByRole("button", { name: /créer le créneau/i }))

    expect(await screen.findByText("La date ne peut pas être dans le passé.")).toBeInTheDocument()
  })
})

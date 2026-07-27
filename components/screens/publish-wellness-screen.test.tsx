import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { PublishWellnessScreen } from "./publish-wellness-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { createWellnessExercise } = vi.hoisted(() => ({ createWellnessExercise: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, createWellnessExercise }
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe("PublishWellnessScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<PublishWellnessScreen onBack={onBack} onPublished={vi.fn()} />)
    await user.click(screen.getByRole("button", { name: "" }))
    expect(onBack).toHaveBeenCalled()
  })

  it("publishes with just a title, defaulting category to breathing", async () => {
    createWellnessExercise.mockResolvedValue({})
    const onPublished = vi.fn()
    const user = userEvent.setup()
    render(<PublishWellnessScreen onBack={vi.fn()} onPublished={onPublished} />)

    await user.type(screen.getByLabelText("Titre"), "Respiration guidée")
    await user.click(screen.getByRole("button", { name: /^publier$/i }))

    expect(createWellnessExercise).toHaveBeenCalledWith(
      "token-1",
      expect.objectContaining({ title: "Respiration guidée", category: "breathing", duration_minutes: undefined }),
    )
    expect(onPublished).toHaveBeenCalled()
  })

  it("converts the duration field to a number", async () => {
    createWellnessExercise.mockResolvedValue({})
    const user = userEvent.setup()
    render(<PublishWellnessScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Méditation")
    await user.type(screen.getByLabelText(/durée/i), "10")
    await user.click(screen.getByRole("button", { name: /^publier$/i }))

    expect(createWellnessExercise).toHaveBeenCalledWith(
      "token-1",
      expect.objectContaining({ duration_minutes: 10 }),
    )
  })

  it("shows the backend's error message on failure", async () => {
    createWellnessExercise.mockRejectedValue(new ApiError("Une erreur est survenue", 400))
    const user = userEvent.setup()
    render(<PublishWellnessScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Titre")
    await user.click(screen.getByRole("button", { name: /^publier$/i }))

    expect(await screen.findByText("Une erreur est survenue")).toBeInTheDocument()
  })
})

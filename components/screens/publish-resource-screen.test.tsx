import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { PublishResourceScreen } from "./publish-resource-screen"

vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ accessToken: "token-1" }),
}))

const { createResource } = vi.hoisted(() => ({ createResource: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, createResource }
})

// Contourne la validation HTML5 native de jsdom sur les champs required,
// qui bloquerait l'événement submit avant notre propre validation JS.
function submitForm(container: HTMLElement) {
  const form = container.querySelector("form")
  if (!form) throw new Error("form not found")
  fireEvent.submit(form)
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("PublishResourceScreen — client-side validation", () => {
  it("requires content for an article", async () => {
    const user = userEvent.setup()
    const { container } = render(<PublishResourceScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Titre")
    submitForm(container)

    expect(await screen.findByText("Le contenu de l'article est requis")).toBeInTheDocument()
    expect(createResource).not.toHaveBeenCalled()
  })

  it("requires a video url or file for a video resource", async () => {
    const user = userEvent.setup()
    const { container } = render(<PublishResourceScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Titre")
    await user.click(screen.getByRole("button", { name: "Vidéo" }))
    submitForm(container)

    expect(await screen.findByText("Fournissez un lien vidéo ou un fichier vidéo")).toBeInTheDocument()
    expect(createResource).not.toHaveBeenCalled()
  })
})

describe("PublishResourceScreen — submission", () => {
  it("publishes an article with the default category", async () => {
    createResource.mockResolvedValue({})
    const onPublished = vi.fn()
    const user = userEvent.setup()
    const { container } = render(<PublishResourceScreen onBack={vi.fn()} onPublished={onPublished} />)

    await user.type(screen.getByLabelText("Titre"), "Gérer son stress")
    await user.type(screen.getByLabelText("Contenu"), "Quelques conseils")
    submitForm(container)

    await waitFor(() =>
      expect(createResource).toHaveBeenCalledWith(
        "token-1",
        expect.objectContaining({
          title: "Gérer son stress",
          resource_type: "article",
          category: "other",
          content: "Quelques conseils",
        }),
      ),
    )
    expect(onPublished).toHaveBeenCalled()
  })

  it("publishes a video with a video URL", async () => {
    createResource.mockResolvedValue({})
    const user = userEvent.setup()
    const { container } = render(<PublishResourceScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Ma vidéo")
    await user.click(screen.getByRole("button", { name: "Vidéo" }))
    await user.type(screen.getByLabelText(/lien vidéo/i), "https://youtube.com/watch?v=abc")
    submitForm(container)

    await waitFor(() =>
      expect(createResource).toHaveBeenCalledWith(
        "token-1",
        expect.objectContaining({
          resource_type: "video",
          video_url: "https://youtube.com/watch?v=abc",
        }),
      ),
    )
  })

  it("shows the backend's error message on failure", async () => {
    createResource.mockRejectedValue(new ApiError("Une erreur est survenue", 400))
    const user = userEvent.setup()
    const { container } = render(<PublishResourceScreen onBack={vi.fn()} onPublished={vi.fn()} />)

    await user.type(screen.getByLabelText("Titre"), "Titre")
    await user.type(screen.getByLabelText("Contenu"), "Contenu")
    submitForm(container)

    expect(await screen.findByText("Une erreur est survenue")).toBeInTheDocument()
  })
})

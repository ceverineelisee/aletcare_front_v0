import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { Resource } from "@/lib/api"
import { ResourcesScreen } from "./resources-screen"

let mockAuth: { user: { role: string; is_approved?: boolean } | null; accessToken: string | null } = {
  user: { role: "user" },
  accessToken: "token-1",
}
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => mockAuth,
}))

const { listResources } = vi.hoisted(() => ({ listResources: vi.fn() }))
vi.mock("@/lib/api", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api")>("@/lib/api")
  return { ...actual, listResources }
})

vi.mock("./resource-detail-screen", () => ({
  ResourceDetailScreen: ({ resource }: { resource: Resource }) => (
    <div data-testid="resource-detail-screen">{resource.title}</div>
  ),
}))
vi.mock("./publish-resource-screen", () => ({
  PublishResourceScreen: () => <div data-testid="publish-resource-screen" />,
}))

function makeResource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: "res-1",
    author: { id: "psy-1", name: "Dr Psy", avatar: null, specialty: "Anxiété", is_approved: true },
    title: "Gérer son stress",
    resource_type: "article",
    category: "stress",
    content: "Quelques conseils pratiques",
    cover_image: null,
    video_url: "",
    video_file: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mockAuth = { user: { role: "user" }, accessToken: "token-1" }
})

describe("ResourcesScreen — publish permission", () => {
  it("shows the publish button for an approved psychologist", async () => {
    mockAuth = { user: { role: "psychologue", is_approved: true }, accessToken: "token-1" }
    listResources.mockResolvedValue([])
    render(<ResourcesScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Aucune ressource trouvée")).toBeInTheDocument()
    expect(screen.getAllByRole("button")).toHaveLength(3) // retour + publier + onglet "Tout"
  })

  it("hides the publish button for an unapproved psychologist", async () => {
    mockAuth = { user: { role: "psychologue", is_approved: false }, accessToken: "token-1" }
    listResources.mockResolvedValue([])
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Aucune ressource trouvée")
    expect(screen.getAllByRole("button")).toHaveLength(2) // retour + onglet "Tout", pas de publier
  })

  it("hides the publish button for an admin (unlike the wellness screen)", async () => {
    mockAuth = { user: { role: "admin" }, accessToken: "token-1" }
    listResources.mockResolvedValue([])
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Aucune ressource trouvée")
    expect(screen.getAllByRole("button")).toHaveLength(2)
  })

  it("hides the publish button for a patient", async () => {
    listResources.mockResolvedValue([])
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Aucune ressource trouvée")
    expect(screen.getAllByRole("button")).toHaveLength(2)
  })
})

describe("ResourcesScreen — list, search, filter", () => {
  it("renders the loaded resources", async () => {
    listResources.mockResolvedValue([makeResource()])
    render(<ResourcesScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Gérer son stress")).toBeInTheDocument()
  })

  it("filters by search query across title and content", async () => {
    listResources.mockResolvedValue([
      makeResource({ id: "1", title: "Gérer son stress", content: "respiration" }),
      makeResource({ id: "2", title: "Bien dormir", content: "sommeil" }),
    ])
    const user = userEvent.setup()
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Gérer son stress")

    await user.type(screen.getByPlaceholderText("Rechercher..."), "dormir")
    expect(screen.queryByText("Gérer son stress")).not.toBeInTheDocument()
    expect(screen.getByText("Bien dormir")).toBeInTheDocument()
  })

  it("filters by category tab", async () => {
    listResources.mockResolvedValue([
      makeResource({ id: "1", title: "Gérer son stress", category: "stress" }),
      makeResource({ id: "2", title: "Vaincre l'anxiété", category: "anxiety" }),
    ])
    const user = userEvent.setup()
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Gérer son stress")

    await user.click(screen.getByRole("button", { name: "Anxiété" }))
    expect(screen.queryByText("Gérer son stress")).not.toBeInTheDocument()
    expect(screen.getByText("Vaincre l'anxiété")).toBeInTheDocument()
  })

  it("shows an error message when loading fails", async () => {
    listResources.mockRejectedValue(new Error("network error"))
    render(<ResourcesScreen onBack={vi.fn()} />)
    expect(await screen.findByText("Impossible de charger les ressources")).toBeInTheDocument()
  })
})

describe("ResourcesScreen — navigation", () => {
  it("opens the resource detail screen on click", async () => {
    listResources.mockResolvedValue([makeResource()])
    const user = userEvent.setup()
    render(<ResourcesScreen onBack={vi.fn()} />)

    await user.click(await screen.findByText("Gérer son stress"))
    expect(screen.getByTestId("resource-detail-screen")).toBeInTheDocument()
  })

  it("opens the publish screen for an approved psychologist", async () => {
    mockAuth = { user: { role: "psychologue", is_approved: true }, accessToken: "token-1" }
    listResources.mockResolvedValue([])
    const user = userEvent.setup()
    render(<ResourcesScreen onBack={vi.fn()} />)
    await screen.findByText("Aucune ressource trouvée")

    const buttons = screen.getAllByRole("button")
    // retour(0), publier(1), onglet "Tout"(2)
    await user.click(buttons[1])
    expect(screen.getByTestId("publish-resource-screen")).toBeInTheDocument()
  })
})

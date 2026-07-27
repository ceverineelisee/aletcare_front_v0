import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"
import type { Resource } from "@/lib/api"
import { ResourceDetailScreen } from "./resource-detail-screen"

function makeResource(overrides: Partial<Resource> = {}): Resource {
  return {
    id: "res-1",
    author: { id: "psy-1", name: "Dr Psy", avatar: null, specialty: "Anxiété", is_approved: true },
    title: "Gérer son stress",
    resource_type: "article",
    category: "stress",
    content: "Contenu détaillé",
    cover_image: null,
    video_url: "",
    video_file: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
    ...overrides,
  }
}

describe("ResourceDetailScreen — article", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<ResourceDetailScreen resource={makeResource()} onBack={onBack} />)
    await user.click(screen.getByRole("button"))
    expect(onBack).toHaveBeenCalled()
  })

  it("renders the title, content and author", () => {
    render(<ResourceDetailScreen resource={makeResource()} onBack={vi.fn()} />)
    expect(screen.getAllByText("Gérer son stress")).not.toHaveLength(0)
    expect(screen.getByText("Contenu détaillé")).toBeInTheDocument()
    expect(screen.getByText("Dr Psy")).toBeInTheDocument()
  })

  it("renders the cover image when present", () => {
    render(<ResourceDetailScreen resource={makeResource({ cover_image: "/media/cover.jpg" })} onBack={vi.fn()} />)
    const img = screen.getByAltText("Gérer son stress")
    expect(img).toBeInTheDocument()
  })

  it("shows the approved badge only when the author is approved", () => {
    const { container, rerender } = render(
      <ResourceDetailScreen resource={makeResource({ author: { ...makeResource().author, is_approved: true } })} onBack={vi.fn()} />,
    )
    expect(container.querySelector(".lucide-shield-check")).toBeInTheDocument()

    rerender(
      <ResourceDetailScreen
        resource={makeResource({ author: { ...makeResource().author, is_approved: false } })}
        onBack={vi.fn()}
      />,
    )
    expect(container.querySelector(".lucide-shield-check")).not.toBeInTheDocument()
  })
})

describe("ResourceDetailScreen — video embedding", () => {
  it("converts a full YouTube URL into an embed URL", () => {
    const { container } = render(
      <ResourceDetailScreen
        resource={makeResource({ resource_type: "video", video_url: "https://www.youtube.com/watch?v=abc123" })}
        onBack={vi.fn()}
      />,
    )
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://www.youtube.com/embed/abc123")
  })

  it("converts a youtu.be short URL into an embed URL", () => {
    const { container } = render(
      <ResourceDetailScreen
        resource={makeResource({ resource_type: "video", video_url: "https://youtu.be/abc123" })}
        onBack={vi.fn()}
      />,
    )
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://www.youtube.com/embed/abc123")
  })

  it("converts a Vimeo URL into a player embed URL", () => {
    const { container } = render(
      <ResourceDetailScreen
        resource={makeResource({ resource_type: "video", video_url: "https://vimeo.com/123456" })}
        onBack={vi.fn()}
      />,
    )
    expect(container.querySelector("iframe")).toHaveAttribute("src", "https://player.vimeo.com/video/123456")
  })

  it("renders a native <video> element when only a video file is set", () => {
    const { container } = render(
      <ResourceDetailScreen
        resource={makeResource({ resource_type: "video", video_url: "", video_file: "/media/clip.mp4" })}
        onBack={vi.fn()}
      />,
    )
    const video = container.querySelector("video")
    expect(video).toBeInTheDocument()
    expect(video?.getAttribute("src")).toMatch(/\/media\/clip\.mp4$/)
  })
})

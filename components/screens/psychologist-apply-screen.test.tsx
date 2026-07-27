import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { ApiError } from "@/lib/api"
import { PsychologistApplyScreen } from "./psychologist-apply-screen"

const applyAsPsychologist = vi.fn()
vi.mock("@/lib/auth-context", () => ({
  useAuth: () => ({ applyAsPsychologist }),
}))

beforeEach(() => {
  vi.clearAllMocks()
})

function makeFile(name: string) {
  return new File(["content"], name, { type: "application/pdf" })
}

// jsdom bloque l'événement "submit" tant que les champs required (dont les
// deux <input type="file"> requis) ne sont pas satisfaits selon la validation
// HTML5 native, avant même que notre onSubmit React ne s'exécute. On déclenche
// donc l'événement directement sur le <form>, pour tester notre propre logique
// plutôt que la validation native du navigateur.
function submitForm(container: HTMLElement) {
  const form = container.querySelector("form")
  if (!form) throw new Error("form not found")
  fireEvent.submit(form)
}

describe("PsychologistApplyScreen", () => {
  it("calls onBack when the back button is clicked", async () => {
    const onBack = vi.fn()
    const user = userEvent.setup()
    render(<PsychologistApplyScreen onBack={onBack} />)
    await user.click(screen.getByRole("button", { name: /retour/i }))
    expect(onBack).toHaveBeenCalled()
  })

  it("blocks submission client-side when documents are missing", async () => {
    const user = userEvent.setup()
    const { container } = render(<PsychologistApplyScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Nom complet"), "Dr Candidat")
    await user.type(screen.getByLabelText("Email"), "candidat@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "Secret1!")
    submitForm(container)

    expect(await screen.findByText("Merci de joindre votre diplôme et une pièce d'identité")).toBeInTheDocument()
    expect(applyAsPsychologist).not.toHaveBeenCalled()
  })

  it("submits the full application with both documents", async () => {
    applyAsPsychologist.mockResolvedValue(undefined)
    const user = userEvent.setup()
    const { container } = render(<PsychologistApplyScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Nom complet"), "Dr Candidat")
    await user.type(screen.getByLabelText("Email"), "candidat@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "Secret1!")
    await user.type(screen.getByLabelText("Numéro de licence (optionnel)"), "LIC-001")
    await user.type(screen.getByLabelText("Spécialité (optionnel)"), "Anxiété")
    await user.upload(screen.getByLabelText(/diplôme/i), makeFile("diploma.pdf"))
    await user.upload(screen.getByLabelText(/pièce d'identité/i), makeFile("id.pdf"))
    submitForm(container)

    await waitFor(() =>
      expect(applyAsPsychologist).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "candidat@example.com",
          password: "Secret1!",
          name: "Dr Candidat",
          license_number: "LIC-001",
          specialty: "Anxiété",
        }),
      ),
    )
    const call = applyAsPsychologist.mock.calls[0][0]
    expect(call.diploma_document.name).toBe("diploma.pdf")
    expect(call.id_document.name).toBe("id.pdf")
  })

  it("shows the backend's error message on failure", async () => {
    applyAsPsychologist.mockRejectedValue(new ApiError("Cette adresse email est déjà utilisée.", 400))
    const user = userEvent.setup()
    const { container } = render(<PsychologistApplyScreen onBack={vi.fn()} />)

    await user.type(screen.getByLabelText("Nom complet"), "Dr Candidat")
    await user.type(screen.getByLabelText("Email"), "existe@example.com")
    await user.type(screen.getByLabelText("Mot de passe"), "Secret1!")
    await user.upload(screen.getByLabelText(/diplôme/i), makeFile("diploma.pdf"))
    await user.upload(screen.getByLabelText(/pièce d'identité/i), makeFile("id.pdf"))
    submitForm(container)

    expect(await screen.findByText("Cette adresse email est déjà utilisée.")).toBeInTheDocument()
  })
})

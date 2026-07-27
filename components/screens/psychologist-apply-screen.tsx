"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"
import { ArrowLeft, Loader2, Stethoscope } from "lucide-react"

interface PsychologistApplyScreenProps {
  onBack: () => void
}

export function PsychologistApplyScreen({ onBack }: PsychologistApplyScreenProps) {
  const { applyAsPsychologist } = useAuth()

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [licenseNumber, setLicenseNumber] = useState("")
  const [specialty, setSpecialty] = useState("")
  const [diplomaDocument, setDiplomaDocument] = useState<File | null>(null)
  const [idDocument, setIdDocument] = useState<File | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const errorMessage = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) return err.message
    if (err instanceof Error) return err.message
    return fallback
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!diplomaDocument || !idDocument) {
      setError("Merci de joindre votre diplôme et une pièce d'identité")
      return
    }

    setIsSubmitting(true)
    try {
      await applyAsPsychologist({
        email,
        password,
        name,
        license_number: licenseNumber,
        specialty,
        diploma_document: diplomaDocument,
        id_document: idDocument,
      })
    } catch (err) {
      setError(errorMessage(err, "Impossible d'envoyer la candidature"))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full px-6 py-8 overflow-y-auto">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour
      </button>

      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
          <Stethoscope className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-semibold text-foreground text-balance">Devenir psychologue partenaire</h1>
        <p className="text-muted-foreground text-sm mt-1 text-balance">
          Votre candidature sera examinée par un administrateur avant activation de votre compte.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="apply-name">Nom complet</Label>
          <Input id="apply-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-email">Email</Label>
          <Input
            id="apply-email"
            type="email"
            placeholder="vous@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-password">Mot de passe</Label>
          <Input
            id="apply-password"
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <p className="text-xs text-muted-foreground">8 caractères minimum</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-license">Numéro de licence (optionnel)</Label>
          <Input
            id="apply-license"
            type="text"
            value={licenseNumber}
            onChange={(e) => setLicenseNumber(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-specialty">Spécialité (optionnel)</Label>
          <Input id="apply-specialty" type="text" value={specialty} onChange={(e) => setSpecialty(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-diploma">Diplôme (PDF ou image)</Label>
          <Input
            id="apply-diploma"
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => setDiplomaDocument(e.target.files?.[0] ?? null)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="apply-id">Pièce d'identité (PDF ou image)</Label>
          <Input
            id="apply-id"
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => setIdDocument(e.target.files?.[0] ?? null)}
            required
          />
        </div>

        {error && <p className="text-sm text-destructive">{error}</p>}

        <Button type="submit" className="w-full py-6 rounded-2xl" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
          Envoyer ma candidature
        </Button>
      </form>
    </div>
  )
}

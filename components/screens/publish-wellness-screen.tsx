"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuth } from "@/lib/auth-context"
import { ApiError, createWellnessExercise, type WellnessCategory } from "@/lib/api"

interface PublishWellnessScreenProps {
  onBack: () => void
  onPublished: () => void
}

const categories: { value: WellnessCategory; label: string }[] = [
  { value: "breathing", label: "Respiration" },
  { value: "meditation", label: "Méditation" },
  { value: "gratitude", label: "Gratitude" },
  { value: "sounds", label: "Sons apaisants" },
  { value: "other", label: "Autre" },
]

export function PublishWellnessScreen({ onBack, onPublished }: PublishWellnessScreenProps) {
  const { accessToken } = useAuth()

  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<WellnessCategory>("breathing")
  const [description, setDescription] = useState("")
  const [duration, setDuration] = useState("")
  const [instructions, setInstructions] = useState("")
  const [coverImage, setCoverImage] = useState<File | null>(null)
  const [audioFile, setAudioFile] = useState<File | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!accessToken) {
      setError("Non authentifié")
      return
    }

    setIsSubmitting(true)
    try {
      await createWellnessExercise(accessToken, {
        title,
        description,
        category,
        duration_minutes: duration ? Number(duration) : undefined,
        instructions,
        cover_image: coverImage ?? undefined,
        audio_file: audioFile ?? undefined,
      })
      onPublished()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de publier l'exercice")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Publier un exercice</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="wellness-title">Titre</Label>
            <Input id="wellness-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <Label>Catégorie</Label>
            <Select value={category} onValueChange={(value) => setCategory(value as WellnessCategory)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wellness-duration">Durée (minutes, optionnel)</Label>
            <Input
              id="wellness-duration"
              type="number"
              min={1}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wellness-description">Description courte</Label>
            <Input
              id="wellness-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Technique de respiration guidée pour calmer l'esprit"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wellness-instructions">Instructions</Label>
            <Textarea
              id="wellness-instructions"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={6}
              placeholder="Décrivez les étapes à suivre..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wellness-cover">Image (optionnel)</Label>
            <Input
              id="wellness-cover"
              type="file"
              accept="image/*"
              onChange={(e) => setCoverImage(e.target.files?.[0] ?? null)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="wellness-audio">Audio guidé (optionnel)</Label>
            <Input
              id="wellness-audio"
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] ?? null)}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" className="w-full rounded-2xl" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Publier
          </Button>
        </form>
      </div>
    </div>
  )
}

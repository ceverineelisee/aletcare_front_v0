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
import { ApiError, createResource, type ResourceType } from "@/lib/api"

interface PublishResourceScreenProps {
  onBack: () => void
  onPublished: () => void
}

const categories: { value: string; label: string }[] = [
  { value: "anxiety", label: "Anxiété" },
  { value: "depression", label: "Dépression" },
  { value: "stress", label: "Stress" },
  { value: "family", label: "Famille" },
  { value: "other", label: "Autre" },
]

const CUSTOM_CATEGORY_VALUE = "__custom__"

export function PublishResourceScreen({ onBack, onPublished }: PublishResourceScreenProps) {
  const { accessToken } = useAuth()

  const [type, setType] = useState<ResourceType>("article")
  const [title, setTitle] = useState("")
  const [category, setCategory] = useState<string>("other")
  const [customCategory, setCustomCategory] = useState("")
  const [content, setContent] = useState("")
  const [coverImage, setCoverImage] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState("")
  const [videoFile, setVideoFile] = useState<File | null>(null)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (type === "video" && !videoUrl && !videoFile) {
      setError("Fournissez un lien vidéo ou un fichier vidéo")
      return
    }
    if (type === "article" && !content.trim()) {
      setError("Le contenu de l'article est requis")
      return
    }
    if (category === CUSTOM_CATEGORY_VALUE && !customCategory.trim()) {
      setError("Précisez le nom de la catégorie")
      return
    }
    if (!accessToken) {
      setError("Non authentifié")
      return
    }

    const finalCategory = category === CUSTOM_CATEGORY_VALUE ? customCategory.trim() : category

    setIsSubmitting(true)
    try {
      await createResource(accessToken, {
        title,
        resource_type: type,
        category: finalCategory,
        content: type === "article" ? content : undefined,
        cover_image: coverImage ?? undefined,
        video_url: type === "video" ? videoUrl : undefined,
        video_file: type === "video" ? (videoFile ?? undefined) : undefined,
      })
      onPublished()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de publier la ressource")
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
        <h1 className="text-xl font-semibold text-foreground">Publier une ressource</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex gap-2 p-[3px] bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => setType("article")}
              className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                type === "article" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              Article
            </button>
            <button
              type="button"
              onClick={() => setType("video")}
              className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                type === "video" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              Vidéo
            </button>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="resource-title">Titre</Label>
            <Input id="resource-title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <Label>Catégorie</Label>
            <Select value={category} onValueChange={(value) => setCategory(value)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
                <SelectItem value={CUSTOM_CATEGORY_VALUE}>+ Ajouter une catégorie…</SelectItem>
              </SelectContent>
            </Select>
            {category === CUSTOM_CATEGORY_VALUE && (
              <Input
                placeholder="Nom de la catégorie"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                className="mt-2"
                required
              />
            )}
          </div>

          {type === "article" ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="resource-content">Contenu</Label>
                <Textarea
                  id="resource-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={8}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-cover">Image (optionnel)</Label>
                <Input
                  id="resource-cover"
                  type="file"
                  accept="image/*"
                  onChange={(e) => setCoverImage(e.target.files?.[0] ?? null)}
                />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="resource-video-url">Lien vidéo (YouTube, Vimeo...)</Label>
                <Input
                  id="resource-video-url"
                  type="url"
                  placeholder="https://youtube.com/watch?v=..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-xs text-muted-foreground">ou</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="resource-video-file">Envoyer un fichier vidéo</Label>
                <Input
                  id="resource-video-file"
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </>
          )}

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

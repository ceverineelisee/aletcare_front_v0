"use client"

import { ArrowLeft, Clock, Wind, Leaf, Heart, Music, Sparkles, Plus, Loader2, ShieldCheck } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { listWellnessExercises, mediaUrl, type WellnessExercise } from "@/lib/api"
import { PublishWellnessScreen } from "./publish-wellness-screen"

interface WellnessScreenProps {
  onBack: () => void
}

const categoryIcon = {
  breathing: Wind,
  meditation: Leaf,
  gratitude: Heart,
  sounds: Music,
  other: Sparkles,
}

const categoryLabel: Record<string, string> = {
  breathing: "Respiration",
  meditation: "Méditation",
  gratitude: "Gratitude",
  sounds: "Sons apaisants",
  other: "Autre",
}

const categoryColor: Record<string, string> = {
  breathing: "bg-primary/10 text-primary",
  meditation: "bg-accent/20 text-accent-foreground",
  gratitude: "bg-secondary text-secondary-foreground",
  sounds: "bg-primary/10 text-primary",
  other: "bg-muted text-muted-foreground",
}

export function WellnessScreen({ onBack }: WellnessScreenProps) {
  const { user, accessToken } = useAuth()
  const [activeExercise, setActiveExercise] = useState<string | null>(null)
  const [exercises, setExercises] = useState<WellnessExercise[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showPublish, setShowPublish] = useState(false)

  const canPublish = user?.role === "admin" || (user?.role === "psychologue" && user.is_approved)

  const loadExercises = () => {
    if (!accessToken) return
    setIsLoading(true)
    setError(null)
    listWellnessExercises(accessToken)
      .then(setExercises)
      .catch(() => setError("Impossible de charger les exercices"))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadExercises()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  if (showPublish) {
    return (
      <PublishWellnessScreen
        onBack={() => setShowPublish(false)}
        onPublished={() => {
          setShowPublish(false)
          loadExercises()
        }}
      />
    )
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground flex-1">Bien-être</h1>
        {canPublish && (
          <button
            onClick={() => setShowPublish(true)}
            className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-sm text-destructive text-center py-4">{error}</p>}

        {!isLoading && !error && exercises.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Leaf className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">Aucun exercice publié pour le moment</p>
          </div>
        )}

        {!isLoading && !error && exercises.length > 0 && (
          <>
            <h2 className="text-lg font-semibold text-foreground mb-4">Exercices</h2>
            <div className="space-y-3">
              {exercises.map((exercise) => {
                const Icon = categoryIcon[exercise.category] ?? Sparkles
                const color = categoryColor[exercise.category] ?? categoryColor.other
                const isActive = activeExercise === exercise.id
                const authorInitials = (exercise.author.name || "?")
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()

                return (
                  <Card
                    key={exercise.id}
                    className={`border-none shadow-sm cursor-pointer transition-all ${isActive ? "ring-2 ring-primary" : ""}`}
                    onClick={() => setActiveExercise(isActive ? null : exercise.id)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-2xl ${color} flex items-center justify-center shrink-0`}>
                          <Icon className="w-7 h-7" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-foreground">{exercise.title}</h3>
                          {exercise.description && (
                            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{exercise.description}</p>
                          )}
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            <span className="px-2 py-0.5 rounded-full bg-muted">{categoryLabel[exercise.category]}</span>
                            {exercise.duration_minutes && (
                              <span className="flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {exercise.duration_minutes} min
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {isActive && (
                        <div className="mt-4 pt-4 border-t border-border space-y-3">
                          {exercise.cover_image && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={mediaUrl(exercise.cover_image) ?? undefined}
                              alt={exercise.title}
                              className="w-full rounded-xl object-cover max-h-48"
                            />
                          )}
                          {exercise.instructions && (
                            <p className="text-sm text-foreground whitespace-pre-line">{exercise.instructions}</p>
                          )}
                          {exercise.audio_file && (
                            <audio controls src={mediaUrl(exercise.audio_file) ?? undefined} className="w-full" />
                          )}
                          <div className="flex items-center gap-2 pt-2">
                            <Avatar className="w-6 h-6">
                              <AvatarImage src={mediaUrl(exercise.author.avatar) ?? undefined} />
                              <AvatarFallback className="bg-primary/20 text-primary text-[10px] font-semibold">
                                {authorInitials}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium text-foreground">{exercise.author.name}</span>
                            {exercise.author.is_approved && <ShieldCheck className="w-3.5 h-3.5 text-primary" />}
                            {exercise.author.specialty && (
                              <span className="text-xs text-muted-foreground">· {exercise.author.specialty}</span>
                            )}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

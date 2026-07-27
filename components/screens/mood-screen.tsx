"use client"

import { ArrowLeft, ChevronRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

interface MoodScreenProps {
  mood: string
  onBack: () => void
  onNavigate: (screen: string) => void
}

const moodContent: Record<string, { label: string; message: string; suggestions: { label: string; screen: string }[] }> = {
  "😊": {
    label: "Content(e)",
    message: "Ravi de l'entendre ! C'est le bon moment pour cultiver cette énergie positive.",
    suggestions: [{ label: "Découvrir des exercices de bien-être", screen: "wellness" }],
  },
  "😐": {
    label: "Neutre",
    message: "Une journée simple, ni bonne ni mauvaise — c'est aussi tout à fait normal.",
    suggestions: [
      { label: "Découvrir des exercices de bien-être", screen: "wellness" },
      { label: "Lire des ressources sur le bien-être", screen: "resources" },
    ],
  },
  "😔": {
    label: "Triste",
    message: "Ce n'est pas toujours facile, et c'est normal de ne pas toujours aller bien. Vous n'êtes pas seul(e).",
    suggestions: [
      { label: "Parler à l'assistant IA", screen: "ai-assistant" },
      { label: "Trouver un psychologue", screen: "specialists" },
    ],
  },
  "😰": {
    label: "Anxieux(se)",
    message: "Prenez un instant pour respirer profondément. Un petit exercice peut vous aider à retrouver du calme.",
    suggestions: [
      { label: "Essayer un exercice de respiration", screen: "wellness" },
      { label: "Parler à l'assistant IA", screen: "ai-assistant" },
    ],
  },
  "😤": {
    label: "Frustré(e)",
    message: "Vos émotions sont valables. Prendre un moment pour vous recentrer peut aider.",
    suggestions: [
      { label: "Parler à l'assistant IA", screen: "ai-assistant" },
      { label: "Trouver un psychologue", screen: "specialists" },
    ],
  },
}

const defaultContent = moodContent["😐"]

export function MoodScreen({ mood, onBack, onNavigate }: MoodScreenProps) {
  const content = moodContent[mood] ?? defaultContent

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Comment vous sentez-vous</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-6">
        <Card className="border-none shadow-sm bg-gradient-to-br from-primary/5 to-accent/10">
          <CardContent className="p-5 flex flex-col items-center text-center gap-2">
            <span className="text-5xl">{mood}</span>
            <h2 className="font-medium text-foreground">{content.label}</h2>
            <p className="text-sm text-muted-foreground text-balance">{content.message}</p>
          </CardContent>
        </Card>

        <section>
          <h2 className="text-lg font-semibold text-foreground mb-3">Suggestions pour vous</h2>
          <div className="space-y-3">
            {content.suggestions.map((suggestion) => (
              <Card
                key={suggestion.screen}
                className="border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => onNavigate(suggestion.screen)}
              >
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-foreground">{suggestion.label}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

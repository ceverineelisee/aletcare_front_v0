"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, Send, Sparkles, Loader2, TriangleAlert, Phone, Users, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/lib/auth-context"
import { createAIConversation, sendAIMessage, getAIRecommendation, type AIConversation, type AIMessage } from "@/lib/api"

interface AIAssistantScreenProps {
  onBack: () => void
  onNavigateToSpecialists: (searchQuery?: string) => void
}

const EMERGENCY_CONTACTS = [
  { label: "SAMU Social Gabonais", number: "1488" },
  { label: "Sapeurs-Pompiers", number: "011 76 15 20" },
]

export function AIAssistantScreen({ onBack, onNavigateToSpecialists }: AIAssistantScreenProps) {
  const { accessToken } = useAuth()
  const [conversation, setConversation] = useState<AIConversation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [inputValue, setInputValue] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [isRecommending, setIsRecommending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accessToken) return
    createAIConversation(accessToken)
      .then(setConversation)
      .catch(() => setError("Impossible de démarrer une conversation avec l'assistant"))
      .finally(() => setIsLoading(false))
  }, [accessToken])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [conversation?.messages.length, isSending])

  const handleSend = async () => {
    const content = inputValue.trim()
    if (!content || !accessToken || !conversation || isSending) return

    setInputValue("")
    setIsSending(true)
    setError(null)

    // Affichage optimiste du message de l'utilisateur pendant l'attente de la réponse
    const optimisticUserMessage: AIMessage = {
      id: `pending-${Date.now()}`,
      role: "user",
      content,
      is_crisis_flagged: false,
      created_at: new Date().toISOString(),
    }
    setConversation((prev) => (prev ? { ...prev, messages: [...prev.messages, optimisticUserMessage] } : prev))

    try {
      const result = await sendAIMessage(accessToken, conversation.id, content)
      setConversation((prev) => {
        if (!prev) return prev
        const messages = prev.messages.filter((m) => m.id !== optimisticUserMessage.id)
        return {
          ...prev,
          crisis_detected: prev.crisis_detected || result.crisis_detected,
          messages: [...messages, result.user_message, result.assistant_message],
        }
      })
    } catch {
      setError("L'assistant est momentanément indisponible, réessayez dans un instant")
      setConversation((prev) =>
        prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== optimisticUserMessage.id) } : prev,
      )
    } finally {
      setIsSending(false)
    }
  }

  const handleRecommend = async () => {
    if (!accessToken || !conversation || isRecommending) return
    setIsRecommending(true)
    setError(null)
    try {
      const updated = await getAIRecommendation(accessToken, conversation.id)
      setConversation(updated)
    } catch {
      setError("Impossible d'obtenir une recommandation pour le moment")
    } finally {
      setIsRecommending(false)
    }
  }

  const canRecommend = conversation && conversation.messages.filter((m) => m.role === "user").length >= 2

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3 border-b border-border">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground leading-tight">Assistant d'orientation</h1>
          <p className="text-xs text-muted-foreground">Propulsé par l'IA — pas un professionnel de santé</p>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-4 pb-4 space-y-3">
        {conversation?.crisis_detected ? (
          <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4 space-y-2">
            <div className="flex items-start gap-2">
              <TriangleAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-foreground">
                Contactez immédiatement les services d'urgence ou un psychologue si vous êtes en danger.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {EMERGENCY_CONTACTS.map((c) => (
                <a
                  key={c.number}
                  href={`tel:${c.number.replace(/\s/g, "")}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-destructive bg-destructive/10 rounded-full px-3 py-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  {c.label} · {c.number}
                </a>
              ))}
              <button
                onClick={() => onNavigateToSpecialists()}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary bg-primary/10 rounded-full px-3 py-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                Parler à un psychologue
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-border bg-secondary/40 p-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Cet assistant IA n'est ni un thérapeute ni un service d'urgence. Il vous écoute et vous oriente vers
              une spécialité de psychologue adaptée. En cas d'urgence, utilisez l'écran Urgence.
            </p>
          </div>
        )}

        {isLoading && (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {!isLoading && conversation?.messages.length === 0 && (
          <div className="flex justify-start">
            <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-secondary px-4 py-3">
              <p className="text-sm text-foreground">
                Bonjour 👋 Je suis là pour vous écouter. Qu'est-ce qui vous préoccupe en ce moment ?
              </p>
            </div>
          </div>
        )}

        {conversation?.messages.map((message) => (
          <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                message.role === "user"
                  ? "rounded-tr-sm bg-primary text-primary-foreground"
                  : message.is_crisis_flagged
                    ? "rounded-tl-sm bg-destructive/10 text-foreground border border-destructive/30"
                    : "rounded-tl-sm bg-secondary text-foreground"
              }`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-sm bg-secondary px-4 py-3">
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}

        {conversation && conversation.suggested_specialties.length > 0 && (
          <Card className="border-none shadow-sm bg-gradient-to-br from-primary/5 to-accent/10">
            <CardContent className="p-4">
              <h3 className="font-medium text-foreground mb-2">Domaines suggérés</h3>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {conversation.suggested_specialties.map((s) => (
                  <Badge key={s} variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/10">
                    {s}
                  </Badge>
                ))}
              </div>
              <p className="text-sm text-muted-foreground mb-3">{conversation.recommendation_summary}</p>
              <Button
                className="w-full"
                onClick={() => onNavigateToSpecialists(conversation.suggested_specialties[0])}
              >
                Voir les psychologues correspondants
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </CardContent>
          </Card>
        )}

        {error && <p className="text-sm text-destructive text-center">{error}</p>}

        <div ref={bottomRef} />
      </div>

      <div className="px-4 pb-4 pt-2 border-t border-border space-y-2">
        {canRecommend && !conversation?.suggested_specialties.length && (
          <Button
            variant="outline"
            className="w-full"
            onClick={handleRecommend}
            disabled={isRecommending}
          >
            {isRecommending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Voir ma recommandation
          </Button>
        )}

        <div className="flex items-end gap-2">
          <Textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder="Décrivez ce que vous ressentez..."
            className="min-h-[44px] max-h-32 resize-none"
            disabled={isLoading || !conversation}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!inputValue.trim() || isSending || isLoading || !conversation}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowLeft, Send, Loader2, MessageCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/lib/auth-context"
import {
  listSupportConversations,
  createSupportConversation,
  sendSupportMessage,
  type SupportConversation,
  type SupportMessage,
} from "@/lib/api"

interface SupportChatScreenProps {
  onBack: () => void
}

export function SupportChatScreen({ onBack }: SupportChatScreenProps) {
  const { accessToken } = useAuth()
  const [conversation, setConversation] = useState<SupportConversation | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [subject, setSubject] = useState("")
  const [inputValue, setInputValue] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!accessToken) return
    listSupportConversations(accessToken)
      .then((conversations) => {
        const open = conversations.find((c) => c.status === "open")
        setConversation(open ?? null)
      })
      .catch(() => setError("Impossible de charger vos conversations"))
      .finally(() => setIsLoading(false))
  }, [accessToken])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [conversation?.messages.length, isSending])

  const handleStart = async () => {
    const content = inputValue.trim()
    if (!content || !accessToken || isSending) return
    setIsSending(true)
    setError(null)
    try {
      const created = await createSupportConversation(accessToken, content, subject.trim())
      setConversation(created)
      setInputValue("")
    } catch {
      setError("Impossible d'envoyer votre message, réessayez")
    } finally {
      setIsSending(false)
    }
  }

  const handleSend = async () => {
    const content = inputValue.trim()
    if (!content || !accessToken || !conversation || isSending) return

    setInputValue("")
    setIsSending(true)
    setError(null)

    const optimisticMessage: SupportMessage = {
      id: `pending-${Date.now()}`,
      sender_type: "user",
      content,
      created_at: new Date().toISOString(),
    }
    setConversation((prev) => (prev ? { ...prev, messages: [...prev.messages, optimisticMessage] } : prev))

    try {
      const sent = await sendSupportMessage(accessToken, conversation.id, content)
      setConversation((prev) =>
        prev
          ? { ...prev, messages: [...prev.messages.filter((m) => m.id !== optimisticMessage.id), sent] }
          : prev,
      )
    } catch {
      setError("Impossible d'envoyer votre message, réessayez")
      setConversation((prev) =>
        prev ? { ...prev, messages: prev.messages.filter((m) => m.id !== optimisticMessage.id) } : prev,
      )
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3 border-b border-border">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
          <MessageCircle className="w-4 h-4 text-primary" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground leading-tight">Messagerie support</h1>
          <p className="text-xs text-muted-foreground">Réponse sous 48h ouvrées</p>
        </div>
      </header>

      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : !conversation ? (
        <div className="flex-1 flex flex-col px-4 py-4">
          <p className="text-sm text-muted-foreground mb-4">
            Décrivez votre problème, l&apos;équipe Aletcare vous répondra directement ici.
          </p>
          <div className="space-y-3">
            <Input
              placeholder="Sujet (optionnel)"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <Textarea
              placeholder="Votre message..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="min-h-32"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button className="w-full" onClick={handleStart} disabled={!inputValue.trim() || isSending}>
              {isSending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Envoyer
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {conversation.messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.sender_type === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    message.sender_type === "user"
                      ? "rounded-tr-sm bg-primary text-primary-foreground"
                      : "rounded-tl-sm bg-secondary text-foreground"
                  }`}
                >
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                </div>
              </div>
            ))}
            {isSending && (
              <div className="flex justify-end">
                <div className="rounded-2xl rounded-tr-sm bg-primary/60 px-4 py-3">
                  <Loader2 className="w-4 h-4 animate-spin text-primary-foreground" />
                </div>
              </div>
            )}
            {error && <p className="text-sm text-destructive text-center">{error}</p>}
            <div ref={bottomRef} />
          </div>

          <div className="px-4 pb-4 pt-2 border-t border-border flex items-end gap-2">
            <Textarea
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSend()
                }
              }}
              placeholder="Votre message..."
              className="min-h-[44px] max-h-32 resize-none"
            />
            <Button size="icon" onClick={handleSend} disabled={!inputValue.trim() || isSending} className="shrink-0">
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

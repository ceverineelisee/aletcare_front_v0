"use client"

import { useState } from "react"
import { ArrowLeft, Mail, MessageCircle, ChevronRight, TriangleAlert } from "lucide-react"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Card, CardContent } from "@/components/ui/card"
import { SupportChatScreen } from "./support-chat-screen"

interface HelpSupportScreenProps {
  onBack: () => void
}

const faqs = [
  {
    question: "Comment prendre rendez-vous avec un psychologue ?",
    answer:
      "Rendez-vous dans l'onglet « Experts », choisissez un psychologue vérifié, puis sélectionnez un créneau disponible depuis l'onglet « Rendez-vous ».",
  },
  {
    question: "Mes échanges avec un psychologue sont-ils confidentiels ?",
    answer:
      "Oui. Vos échanges sont confidentiels et ne sont accessibles qu'à vous et au psychologue concerné, conformément à notre politique de confidentialité.",
  },
  {
    question: "Comment devenir psychologue partenaire ?",
    answer:
      "Depuis l'écran de connexion, sélectionnez « Vous êtes psychologue ? Postulez ici » et soumettez vos documents justificatifs. Votre candidature sera examinée par un administrateur.",
  },
  {
    question: "Comment supprimer mon compte ?",
    answer: "Rendez-vous dans Profil > Confidentialité, puis « Supprimer mon compte ».",
  },
]

export function HelpSupportScreen({ onBack }: HelpSupportScreenProps) {
  const [showChat, setShowChat] = useState(false)

  if (showChat) {
    return <SupportChatScreen onBack={() => setShowChat(false)} />
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Aide & Support</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
          <TriangleAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-foreground text-balance">
            Aletcare n'est pas un service d'urgence. En cas de crise ou d'urgence vitale, contactez le SAMU Social
            Gabonais (1488), les Sapeurs-Pompiers (011 76 15 20 / 011 74 09 55) ou rendez-vous au centre hospitalier
            le plus proche.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Questions fréquentes
          </h2>
          <Accordion type="single" collapsible className="rounded-2xl border border-border px-4">
            {faqs.map((faq) => (
              <AccordionItem key={faq.question} value={faq.question}>
                <AccordionTrigger className="text-left text-sm font-medium">{faq.question}</AccordionTrigger>
                <AccordionContent className="text-sm text-muted-foreground">{faq.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">
            Nous contacter
          </h2>

          <Card
            className="mb-3 border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => setShowChat(true)}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <MessageCircle className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-foreground">Messagerie support</p>
                <p className="text-xs text-muted-foreground">Discutez directement avec l&apos;équipe Aletcare</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground" />
            </CardContent>
          </Card>

          <a
            href="mailto:aletsoincare@gmail.com"
            className="flex items-center gap-3 rounded-2xl border border-border p-4 hover:bg-muted/50 transition-colors"
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Mail className="w-5 h-5 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">aletsoincare@gmail.com</p>
              <p className="text-xs text-muted-foreground">Réponse sous 48h ouvrées</p>
            </div>
          </a>
        </div>
      </div>
    </div>
  )
}

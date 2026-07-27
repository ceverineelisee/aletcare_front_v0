"use client"

import { ArrowLeft, Phone, TriangleAlert, Building2, Users, ChevronRight } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"

interface EmergencyScreenProps {
  onBack: () => void
  onNavigate: (screen: string) => void
}

const contacts = [
  { label: "SAMU Social Gabonais", numbers: ["1488"], description: "Urgences médicales" },
  { label: "Sapeurs-Pompiers", numbers: ["011 76 15 20", "011 74 09 55"], description: "Urgences et secours" },
]

export function EmergencyScreen({ onBack, onNavigate }: EmergencyScreenProps) {
  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Urgence</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-8">
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4 mb-6">
          <TriangleAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          <p className="text-sm text-foreground">
            Aletcare n'est pas un service d'urgence médicale ou psychiatrique. En cas de crise aiguë, d'idées
            suicidaires ou d'urgence vitale, contactez immédiatement les services ci-dessous ou rendez-vous au
            centre hospitalier le plus proche.
          </p>
        </div>

        <div className="space-y-3">
          {contacts.map((contact) => (
            <Card key={contact.label} className="border-none shadow-sm">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center shrink-0">
                  <Phone className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium text-foreground">{contact.label}</h3>
                  <p className="text-sm text-muted-foreground">{contact.description}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  {contact.numbers.map((number) => (
                    <a
                      key={number}
                      href={`tel:${number.replace(/\s/g, "")}`}
                      className="text-base font-semibold text-destructive hover:underline"
                    >
                      {number}
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Contacter un psychologue */}
        <Card
          className="border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow mt-3"
          onClick={() => onNavigate("specialists")}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">Parler à un psychologue</h3>
              <p className="text-sm text-muted-foreground">Trouver un professionnel disponible rapidement</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
          </CardContent>
        </Card>

        <div className="flex items-start gap-3 rounded-2xl border border-border p-4 mt-6">
          <Building2 className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground">
            Vous pouvez aussi vous rendre directement au centre hospitalier ou à la clinique la plus proche de chez
            vous.
          </p>
        </div>
      </div>
    </div>
  )
}

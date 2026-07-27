"use client"

import { ArrowLeft, Check } from "lucide-react"

interface LanguageScreenProps {
  onBack: () => void
}

const languages = [
  { code: "fr", label: "Français", available: true },
  { code: "en", label: "English", available: false },
  { code: "es", label: "Español", available: false },
]

export function LanguageScreen({ onBack }: LanguageScreenProps) {
  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Langue</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <p className="text-sm text-muted-foreground mb-4 text-balance">
          Aletcare est disponible en français. D'autres langues seront ajoutées prochainement.
        </p>
        <div className="rounded-2xl border border-border overflow-hidden">
          {languages.map((language, index) => (
            <div
              key={language.code}
              className={`flex items-center justify-between p-4 ${
                index < languages.length - 1 ? "border-b border-border" : ""
              } ${language.available ? "" : "opacity-50"}`}
            >
              <div>
                <p className="font-medium text-foreground">{language.label}</p>
                {!language.available && <p className="text-xs text-muted-foreground">Bientôt disponible</p>}
              </div>
              {language.available && <Check className="w-5 h-5 text-primary" />}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

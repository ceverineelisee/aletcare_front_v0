"use client"

import { Heart, Users, Calendar, User, Leaf, Sun, Shield, Sparkles, ChevronRight, HelpCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface HomeScreenProps {
  onNavigate: (screen: string) => void
  onSelectMood: (mood: string) => void
  userName?: string
}

export function HomeScreen({ onNavigate, onSelectMood, userName }: HomeScreenProps) {
  const currentHour = new Date().getHours()
  const greeting = currentHour < 12 ? "Bonjour" : currentHour < 18 ? "Bon après-midi" : "Bonsoir"

  const quickActions = [
    {
      icon: Users,
      label: "Experts",
      description: "Trouver un psychologue",
      color: "bg-primary/10 text-primary",
      screen: "specialists"
    },
    {
      icon: Calendar,
      label: "Rendez-vous",
      description: "Planifier une séance",
      color: "bg-accent/20 text-accent-foreground",
      screen: "appointments"
    },
    {
      icon: Heart,
      label: "Bien-être",
      description: "Exercices quotidiens",
      color: "bg-secondary text-secondary-foreground",
      screen: "wellness"
    },
    {
      icon: Leaf,
      label: "Ressources",
      description: "Articles et guides",
      color: "bg-primary/10 text-primary",
      screen: "resources"
    }
  ]

  const dailyTip = {
    icon: Sun,
    title: "Conseil du jour",
    content: "Prenez 5 minutes pour respirer profondément. La forêt gabonaise nous enseigne la patience et la sérénité."
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-5 pt-4 pb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-muted-foreground text-sm">{greeting},</p>
            <h1 className="text-2xl font-semibold text-foreground">{userName}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate("help")}
              className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center"
              aria-label="Aide"
            >
              <HelpCircle className="w-5 h-5 text-secondary-foreground" />
            </button>
            <button
              onClick={() => onNavigate("profile")}
              className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center"
            >
              <User className="w-6 h-6 text-primary" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28 flex flex-col">
        {/* Mood Check Card */}
        <Card className="mb-6 border-none shadow-sm bg-gradient-to-br from-primary/5 to-accent/10">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Shield className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h3 className="font-medium text-foreground">Comment vous sentez-vous ?</h3>
                <p className="text-sm text-muted-foreground">Votre bien-être compte</p>
              </div>
            </div>
            <div className="flex gap-2">
              {["😊", "😐", "😔", "😰", "😤"].map((emoji, i) => (
                <button
                  key={i}
                  onClick={() => onSelectMood(emoji)}
                  className="flex-1 py-3 rounded-xl bg-card hover:bg-secondary transition-colors text-2xl"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <section className="mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Services</h2>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <Card
                key={action.label}
                className="border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => onNavigate(action.screen)}
              >
                <CardContent className="p-4">
                  <div className={`w-12 h-12 rounded-2xl ${action.color} flex items-center justify-center mb-3`}>
                    <action.icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-medium text-foreground">{action.label}</h3>
                  <p className="text-xs text-muted-foreground mt-1">{action.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Assistant IA d'orientation */}
        <Card
          className="mb-6 border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow bg-gradient-to-br from-primary/10 to-primary/5"
          onClick={() => onNavigate("ai-assistant")}
        >
          <CardContent className="p-4 flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-foreground">Discuter avec l'assistant</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Parlez de vos préoccupations, l&apos;IA vous oriente vers le bon spécialiste
              </p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
          </CardContent>
        </Card>

        {/* Daily Tip */}
        <Card className="border-none shadow-sm bg-gradient-to-r from-accent/20 to-secondary">
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-accent/30 flex items-center justify-center shrink-0">
                <Leaf className="w-5 h-5 text-accent-foreground" />
              </div>
              <div>
                <h3 className="font-medium text-foreground mb-1">{dailyTip.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{dailyTip.content}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Emergency Contact */}
        <div className="mt-auto pt-6">
          <Button
            variant="outline"
            className="w-full border-destructive/30 text-destructive hover:bg-destructive/10"
            onClick={() => onNavigate("emergency")}
          >
            <Heart className="w-4 h-4 mr-2" />
            Besoin d&apos;aide urgente ?
          </Button>
        </div>
      </div>
    </div>
  )
}

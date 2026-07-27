"use client"

import { ArrowLeft, User, Bell, Shield, HelpCircle, LogOut, ChevronRight, Moon, Globe, Clock, Stethoscope } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Switch } from "@/components/ui/switch"
import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { useAuth } from "@/lib/auth-context"
import { PersonalInfoScreen } from "./personal-info-screen"
import { ProfessionalProfileScreen } from "./professional-profile-screen"
import { PrivacyScreen } from "./privacy-screen"
import { LanguageScreen } from "./language-screen"
import { HelpSupportScreen } from "./help-support-screen"

interface ProfileScreenProps {
  onBack: () => void
}

type Section = "personal-info" | "professional-profile" | "privacy" | "language" | "help"

export function ProfileScreen({ onBack }: ProfileScreenProps) {
  const [notifications, setNotifications] = useState(true)
  const [section, setSection] = useState<Section | null>(null)
  const [mounted, setMounted] = useState(false)
  const { theme, setTheme } = useTheme()
  const { user, logout } = useAuth()

  useEffect(() => setMounted(true), [])

  if (section === "personal-info") return <PersonalInfoScreen onBack={() => setSection(null)} />
  if (section === "professional-profile") return <ProfessionalProfileScreen onBack={() => setSection(null)} />
  if (section === "privacy") return <PrivacyScreen onBack={() => setSection(null)} />
  if (section === "language") return <LanguageScreen onBack={() => setSection(null)} />
  if (section === "help") return <HelpSupportScreen onBack={() => setSection(null)} />

  const displayName = user?.name || user?.email || user?.phone_number || "Utilisateur"
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  const menuItems: { key: Section; icon: typeof User; label: string; description: string }[] = [
    {
      key: "personal-info",
      icon: User,
      label: "Informations personnelles",
      description: "Modifier votre profil"
    },
    ...(user?.role === "psychologue"
      ? [
          {
            key: "professional-profile" as Section,
            icon: Stethoscope,
            label: "Profil professionnel",
            description: "Bio, tarifs, consultations",
          },
        ]
      : []),
    {
      key: "privacy",
      icon: Shield,
      label: "Confidentialité",
      description: "Gérer vos données"
    },
    {
      key: "language",
      icon: Globe,
      label: "Langue",
      description: "Français"
    },
    {
      key: "help",
      icon: HelpCircle,
      label: "Aide & Support",
      description: "FAQ et contact"
    }
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Mon Profil</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        {user?.role === "psychologue" && !user.is_approved && (
          <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4 mb-6">
            <Clock className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <p className="text-sm text-foreground">
              Votre candidature en tant que psychologue est en attente de validation par un administrateur. Vous
              recevrez un email dès qu&apos;elle sera traitée. Vous pourrez publier des ressources et exercices une
              fois votre compte validé.
            </p>
          </div>
        )}

        {/* Profile Card */}
        <Card className="mb-6 border-none shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20">
                <AvatarFallback className="bg-primary/20 text-primary text-2xl font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <h2 className="text-xl font-semibold text-foreground">{displayName}</h2>
                <p className="text-sm text-muted-foreground">{user?.email || user?.phone_number}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                    {user?.auth_provider === "google" ? "Connecté via Google" : "Membre Aletcare"}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="border-none shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold text-primary">{user?.sessions_count ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Séances</p>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold text-primary">{user?.active_days_count ?? 0}</p>
              <p className="text-xs text-muted-foreground mt-1">Jours actifs</p>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-semibold text-primary">
                {user && user.current_streak > 0 ? `🔥 ${user.current_streak}` : "0"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">Série</p>
            </CardContent>
          </Card>
        </div>

        {/* Settings */}
        <h3 className="text-sm font-medium text-muted-foreground mb-3 uppercase tracking-wide">
          Paramètres
        </h3>

        <Card className="mb-4 border-none shadow-sm">
          <CardContent className="p-0">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Notifications</p>
                  <p className="text-xs text-muted-foreground">Rappels et messages</p>
                </div>
              </div>
              <Switch checked={notifications} onCheckedChange={setNotifications} />
            </div>

            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
                  <Moon className="w-5 h-5 text-accent-foreground" />
                </div>
                <div>
                  <p className="font-medium text-foreground">Mode sombre</p>
                  <p className="text-xs text-muted-foreground">Apparence de l&apos;app</p>
                </div>
              </div>
              <Switch
                checked={mounted && theme === "dark"}
                onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
              />
            </div>
          </CardContent>
        </Card>

        {/* Menu Items */}
        <Card className="mb-6 border-none shadow-sm">
          <CardContent className="p-0">
            {menuItems.map((item, index) => (
              <button
                key={item.label}
                onClick={() => setSection(item.key)}
                className={`w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors ${
                  index < menuItems.length - 1 ? "border-b border-border" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                    <item.icon className="w-5 h-5 text-secondary-foreground" />
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-xs text-muted-foreground">{item.description}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground" />
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Logout */}
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 p-4 text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Se déconnecter</span>
        </button>
      </div>
    </div>
  )
}

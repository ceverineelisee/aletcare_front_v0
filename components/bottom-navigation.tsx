"use client"

import { Home, Heart, Users, BookOpen, User } from "lucide-react"

interface BottomNavigationProps {
  activeScreen: string
  onNavigate: (screen: string) => void
}

export function BottomNavigation({ activeScreen, onNavigate }: BottomNavigationProps) {
  const navItems = [
    { id: "home", icon: Home, label: "Accueil" },
    { id: "wellness", icon: Heart, label: "Bien-être" },
    { id: "specialists", icon: Users, label: "Experts" },
    { id: "resources", icon: BookOpen, label: "Ressources" },
    { id: "profile", icon: User, label: "Profil" }
  ]

  return (
    <nav className="absolute bottom-0 left-0 right-0 bg-card border-t border-border px-2 pb-6 pt-2">
      <div className="flex justify-around">
        {navItems.map((item) => {
          const isActive = activeScreen === item.id
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex flex-col items-center gap-1 py-2 px-3 rounded-xl transition-colors ${
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? "stroke-[2.5]" : ""}`} />
              <span className="text-xs font-medium">{item.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

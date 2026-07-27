"use client"

import { useState } from "react"
import { MobileFrame } from "./mobile-frame"
import { BottomNavigation } from "./bottom-navigation"
import { OnboardingScreen } from "./screens/onboarding-screen"
import { AuthScreen } from "./screens/auth-screen"
import { HomeScreen } from "./screens/home-screen"
import { MoodScreen } from "./screens/mood-screen"
import { WellnessScreen } from "./screens/wellness-screen"
import { ResourcesScreen } from "./screens/resources-screen"
import { ProfileScreen } from "./screens/profile-screen"
import { AppointmentsScreen } from "./screens/appointments-screen"
import { SpecialistsScreen } from "./screens/specialists-screen"
import { EmergencyScreen } from "./screens/emergency-screen"
import { AIAssistantScreen } from "./screens/ai-assistant-screen"
import { HelpSupportScreen } from "./screens/help-support-screen"
import { AuthProvider, useAuth } from "@/lib/auth-context"
import { Loader2 } from "lucide-react"

function AletcareAppContent() {
  const [showOnboarding, setShowOnboarding] = useState(true)
  const [activeScreen, setActiveScreen] = useState("home")
  const [specialistsSearchQuery, setSpecialistsSearchQuery] = useState<string | undefined>(undefined)
  const [selectedMood, setSelectedMood] = useState("😊")
  const { user, isAuthenticated, isLoading } = useAuth()

  const handleNavigate = (screen: string) => {
    setActiveScreen(screen)
  }

  const handleBack = () => {
    setActiveScreen("home")
  }

  const handleNavigateToSpecialists = (searchQuery?: string) => {
    setSpecialistsSearchQuery(searchQuery)
    setActiveScreen("specialists")
  }

  const handleSelectMood = (mood: string) => {
    setSelectedMood(mood)
    setActiveScreen("mood")
  }

  const renderScreen = () => {
    switch (activeScreen) {
      case "home":
        return <HomeScreen onNavigate={handleNavigate} onSelectMood={handleSelectMood} userName={user?.name} />
      case "mood":
        return <MoodScreen mood={selectedMood} onBack={handleBack} onNavigate={handleNavigate} />
      case "wellness":
        return <WellnessScreen onBack={handleBack} />
      case "resources":
        return <ResourcesScreen onBack={handleBack} />
      case "profile":
        return <ProfileScreen onBack={handleBack} />
      case "appointments":
        return <AppointmentsScreen onBack={handleBack} />
      case "specialists":
        return <SpecialistsScreen onBack={handleBack} initialSearchQuery={specialistsSearchQuery} />
      case "emergency":
        return <EmergencyScreen onBack={handleBack} onNavigate={handleNavigate} />
      case "ai-assistant":
        return <AIAssistantScreen onBack={handleBack} onNavigateToSpecialists={handleNavigateToSpecialists} />
      case "help":
        return <HelpSupportScreen onBack={handleBack} />
      default:
        return <HomeScreen onNavigate={handleNavigate} onSelectMood={handleSelectMood} />
    }
  }

  // Show bottom nav only on main screens
  const showBottomNav = ["home", "wellness", "specialists", "resources", "profile"].includes(activeScreen)

  return (
    <MobileFrame>
      {showOnboarding ? (
        <OnboardingScreen onComplete={() => setShowOnboarding(false)} />
      ) : isLoading ? (
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
        </div>
      ) : !isAuthenticated ? (
        <AuthScreen />
      ) : (
        <div className="relative h-full">
          {renderScreen()}
          {showBottomNav && (
            <BottomNavigation
              activeScreen={activeScreen}
              onNavigate={handleNavigate}
            />
          )}
        </div>
      )}
    </MobileFrame>
  )
}

export function AletcareApp() {
  return (
    <AuthProvider>
      <AletcareAppContent />
    </AuthProvider>
  )
}

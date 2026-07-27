"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Heart, Shield, Users, Leaf, Sparkles, TriangleAlert, ChevronRight } from "lucide-react"

interface OnboardingScreenProps {
  onComplete: () => void
}

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentSlide, setCurrentSlide] = useState(0)

  const slides = [
    {
      icon: Heart,
      title: "Bienvenue sur ALETCARE",
      subtitle: "Votre bien-être mental compte",
      description: "Une application conçue pour vous accompagner dans votre parcours vers une meilleure santé mentale, adaptée à la culture gabonaise.",
      color: "bg-primary/10 text-primary"
    },
    {
      icon: Shield,
      title: "Confidentialité totale",
      subtitle: "Votre vie privée est protégée",
      description: "Toutes vos conversations et données sont sécurisées. Parlez librement, sans jugement, en toute confiance.",
      color: "bg-accent/20 text-accent-foreground"
    },
    {
      icon: Leaf,
      title: "Bien-être & Ressources",
      subtitle: "Des contenus publiés par nos psychologues",
      description: "Exercices de respiration et de méditation, articles et vidéos : des contenus vérifiés, disponibles à tout moment dans les onglets Bien-être et Ressources.",
      color: "bg-secondary text-secondary-foreground"
    },
    {
      icon: Users,
      title: "Trouvez votre psychologue",
      subtitle: "Des professionnels vérifiés",
      description: "Parcourez les profils dans l'onglet Experts et réservez un rendez-vous — vidéo, téléphone ou en présentiel — depuis l'onglet Rendez-vous.",
      color: "bg-primary/10 text-primary"
    },
    {
      icon: Sparkles,
      title: "Un assistant pour vous orienter",
      subtitle: "Vous ne savez pas par où commencer ?",
      description: "Discutez avec l'assistant IA depuis l'écran d'accueil : il vous écoute et vous oriente vers le psychologue le plus adapté à votre situation.",
      color: "bg-accent/20 text-accent-foreground"
    },
    {
      icon: TriangleAlert,
      title: "En cas d'urgence",
      subtitle: "Vous n'êtes jamais seul(e)",
      description: "L'écran Urgence, accessible depuis l'accueil, vous donne un accès direct aux numéros d'urgence gabonais et à un psychologue disponible rapidement.",
      color: "bg-destructive/10 text-destructive"
    }
  ]

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1)
    } else {
      onComplete()
    }
  }

  const currentSlideData = slides[currentSlide]

  return (
    <div className="flex flex-col h-full px-6 py-8">
      {/* Skip Button */}
      <div className="flex justify-end">
        <button 
          onClick={onComplete}
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          Passer
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        {/* Icon */}
        <div className={`w-32 h-32 rounded-full ${currentSlideData.color} flex items-center justify-center mb-8`}>
          <currentSlideData.icon className="w-16 h-16" />
        </div>

        {/* Decorative Pattern - Gabonese inspired */}
        <div className="flex gap-1 mb-6">
          <div className="w-2 h-8 rounded-full bg-primary/20" />
          <div className="w-2 h-6 rounded-full bg-accent/30" />
          <div className="w-2 h-10 rounded-full bg-primary/30" />
          <div className="w-2 h-4 rounded-full bg-accent/20" />
          <div className="w-2 h-8 rounded-full bg-primary/20" />
        </div>

        {/* Text */}
        <h1 className="text-2xl font-semibold text-foreground mb-2 text-balance">
          {currentSlideData.title}
        </h1>
        <p className="text-primary font-medium mb-4">{currentSlideData.subtitle}</p>
        <p className="text-muted-foreground leading-relaxed text-balance">
          {currentSlideData.description}
        </p>
      </div>

      {/* Progress & Navigation */}
      <div className="space-y-6">
        {/* Dots */}
        <div className="flex justify-center gap-2">
          {slides.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentSlide(index)}
              className={`h-2 rounded-full transition-all ${
                index === currentSlide 
                  ? "w-8 bg-primary" 
                  : "w-2 bg-muted-foreground/30"
              }`}
            />
          ))}
        </div>

        {/* Button */}
        <Button 
          onClick={handleNext}
          className="w-full py-6 text-base rounded-2xl"
        >
          {currentSlide === slides.length - 1 ? (
            "Commencer"
          ) : (
            <>
              Suivant
              <ChevronRight className="w-5 h-5 ml-1" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}

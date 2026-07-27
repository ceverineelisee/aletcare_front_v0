"use client"

import { ArrowLeft, Star, MapPin, Clock, Video, Phone, Calendar, Search, BadgeCheck, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { listExperts, mediaUrl, type Expert } from "@/lib/api"
import { BookAppointmentScreen } from "./book-appointment-screen"

interface SpecialistsScreenProps {
  onBack: () => void
  initialSearchQuery?: string
}

function formatNextSlot(slot: Expert["next_available_slot"]) {
  if (!slot) return "Aucun créneau disponible"
  const date = new Date(`${slot.date}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)

  const time = slot.start_time.slice(0, 5)
  if (date.getTime() === today.getTime()) return `Disponible aujourd'hui, ${time}`
  if (date.getTime() === tomorrow.getTime()) return `Disponible demain, ${time}`
  return `Disponible ${date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}, ${time}`
}

export function SpecialistsScreen({ onBack, initialSearchQuery }: SpecialistsScreenProps) {
  const { accessToken } = useAuth()
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery ?? "")
  const [activeFilter, setActiveFilter] = useState("Tous")
  const [experts, setExperts] = useState<Expert[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [bookingExpert, setBookingExpert] = useState<Expert | null>(null)

  useEffect(() => {
    if (!accessToken) return
    setIsLoading(true)
    listExperts(accessToken)
      .then(setExperts)
      .catch(() => setError("Impossible de charger les experts"))
      .finally(() => setIsLoading(false))
  }, [accessToken])

  if (bookingExpert) {
    return (
      <BookAppointmentScreen
        expert={bookingExpert}
        onBack={() => setBookingExpert(null)}
        onBooked={() => setBookingExpert(null)}
      />
    )
  }

  const specialtyFilters = ["Tous", ...Array.from(new Set(experts.map((e) => e.specialty).filter(Boolean)))]

  const filteredExperts = experts.filter((expert) => {
    const matchesSearch =
      expert.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      expert.specialty.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = activeFilter === "Tous" || expert.specialty === activeFilter
    return matchesSearch && matchesFilter
  })

  return (
    <div className="h-full bg-background flex flex-col">
      {/* Header */}
      <div className="bg-primary text-primary-foreground px-4 pt-12 pb-6">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={onBack} className="p-1 hover:bg-primary/80 rounded-lg transition-colors">
            <ArrowLeft className="w-6 h-6" />
          </button>
          <div>
            <h1 className="text-xl font-bold">Nos Spécialistes</h1>
            <p className="text-primary-foreground/80 text-sm">Des professionnels qualifiés à votre écoute</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Rechercher un spécialiste..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-background text-foreground border-0"
          />
        </div>
      </div>

      {/* Filters */}
      {specialtyFilters.length > 1 && (
        <div className="px-4 py-3 border-b border-border">
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            {specialtyFilters.map((filter) => (
              <button
                key={filter}
                onClick={() => setActiveFilter(filter)}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                  activeFilter === filter
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Specialists List */}
      <div className="flex-1 overflow-y-auto px-4 py-4 pb-28 space-y-4">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-sm text-destructive text-center py-4">{error}</p>}

        {!isLoading && !error && (
          <p className="text-sm text-muted-foreground">
            {filteredExperts.length} spécialiste{filteredExperts.length > 1 ? "s" : ""} disponible
            {filteredExperts.length > 1 ? "s" : ""}
          </p>
        )}

        {!isLoading &&
          !error &&
          filteredExperts.map((expert) => {
            const initials = expert.name
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()

            return (
              <Card key={expert.id} className="overflow-hidden border-border/50 shadow-sm">
                <CardContent className="p-4">
                  {/* Top Section */}
                  <div className="flex gap-3 mb-3">
                    <Avatar className="w-16 h-16 bg-primary/10 text-primary border-2 border-primary/20">
                      <AvatarImage src={mediaUrl(expert.avatar) ?? undefined} />
                      <AvatarFallback className="text-lg font-semibold bg-primary/10 text-primary">
                        {initials}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-foreground truncate">{expert.name}</h3>
                        <BadgeCheck className="w-4 h-4 text-primary flex-shrink-0" />
                      </div>
                      {expert.specialty && <p className="text-sm text-primary font-medium">{expert.specialty}</p>}

                      {/* Rating */}
                      <div className="flex items-center gap-2 mt-1">
                        {expert.rating_average !== null ? (
                          <>
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                              <span className="text-sm font-medium">{expert.rating_average}</span>
                            </div>
                            <span className="text-sm text-muted-foreground">({expert.rating_count} avis)</span>
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">Aucun avis pour le moment</span>
                        )}
                        {expert.years_of_experience !== null && (
                          <span className="text-sm text-muted-foreground">• {expert.years_of_experience} ans</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {expert.bio && <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{expert.bio}</p>}

                  {/* Location & Workplace */}
                  {(expert.workplace || expert.city) && (
                    <div className="flex items-start gap-2 text-sm text-muted-foreground mb-2">
                      <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{[expert.workplace, expert.city].filter(Boolean).join(", ")}</span>
                    </div>
                  )}

                  {/* Languages */}
                  {expert.languages.length > 0 && (
                    <p className="text-sm text-muted-foreground mb-3">Langues: {expert.languages.join(", ")}</p>
                  )}

                  {/* Availability & Price */}
                  <div className="flex items-center justify-between mb-3 py-2 px-3 bg-secondary/50 rounded-lg">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-primary" />
                      <span
                        className={`text-sm font-medium ${
                          expert.next_available_slot ? "text-green-600" : "text-muted-foreground"
                        }`}
                      >
                        {formatNextSlot(expert.next_available_slot)}
                      </span>
                    </div>
                    {expert.consultation_price !== null && (
                      <span className="text-sm font-semibold text-primary">
                        {expert.consultation_price.toLocaleString("fr-FR")} FCFA
                      </span>
                    )}
                  </div>

                  {/* Consultation Types */}
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xs text-muted-foreground">Consultations:</span>
                    <div className="flex gap-2">
                      {expert.offers_video_consultation && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Video className="w-3.5 h-3.5" />
                          <span>Vidéo</span>
                        </div>
                      )}
                      {expert.offers_phone_consultation && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <Phone className="w-3.5 h-3.5" />
                          <span>Appel</span>
                        </div>
                      )}
                      {expert.offers_in_person_consultation && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Présentiel</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Button */}
                  <Button
                    className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                    disabled={!expert.next_available_slot}
                    onClick={() => setBookingExpert(expert)}
                  >
                    <Calendar className="w-4 h-4 mr-2" />
                    {expert.next_available_slot ? "Prendre rendez-vous" : "Aucun créneau disponible"}
                  </Button>
                </CardContent>
              </Card>
            )
          })}

        {!isLoading && !error && filteredExperts.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">Aucun spécialiste trouvé</p>
          </div>
        )}
      </div>
    </div>
  )
}

"use client"

import { useEffect, useState } from "react"
import { ArrowLeft, Calendar, Clock, Loader2, Phone, Video, MapPin, Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useAuth } from "@/lib/auth-context"
import { ApiError, bookAppointment, listAvailability, mediaUrl, type Appointment, type Expert } from "@/lib/api"

interface BookAppointmentScreenProps {
  expert: Expert
  onBack: () => void
  onBooked: () => void
}

const consultationIcon = { video: Video, phone: Phone, in_person: MapPin }
const consultationLabel = { video: "Vidéo", phone: "Téléphone", in_person: "En personne" }

function formatDate(dateStr: string) {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
}

export function BookAppointmentScreen({ expert, onBack, onBooked }: BookAppointmentScreenProps) {
  const { accessToken } = useAuth()
  const [slots, setSlots] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [bookingId, setBookingId] = useState<string | null>(null)
  const [bookedId, setBookedId] = useState<string | null>(null)

  useEffect(() => {
    if (!accessToken) return
    setIsLoading(true)
    listAvailability(accessToken, expert.id)
      .then(setSlots)
      .catch(() => setError("Impossible de charger les créneaux"))
      .finally(() => setIsLoading(false))
  }, [accessToken, expert.id])

  const handleBook = async (slotId: string) => {
    if (!accessToken) return
    setError(null)
    setBookingId(slotId)
    try {
      await bookAppointment(accessToken, slotId)
      setBookedId(slotId)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de réserver ce créneau")
    } finally {
      setBookingId(null)
    }
  }

  const initials = expert.name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  if (bookedId) {
    return (
      <div className="flex flex-col h-full items-center justify-center text-center px-6">
        <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-4">
          <Check className="w-8 h-8" />
        </div>
        <h1 className="text-xl font-semibold text-foreground">Rendez-vous confirmé</h1>
        <p className="text-muted-foreground text-sm mt-2 text-balance">
          Votre rendez-vous avec {expert.name} est réservé. Retrouvez-le dans l'onglet Rendez-vous.
        </p>
        <Button className="mt-6 rounded-2xl" onClick={onBooked}>
          Voir mes rendez-vous
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Prendre rendez-vous</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <div className="flex items-center gap-3 mb-6">
          <Avatar className="w-14 h-14">
            <AvatarImage src={mediaUrl(expert.avatar) ?? undefined} />
            <AvatarFallback className="bg-primary/20 text-primary font-semibold">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{expert.name}</p>
            {expert.specialty && <p className="text-sm text-muted-foreground">{expert.specialty}</p>}
          </div>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-sm text-destructive text-center py-2">{error}</p>}

        {!isLoading && slots.length === 0 && !error && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">Aucun créneau disponible pour le moment</p>
          </div>
        )}

        <div className="space-y-3">
          {slots.map((slot) => {
            const Icon = consultationIcon[slot.consultation_type]
            return (
              <Card key={slot.id} className="border-none shadow-sm">
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-foreground capitalize">
                      <Calendar className="w-4 h-4 text-primary" />
                      {formatDate(slot.date)}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {slot.start_time.slice(0, 5)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Icon className="w-3.5 h-3.5" />
                        {consultationLabel[slot.consultation_type]}
                      </span>
                    </div>
                  </div>
                  <Button size="sm" className="rounded-xl" disabled={bookingId === slot.id} onClick={() => handleBook(slot.id)}>
                    {bookingId === slot.id && <Loader2 className="w-4 h-4 animate-spin mr-1.5" />}
                    Réserver
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

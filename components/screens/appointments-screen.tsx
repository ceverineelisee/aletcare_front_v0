"use client"

import { ArrowLeft, Calendar, Clock, Video, Phone, MapPin, Plus, Loader2, Trash2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import {
  cancelAppointment,
  deleteAvailability,
  listMyAppointments,
  mediaUrl,
  type Appointment,
} from "@/lib/api"
import { AddAvailabilityScreen } from "./add-availability-screen"

interface AppointmentsScreenProps {
  onBack: () => void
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

export function AppointmentsScreen({ onBack }: AppointmentsScreenProps) {
  const { user, accessToken } = useAuth()
  const isPsychologist = user?.role === "psychologue"

  const [activeTab, setActiveTab] = useState<"upcoming" | "past">("upcoming")
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actioningId, setActioningId] = useState<string | null>(null)
  const [showAddAvailability, setShowAddAvailability] = useState(false)

  const loadAppointments = () => {
    if (!accessToken) return
    setIsLoading(true)
    setError(null)
    listMyAppointments(accessToken)
      .then(setAppointments)
      .catch(() => setError("Impossible de charger les rendez-vous"))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadAppointments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  if (showAddAvailability) {
    return (
      <AddAvailabilityScreen
        onBack={() => setShowAddAvailability(false)}
        onCreated={() => {
          setShowAddAvailability(false)
          loadAppointments()
        }}
      />
    )
  }

  const handleCancel = async (id: string) => {
    if (!accessToken) return
    setActioningId(id)
    try {
      await cancelAppointment(accessToken, id)
      loadAppointments()
    } catch {
      setError("Impossible d'annuler ce rendez-vous")
    } finally {
      setActioningId(null)
    }
  }

  const handleDeleteSlot = async (id: string) => {
    if (!accessToken) return
    setActioningId(id)
    try {
      await deleteAvailability(accessToken, id)
      loadAppointments()
    } catch {
      setError("Impossible de supprimer ce créneau")
    } finally {
      setActioningId(null)
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const upcoming = appointments.filter((a) => a.date >= today && a.status !== "cancelled")
  const past = appointments.filter((a) => a.date < today || a.status === "cancelled")
  const displayed = activeTab === "upcoming" ? upcoming : past

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
          <h1 className="text-xl font-semibold text-foreground">Rendez-vous</h1>
        </div>
        {isPsychologist && (
          <Button size="icon" variant="outline" className="rounded-full" onClick={() => setShowAddAvailability(true)}>
            <Plus className="w-4 h-4" />
          </Button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        {/* Tabs */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab("upcoming")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "upcoming" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            À venir
          </button>
          <button
            onClick={() => setActiveTab("past")}
            className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "past" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            }`}
          >
            Passés / Annulés
          </button>
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-sm text-destructive text-center py-4">{error}</p>}

        {!isLoading && !error && displayed.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">
              {activeTab === "upcoming" ? "Aucun rendez-vous à venir" : "Aucun rendez-vous passé"}
            </p>
            {isPsychologist && activeTab === "upcoming" && (
              <p className="text-sm text-muted-foreground mt-1">
                Ajoutez un créneau disponible avec le bouton +.
              </p>
            )}
          </div>
        )}

        {/* Appointments List */}
        <div className="space-y-3">
          {displayed.map((apt) => {
            const person = isPsychologist ? apt.patient : apt.psychologist
            const Icon = consultationIcon[apt.consultation_type]
            const initials = (person?.name || "?")
              .split(" ")
              .map((part) => part[0])
              .join("")
              .slice(0, 2)
              .toUpperCase()

            return (
              <Card key={apt.id} className="border-none shadow-sm">
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    <Avatar className="w-14 h-14">
                      <AvatarImage src={mediaUrl(person?.avatar) ?? undefined} />
                      <AvatarFallback className="bg-primary/20 text-primary font-medium">
                        {apt.status === "available" ? <Calendar className="w-5 h-5" /> : initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      {apt.status === "available" ? (
                        <h4 className="font-medium text-foreground">Créneau disponible</h4>
                      ) : (
                        <>
                          <h4 className="font-medium text-foreground">{person?.name}</h4>
                          {person?.specialty && <p className="text-sm text-muted-foreground">{person.specialty}</p>}
                        </>
                      )}
                      <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          <span className="capitalize">{formatDate(apt.date)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{apt.start_time.slice(0, 5)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-accent/20 text-accent-foreground">
                          <Icon className="w-3 h-3" />
                          {consultationLabel[apt.consultation_type]}
                        </span>
                        {apt.status === "cancelled" && (
                          <span className="text-xs px-2 py-1 rounded-full bg-destructive/10 text-destructive">
                            Annulé
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {activeTab === "upcoming" && (
                    <div className="flex gap-2 mt-4">
                      {apt.status === "booked" && (
                        <Button
                          variant="outline"
                          className="flex-1"
                          disabled={actioningId === apt.id}
                          onClick={() => handleCancel(apt.id)}
                        >
                          {actioningId === apt.id && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                          Annuler
                        </Button>
                      )}
                      {apt.status === "available" && isPsychologist && (
                        <Button
                          variant="outline"
                          className="flex-1 text-destructive border-destructive/30 hover:bg-destructive/10"
                          disabled={actioningId === apt.id}
                          onClick={() => handleDeleteSlot(apt.id)}
                        >
                          {actioningId === apt.id ? (
                            <Loader2 className="w-4 h-4 animate-spin mr-2" />
                          ) : (
                            <Trash2 className="w-4 h-4 mr-2" />
                          )}
                          Supprimer le créneau
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}

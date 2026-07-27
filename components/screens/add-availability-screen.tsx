"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"
import { ApiError, createAvailability, type ConsultationType } from "@/lib/api"

interface AddAvailabilityScreenProps {
  onBack: () => void
  onCreated: () => void
}

export function AddAvailabilityScreen({ onBack, onCreated }: AddAvailabilityScreenProps) {
  const { user, accessToken } = useAuth()

  const availableTypes: { value: ConsultationType; label: string }[] = [
    ...(user?.offers_video_consultation ? [{ value: "video" as ConsultationType, label: "Vidéo" }] : []),
    ...(user?.offers_phone_consultation ? [{ value: "phone" as ConsultationType, label: "Téléphone" }] : []),
    ...(user?.offers_in_person_consultation ? [{ value: "in_person" as ConsultationType, label: "Présentiel" }] : []),
  ]

  const [date, setDate] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  const [consultationType, setConsultationType] = useState<ConsultationType | "">(availableTypes[0]?.value ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!accessToken) {
      setError("Non authentifié")
      return
    }
    if (!consultationType) {
      setError("Configurez d'abord vos types de consultation dans votre profil")
      return
    }

    setIsSubmitting(true)
    try {
      await createAvailability(accessToken, {
        date,
        start_time: startTime,
        end_time: endTime,
        consultation_type: consultationType,
      })
      onCreated()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de créer le créneau")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Nouveau créneau</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        {availableTypes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Vous n'avez activé aucun type de consultation. Mettez à jour vos informations personnelles (vidéo,
            téléphone ou présentiel) avant de créer un créneau.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="slot-date">Date</Label>
              <Input id="slot-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="slot-start">Début</Label>
                <Input
                  id="slot-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="slot-end">Fin</Label>
                <Input id="slot-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} required />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Type de consultation</Label>
              <div className="flex gap-2 p-[3px] bg-muted rounded-lg">
                {availableTypes.map((type) => (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setConsultationType(type.value)}
                    className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-colors ${
                      consultationType === type.value ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {type.label}
                  </button>
                ))}
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full rounded-2xl" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Créer le créneau
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}

"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"

interface ProfessionalProfileScreenProps {
  onBack: () => void
}

export function ProfessionalProfileScreen({ onBack }: ProfessionalProfileScreenProps) {
  const { user, updateProfile } = useAuth()

  const [bio, setBio] = useState(user?.bio ?? "")
  const [specialty, setSpecialty] = useState(user?.specialty ?? "")
  const [workplace, setWorkplace] = useState(user?.workplace ?? "")
  const [city, setCity] = useState(user?.city ?? "")
  const [languages, setLanguages] = useState((user?.languages ?? []).join(", "))
  const [yearsOfExperience, setYearsOfExperience] = useState(
    user?.years_of_experience != null ? String(user.years_of_experience) : "",
  )
  const [consultationPrice, setConsultationPrice] = useState(
    user?.consultation_price != null ? String(user.consultation_price) : "",
  )
  const [offersVideo, setOffersVideo] = useState(user?.offers_video_consultation ?? false)
  const [offersPhone, setOffersPhone] = useState(user?.offers_phone_consultation ?? false)
  const [offersInPerson, setOffersInPerson] = useState(user?.offers_in_person_consultation ?? false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    setIsSubmitting(true)
    try {
      await updateProfile({
        bio,
        specialty,
        workplace,
        city,
        languages: languages
          .split(",")
          .map((lang) => lang.trim())
          .filter(Boolean),
        years_of_experience: yearsOfExperience ? Number(yearsOfExperience) : null,
        consultation_price: consultationPrice ? Number(consultationPrice) : null,
        offers_video_consultation: offersVideo,
        offers_phone_consultation: offersPhone,
        offers_in_person_consultation: offersInPerson,
      })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de mettre à jour le profil")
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
        <h1 className="text-xl font-semibold text-foreground">Profil professionnel</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <p className="text-sm text-muted-foreground mb-4">
          Ces informations apparaissent dans l&apos;onglet Experts. Activez au moins un type de consultation pour
          pouvoir créer des créneaux de rendez-vous.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pro-specialty">Spécialité</Label>
            <Input
              id="pro-specialty"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              placeholder="Ex: Anxiété, Thérapie familiale"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pro-bio">Bio</Label>
            <Textarea
              id="pro-bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Présentez-vous en quelques phrases"
              className="min-h-24"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pro-workplace">Lieu d&apos;exercice</Label>
            <Input
              id="pro-workplace"
              value={workplace}
              onChange={(e) => setWorkplace(e.target.value)}
              placeholder="Ex: Cabinet Santé Mentale"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pro-city">Ville</Label>
            <Input id="pro-city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ex: Libreville" />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pro-languages">Langues parlées</Label>
            <Input
              id="pro-languages"
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
              placeholder="Ex: Français, Anglais"
            />
            <p className="text-xs text-muted-foreground">Séparez les langues par une virgule.</p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pro-experience">Années d&apos;expérience</Label>
              <Input
                id="pro-experience"
                type="number"
                min={0}
                value={yearsOfExperience}
                onChange={(e) => setYearsOfExperience(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pro-price">Prix (FCFA)</Label>
              <Input
                id="pro-price"
                type="number"
                min={0}
                value={consultationPrice}
                onChange={(e) => setConsultationPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Types de consultation proposés</Label>
            <div className="rounded-2xl border border-border divide-y divide-border">
              <div className="flex items-center justify-between p-4">
                <span className="text-sm text-foreground">Vidéo</span>
                <Switch checked={offersVideo} onCheckedChange={setOffersVideo} />
              </div>
              <div className="flex items-center justify-between p-4">
                <span className="text-sm text-foreground">Téléphone</span>
                <Switch checked={offersPhone} onCheckedChange={setOffersPhone} />
              </div>
              <div className="flex items-center justify-between p-4">
                <span className="text-sm text-foreground">Présentiel</span>
                <Switch checked={offersInPerson} onCheckedChange={setOffersInPerson} />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-primary">Profil professionnel mis à jour.</p>}

          <Button type="submit" className="w-full rounded-2xl" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Enregistrer
          </Button>
        </form>
      </div>
    </div>
  )
}

"use client"

import { useState, type FormEvent } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"

interface PersonalInfoScreenProps {
  onBack: () => void
}

export function PersonalInfoScreen({ onBack }: PersonalInfoScreenProps) {
  const { user, updateProfile, changePassword } = useAuth()
  const [name, setName] = useState(user?.name ?? "")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSuccess, setPasswordSuccess] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(false)
    setIsSubmitting(true)
    try {
      await updateProfile({ name })
      setSuccess(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de mettre à jour le profil")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault()
    setPasswordError(null)
    setPasswordSuccess(false)
    setIsChangingPassword(true)
    try {
      await changePassword(currentPassword, newPassword)
      setPasswordSuccess(true)
      setCurrentPassword("")
      setNewPassword("")
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : "Impossible de changer le mot de passe")
    } finally {
      setIsChangingPassword(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Informations personnelles</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="personal-name">Nom</Label>
            <Input id="personal-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="personal-email">Email</Label>
            <Input id="personal-email" value={user?.email ?? ""} disabled />
            <p className="text-xs text-muted-foreground">L'email n'est pas modifiable pour l'instant.</p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="personal-phone">Téléphone</Label>
            <Input id="personal-phone" value={user?.phone_number ?? ""} disabled />
            <p className="text-xs text-muted-foreground">Le numéro de téléphone n'est pas modifiable pour l'instant.</p>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}
          {success && <p className="text-sm text-primary">Profil mis à jour.</p>}

          <Button type="submit" className="w-full rounded-2xl" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
            Enregistrer
          </Button>
        </form>

        {user?.auth_provider !== "google" && (
          <>
            <div className="h-px bg-border my-8" />

            <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wide">
              Changer le mot de passe
            </h2>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password">Mot de passe actuel</Label>
                <Input
                  id="current-password"
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">Nouveau mot de passe</Label>
                <Input
                  id="new-password"
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">8 caractères minimum</p>
              </div>

              {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
              {passwordSuccess && <p className="text-sm text-primary">Mot de passe modifié avec succès.</p>}

              <Button type="submit" variant="outline" className="w-full rounded-2xl" disabled={isChangingPassword}>
                {isChangingPassword && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Changer le mot de passe
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

"use client"

import { useState } from "react"
import { ArrowLeft, Loader2, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"

interface PrivacyScreenProps {
  onBack: () => void
}

export function PrivacyScreen({ onBack }: PrivacyScreenProps) {
  const { deleteAccount } = useAuth()
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDelete = async () => {
    setError(null)
    setIsDeleting(true)
    try {
      await deleteAccount()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de supprimer le compte")
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground">Confidentialité</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-6">
        <div className="flex items-start gap-3 rounded-2xl bg-primary/5 p-4">
          <ShieldCheck className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-sm text-muted-foreground text-balance">
            Vos échanges avec les psychologues sont confidentiels. Aletcare ne partage jamais vos données de santé à
            des fins commerciales. Consultez notre politique de confidentialité complète pour le détail du
            traitement de vos données.
          </p>
        </div>

        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wide mb-3">Vos données</h2>
          <ul className="space-y-2 text-sm text-muted-foreground list-disc list-inside">
            <li>Vous pouvez demander une copie de vos données à tout moment.</li>
            <li>Vous pouvez demander la rectification de vos informations.</li>
            <li>Vous pouvez supprimer votre compte, ce qui désactive votre accès à l'application.</li>
          </ul>
        </div>

        <div className="pt-4 border-t border-border">
          <h2 className="text-sm font-medium text-destructive uppercase tracking-wide mb-3">Zone sensible</h2>
          {error && <p className="text-sm text-destructive mb-3">{error}</p>}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="w-full rounded-2xl border-destructive/30 text-destructive hover:bg-destructive/10">
                <Trash2 className="w-4 h-4 mr-2" />
                Supprimer mon compte
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Supprimer votre compte ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Cette action désactivera votre compte et vous déconnectera. Cette action ne peut pas être annulée
                  depuis l'application.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Annuler</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={isDeleting}
                  className="bg-destructive text-white hover:bg-destructive/90"
                >
                  {isDeleting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                  Supprimer définitivement
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  )
}

"use client"

import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"
import { ArrowLeft, Loader2, Mail, Phone } from "lucide-react"

interface ForgotPasswordScreenProps {
  onBack: () => void
  onDone: () => void
}

type Method = "email" | "phone"

export function ForgotPasswordScreen({ onBack, onDone }: ForgotPasswordScreenProps) {
  const { forgotPassword, resetPassword } = useAuth()

  const [method, setMethod] = useState<Method>("email")
  const [step, setStep] = useState<"request" | "reset">("request")
  const [identifier, setIdentifier] = useState("")
  const [code, setCode] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const errorMessage = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) return err.message
    if (err instanceof Error) return err.message
    return fallback
  }

  const target = method === "email" ? { email: identifier } : { phone_number: identifier }

  const handleRequestCode = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await forgotPassword(target)
      setMessage("Si un compte existe avec ces informations, un code de réinitialisation a été envoyé.")
      setStep("reset")
    } catch (err) {
      setError(errorMessage(err, "Impossible d'envoyer le code"))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await resetPassword({ ...target, code, new_password: newPassword })
      onDone()
    } catch (err) {
      setError(errorMessage(err, "Code invalide ou expiré"))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full px-6 py-8 overflow-y-auto">
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
      >
        <ArrowLeft className="w-4 h-4" />
        Retour
      </button>

      <div className="flex flex-col items-center text-center mb-6">
        <h1 className="text-xl font-semibold text-foreground text-balance">Mot de passe oublié</h1>
        <p className="text-muted-foreground text-sm mt-1 text-balance">
          {step === "request"
            ? "Recevez un code de réinitialisation par email ou SMS"
            : "Entrez le code reçu et votre nouveau mot de passe"}
        </p>
      </div>

      {step === "request" ? (
        <>
          <div className="flex gap-2 mb-4 p-[3px] bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => setMethod("email")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                method === "email" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              <Mail className="w-4 h-4" />
              Email
            </button>
            <button
              type="button"
              onClick={() => setMethod("phone")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                method === "phone" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              <Phone className="w-4 h-4" />
              Téléphone
            </button>
          </div>

          <form onSubmit={handleRequestCode} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-identifier">{method === "email" ? "Email" : "Numéro de téléphone"}</Label>
              <Input
                id="forgot-identifier"
                type={method === "email" ? "email" : "tel"}
                placeholder={method === "email" ? "vous@email.com" : "+241 XX XX XX XX"}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full py-6 rounded-2xl" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Envoyer le code
            </Button>
          </form>
        </>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-6 flex-1 flex flex-col">
          {message && <p className="text-sm text-muted-foreground text-center text-balance">{message}</p>}

          <div className="flex justify-center">
            <InputOTP maxLength={6} value={code} onChange={setCode}>
              <InputOTPGroup>
                <InputOTPSlot index={0} />
                <InputOTPSlot index={1} />
                <InputOTPSlot index={2} />
                <InputOTPSlot index={3} />
                <InputOTPSlot index={4} />
                <InputOTPSlot index={5} />
              </InputOTPGroup>
            </InputOTP>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="forgot-new-password">Nouveau mot de passe</Label>
            <Input
              id="forgot-new-password"
              type="password"
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <p className="text-xs text-muted-foreground">8 caractères minimum</p>
          </div>

          {error && <p className="text-sm text-destructive text-center">{error}</p>}

          <div className="mt-auto space-y-3">
            <Button
              type="submit"
              className="w-full py-6 rounded-2xl"
              disabled={isSubmitting || code.length < 6 || newPassword.length < 8}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Réinitialiser le mot de passe
            </Button>
            <button
              type="button"
              onClick={() => setStep("request")}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Retour
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

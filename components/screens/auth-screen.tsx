"use client"

import { useState, type FormEvent } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { useAuth } from "@/lib/auth-context"
import { ApiError } from "@/lib/api"
import { signInWithGoogle } from "@/lib/google-auth"
import { PsychologistApplyScreen } from "./psychologist-apply-screen"
import { ForgotPasswordScreen } from "./forgot-password-screen"
import { Loader2, Mail, Phone } from "lucide-react"

type Mode = "login" | "signup"
type Method = "email" | "phone"

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.88-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.6 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z"
      />
    </svg>
  )
}

export function AuthScreen() {
  const { loginEmail, loginPhone, loginGoogle, sendCode, completeRegistration } = useAuth()

  const [mode, setMode] = useState<Mode>("login")
  const [method, setMethod] = useState<Method>("email")
  const [step, setStep] = useState<"form" | "otp">("form")
  const [showPsychApply, setShowPsychApply] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)

  const [name, setName] = useState("")
  const [identifier, setIdentifier] = useState("")
  const [password, setPassword] = useState("")
  const [code, setCode] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const switchMode = (nextMode: Mode) => {
    setMode(nextMode)
    setStep("form")
    setError(null)
    setCode("")
  }

  const switchMethod = (nextMethod: Method) => {
    setMethod(nextMethod)
    setError(null)
  }

  const errorMessage = (err: unknown, fallback: string) => {
    if (err instanceof ApiError) return err.message
    if (err instanceof Error) return err.message
    return fallback
  }

  const handleGoogle = async () => {
    setError(null)
    setIsGoogleLoading(true)
    try {
      const idToken = await signInWithGoogle()
      await loginGoogle(idToken)
    } catch (err) {
      setError(errorMessage(err, "Connexion Google impossible"))
    } finally {
      setIsGoogleLoading(false)
    }
  }

  const handleSubmitForm = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      if (mode === "login") {
        if (method === "email") {
          await loginEmail(identifier, password)
        } else {
          await loginPhone(identifier, password)
        }
      } else {
        await sendCode(method === "email" ? { email: identifier } : { phone_number: identifier })
        setStep("otp")
      }
    } catch (err) {
      setError(errorMessage(err, "Une erreur est survenue"))
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleVerifyCode = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await completeRegistration({
        ...(method === "email" ? { email: identifier } : { phone_number: identifier }),
        code,
        password,
        name,
      })
    } catch (err) {
      setError(errorMessage(err, "Code invalide ou expiré"))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (showPsychApply) {
    return <PsychologistApplyScreen onBack={() => setShowPsychApply(false)} />
  }

  if (showForgotPassword) {
    return (
      <ForgotPasswordScreen
        onBack={() => setShowForgotPassword(false)}
        onDone={() => setShowForgotPassword(false)}
      />
    )
  }

  return (
    <div className="flex flex-col h-full px-6 py-8 overflow-y-auto">
      <div className="flex flex-col items-center text-center mb-6">
        <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4 overflow-hidden">
          <Image src="/aletcare_icon.png" alt="Aletcare" width={56} height={56} className="object-contain" />
        </div>
        <h1 className="text-2xl font-semibold text-foreground text-balance">ALETCARE</h1>
        <p className="text-muted-foreground text-sm mt-1">Votre compagnon de bien-être mental</p>
      </div>

      {step === "form" ? (
        <Tabs value={mode} onValueChange={(value) => switchMode(value as Mode)} className="w-full">
          <TabsList className="w-full mb-6">
            <TabsTrigger value="login" className="flex-1">
              Connexion
            </TabsTrigger>
            <TabsTrigger value="signup" className="flex-1">
              Inscription
            </TabsTrigger>
          </TabsList>

          <Button
            type="button"
            variant="outline"
            className="w-full py-6 rounded-2xl mb-4 gap-2"
            onClick={handleGoogle}
            disabled={isGoogleLoading}
          >
            {isGoogleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleIcon />}
            Continuer avec Google
          </Button>

          <div className="flex items-center gap-3 mb-4">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">ou</span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <div className="flex gap-2 mb-4 p-[3px] bg-muted rounded-lg">
            <button
              type="button"
              onClick={() => switchMethod("email")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                method === "email" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              <Mail className="w-4 h-4" />
              Email
            </button>
            <button
              type="button"
              onClick={() => switchMethod("phone")}
              className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                method === "phone" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              <Phone className="w-4 h-4" />
              Téléphone
            </button>
          </div>

          <TabsContent value="login" className="mt-0">
            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="login-identifier">{method === "email" ? "Email" : "Numéro de téléphone"}</Label>
                <Input
                  id="login-identifier"
                  type={method === "email" ? "email" : "tel"}
                  placeholder={method === "email" ? "vous@email.com" : "+241 XX XX XX XX"}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password">Mot de passe</Label>
                <Input
                  id="login-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full py-6 rounded-2xl" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Se connecter
              </Button>
              <button
                type="button"
                onClick={() => setShowForgotPassword(true)}
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Mot de passe oublié ?
              </button>
            </form>
          </TabsContent>

          <TabsContent value="signup" className="mt-0">
            <form onSubmit={handleSubmitForm} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Nom</Label>
                <Input
                  id="signup-name"
                  type="text"
                  placeholder="Votre nom"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-identifier">{method === "email" ? "Email" : "Numéro de téléphone"}</Label>
                <Input
                  id="signup-identifier"
                  type={method === "email" ? "email" : "tel"}
                  placeholder={method === "email" ? "vous@email.com" : "+241 XX XX XX XX"}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="signup-password">Mot de passe</Label>
                <Input
                  id="signup-password"
                  type="password"
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">8 caractères minimum</p>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full py-6 rounded-2xl" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Créer mon compte
              </Button>
            </form>
          </TabsContent>
        </Tabs>
      ) : null}

      {step === "form" && (
        <button
          type="button"
          onClick={() => setShowPsychApply(true)}
          className="w-full text-center text-sm text-muted-foreground hover:text-foreground transition-colors mt-6"
        >
          Vous êtes psychologue ? <span className="text-primary font-medium">Postulez ici</span>
        </button>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyCode} className="space-y-6 flex-1 flex flex-col">
          <div className="text-center">
            <p className="text-foreground font-medium mb-1">Entrez le code reçu</p>
            <p className="text-sm text-muted-foreground text-balance">
              Un code à 6 chiffres a été envoyé {method === "email" ? "à" : "au"} {identifier}
            </p>
          </div>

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

          {error && <p className="text-sm text-destructive text-center">{error}</p>}

          <div className="mt-auto space-y-3">
            <Button type="submit" className="w-full py-6 rounded-2xl" disabled={isSubmitting || code.length < 6}>
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Vérifier
            </Button>
            <button
              type="button"
              onClick={() => setStep("form")}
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

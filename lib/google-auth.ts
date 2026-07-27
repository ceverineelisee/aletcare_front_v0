import { SocialLogin } from "@capgo/capacitor-social-login"

const GOOGLE_WEB_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID || ""

let initPromise: Promise<void> | null = null

function ensureInitialized() {
  if (!initPromise) {
    if (!GOOGLE_WEB_CLIENT_ID) {
      initPromise = Promise.reject(
        new Error("NEXT_PUBLIC_GOOGLE_WEB_CLIENT_ID n'est pas configuré"),
      )
    } else {
      initPromise = SocialLogin.initialize({
        google: { webClientId: GOOGLE_WEB_CLIENT_ID },
      })
    }
  }
  return initPromise
}

export async function signInWithGoogle(): Promise<string> {
  await ensureInitialized()

  const response = await SocialLogin.login({
    provider: "google",
    options: { scopes: ["email", "profile"] },
  })

  const idToken = (response as { result?: { idToken?: string } }).result?.idToken
  if (!idToken) {
    throw new Error("Aucun jeton d'identité Google reçu")
  }
  return idToken
}

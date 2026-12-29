"use client"

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"
import { AccessShell } from "@/components/auth/access-shell"
import { authErrorMessage, AuthFeedback, checkAuth } from "@/components/auth/auth-errors"
import { Button } from "@/components/ui/button"

export default function GoogleCallbackPage() {
  const { isLoaded, isSignedIn } = useAuth()
  const { signIn } = useSignIn()
  const { signUp } = useSignUp()
  const started = useRef(false)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!isLoaded || started.current) return
    started.current = true

    async function finish() {
      if (isSignedIn) {
        window.location.replace("/dashboard/files")
        return
      }
      if (signUp.isTransferable) checkAuth(await signIn.create({ transfer: true }))
      if (signIn.status === "complete") {
        checkAuth(await signIn.finalize({ navigate: ({ decorateUrl, session }) => {
          if (session?.currentTask) throw new AuthFeedback("Sua conta exige uma etapa adicional. Volte ao login para continuar.")
          window.location.replace(decorateUrl("/dashboard/files"))
        } }))
        return
      }
      if (signIn.isTransferable) {
        window.location.replace("/cadastro?google=1")
        return
      }
      if (signIn.status === "needs_second_factor" || signIn.status === "needs_client_trust") {
        window.location.replace("/entrar?google=1")
        return
      }
      throw new AuthFeedback("O Google não concluiu a entrada. Tente novamente ou entre com seu e-mail.")
    }

    void finish().catch((error: unknown) => setError(authErrorMessage(error, "Não foi possível entrar com o Google.")))
  }, [isLoaded, isSignedIn, signIn, signUp])

  return (
    <AccessShell title="Entrar com Google" description={error || "Concluindo sua entrada no File Drive…"}>
      {error && <Button asChild><Link href="/entrar">Voltar ao login</Link></Button>}
    </AccessShell>
  )
}

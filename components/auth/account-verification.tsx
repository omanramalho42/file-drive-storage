"use client"

import { useReverification, useSession } from "@clerk/nextjs"
import type { SessionVerificationResource } from "@clerk/nextjs/types"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { PasswordInput, VerificationInput } from "./access-inputs"
import { AuthFeedback, authErrorMessage } from "./auth-errors"

type ReverificationOptions = NonNullable<Parameters<typeof useReverification>[1]>
export type VerificationRequest = Parameters<NonNullable<ReverificationOptions["onNeedsReverification"]>>[0]

type Challenge =
  | { kind: "password" | "totp" | "backup_code"; label: string }
  | { kind: "email_code"; id: string; label: string }
  | { kind: "phone_code"; id: string | undefined; label: string }

export function AccountVerification({ request, onClose }: { request: VerificationRequest; onClose: () => void }) {
  const { session } = useSession()
  const [verification, setVerification] = useState<SessionVerificationResource | null>(null)
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function prepare(resource: SessionVerificationResource) {
    if (!session) throw new AuthFeedback("A sessão expirou. Entre novamente para continuar.")
    if (resource.status === "complete") {
      request.complete()
      onClose()
      return
    }

    const first = resource.status === "needs_first_factor"
    const factors = first ? resource.supportedFirstFactors : resource.supportedSecondFactors
    const email = first && resource.supportedFirstFactors?.find((factor) => factor.strategy === "email_code")
    const phone = factors?.find((factor) => factor.strategy === "phone_code")
    let next: Challenge

    if (email) next = { kind: "email_code", id: email.emailAddressId, label: `Código enviado para ${email.safeIdentifier}` }
    else if (first && factors?.some((factor) => factor.strategy === "password")) next = { kind: "password", label: "Senha atual" }
    else if (!first && factors?.some((factor) => factor.strategy === "totp")) next = { kind: "totp", label: "Código do autenticador" }
    else if (phone) next = { kind: "phone_code", id: phone.phoneNumberId, label: `Código enviado para ${phone.safeIdentifier}` }
    else if (!first && factors?.some((factor) => factor.strategy === "backup_code")) next = { kind: "backup_code", label: "Código de recuperação" }
    else throw new AuthFeedback("Nenhum método compatível está disponível para confirmar esta sessão.")

    let prepared = resource
    if (next.kind === "email_code") {
      prepared = await session.prepareFirstFactorVerification({ strategy: "email_code", emailAddressId: next.id })
    } else if (next.kind === "phone_code") {
      prepared = first && next.id
        ? await session.prepareFirstFactorVerification({ strategy: "phone_code", phoneNumberId: next.id })
        : await session.prepareSecondFactorVerification({ strategy: "phone_code", phoneNumberId: next.id })
    }
    setVerification(prepared)
    setChallenge(next)
  }

  async function run(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError("")
    setMessage("")
    try {
      await action()
    } catch (err) {
      setError(authErrorMessage(err, "Não foi possível confirmar a sessão."))
    } finally {
      setBusy(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const value = String(new FormData(form).get("verification") ?? "")
    if (!verification || !challenge || !session) return

    void run(async () => {
      const previousStatus = verification.status
      const first = previousStatus === "needs_first_factor"
      const result = challenge.kind === "password"
        ? await session.attemptFirstFactorVerification({ strategy: "password", password: value })
        : first && (challenge.kind === "email_code" || challenge.kind === "phone_code")
          ? await session.attemptFirstFactorVerification({ strategy: challenge.kind, code: value.trim() })
          : !first && challenge.kind !== "email_code"
            ? await session.attemptSecondFactorVerification({ strategy: challenge.kind, code: value.trim() })
            : null
      if (!result) throw new AuthFeedback("Reinicie a verificação para tentar novamente.")
      if (result.status === previousStatus && result.status !== "complete") {
        throw new AuthFeedback("A confirmação não foi concluída. Confira o valor informado.")
      }
      form.reset()
      await prepare(result)
    })
  }

  function cancel() {
    request.cancel()
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) cancel() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirme sua identidade</DialogTitle>
          <DialogDescription>Verifique sua sessão antes de salvar a nova senha.</DialogDescription>
        </DialogHeader>
        {challenge && (
          <form id="account-verification" onSubmit={submit} className="space-y-2">
            <Label htmlFor="account-factor">{challenge.label}</Label>
            {challenge.kind === "password"
              ? <PasswordInput id="account-factor" name="verification" autoComplete="current-password" required disabled={busy} />
              : <VerificationInput id="account-factor" name="verification" numeric={challenge.kind !== "backup_code"} required disabled={busy} />}
          </form>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
        {verification && (challenge?.kind === "email_code" || challenge?.kind === "phone_code") && (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void run(async () => {
            await prepare(verification)
            setMessage("Enviamos um novo código.")
          })}>Reenviar código</Button>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={cancel}>Cancelar</Button>
          {challenge
            ? <Button type="submit" form="account-verification" disabled={busy}>{busy ? "Verificando…" : "Verificar"}</Button>
            : <Button type="button" disabled={busy || !session} onClick={() => void run(async () => {
              if (session) await prepare(await session.startVerification({ level: request.level ?? "first_factor" }))
            })}>{busy ? "Aguarde…" : "Continuar"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

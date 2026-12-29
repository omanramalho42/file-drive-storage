"use client"

import { useReverification, useUser } from "@clerk/nextjs"
import { isReverificationCancelledError } from "@clerk/nextjs/errors"
import { useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { ArrowLeft, FileText, Link2, LockKeyhole, UserRound } from "lucide-react"
import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SharedLinks } from "./shared-links"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { PasswordInput } from "./access-inputs"
import { AccountVerification, type VerificationRequest } from "./account-verification"
import { SettingsSectionBoundary } from "./settings-section-boundary"
import { authErrorMessage } from "./auth-errors"

export function AccountSettings() {
  const { user, isLoaded } = useUser()
  const [verification, setVerification] = useState<VerificationRequest | null>(null)
  const updatePassword = useReverification((params: { currentPassword: string; newPassword: string }) =>
    user?.updatePassword({ ...params, signOutOfOtherSessions: true }), {
    onNeedsReverification: setVerification,
  })
  const [busy, setBusy] = useState("")

  useEffect(() => {
    if (!isLoaded || !user?.id || !window.location.hash) return
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" })
  }, [isLoaded, user?.id])

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!user || busy) return
    const data = new FormData(event.currentTarget)
    const image = data.get("image")
    const firstName = String(data.get("firstName") ?? "").trim()
    const lastName = String(data.get("lastName") ?? "").trim()
    setBusy("profile")
    try {
      if (firstName !== (user.firstName ?? "") || lastName !== (user.lastName ?? "")) {
        await user.update({ firstName, lastName })
      }
      if (image instanceof File && image.size) await user.setProfileImage({ file: image })
      toast.success("Perfil atualizado.")
    } catch (err) {
      toast.error(authErrorMessage(err, "Não foi possível atualizar o perfil."))
    } finally {
      setBusy("")
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const data = new FormData(form)
    setBusy("password")
    try {
      await updatePassword({ currentPassword: String(data.get("currentPassword")), newPassword: String(data.get("newPassword")) })
      form.reset()
      toast.success("Senha atualizada.")
    } catch (err) {
      if (!isReverificationCancelledError(err)) {
        toast.error(authErrorMessage(err, "Não foi possível atualizar a senha."))
      }
    } finally {
      setBusy("")
    }
  }

  if (!isLoaded || !user) return <p role="status" className="p-4 text-sm text-muted-foreground">Carregando conta…</p>
  const links = [
    { href: "#perfil", label: "Perfil", icon: UserRound },
    ...(user.passwordEnabled ? [{ href: "#seguranca", label: "Segurança", icon: LockKeyhole }] : []),
    { href: "#compartilhamentos", label: "Links compartilhados", icon: Link2 },
    { href: "#termos", label: "Termos de Serviço", icon: FileText },
  ]

  return (
    <div className="mx-auto max-w-5xl px-1 pb-10 pt-2 sm:px-4 sm:pt-4">
      <header className="mb-6">
        <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" /> Voltar para o Drive
        </Link>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Configurações da conta</h1>
      </header>
      <div className="grid items-start gap-5 md:grid-cols-[13rem_minmax(0,1fr)]">
      <nav aria-label="Seções de configurações" className="flex flex-wrap gap-1.5 rounded-xl border bg-muted/45 p-2 md:flex-col">
        {links.map(({ href, label, icon: Icon }) => (
          <a key={href} href={href} className="flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground">
            <Icon aria-hidden="true" className="size-4 shrink-0" /> {label}
          </a>
        ))}
      </nav>
      <div className="min-w-0 space-y-5">
      <section id="perfil" className="scroll-mt-4 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <div className="flex items-center gap-3">
          <Avatar className="size-12 shrink-0 sm:size-14">
            <AvatarImage src={user.imageUrl} alt="" />
            <AvatarFallback><UserRound aria-hidden="true" className="size-5" /></AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h2 className="font-semibold">Perfil</h2>
            <p className="break-all text-sm text-muted-foreground">{user.primaryEmailAddress?.emailAddress}</p>
          </div>
        </div>
        <form key={user.id} onSubmit={updateProfile} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="profile-first">Nome</Label><Input id="profile-first" name="firstName" autoComplete="given-name" maxLength={80} defaultValue={user.firstName ?? ""} /></div>
            <div className="space-y-2"><Label htmlFor="profile-last">Sobrenome</Label><Input id="profile-last" name="lastName" autoComplete="family-name" maxLength={80} defaultValue={user.lastName ?? ""} /></div>
          </div>
          <div className="space-y-2"><Label htmlFor="profile-image">Foto do perfil</Label><Input id="profile-image" name="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif" /></div>
          <Button disabled={!!busy}>{busy === "profile" ? "Salvando…" : "Salvar perfil"}</Button>
        </form>
      </section>
      {user.passwordEnabled && (
        <section id="seguranca" className="scroll-mt-4 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold"><LockKeyhole className="size-4" /> Alterar senha</h2>
          <form onSubmit={changePassword} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="password-current">Senha atual</Label><PasswordInput id="password-current" name="currentPassword" autoComplete="current-password" required /></div>
            <div className="space-y-2"><Label htmlFor="password-next">Nova senha</Label><PasswordInput id="password-next" name="newPassword" autoComplete="new-password" required /></div>
            <Button variant="outline" disabled={!!busy}>{busy === "password" ? "Atualizando…" : "Atualizar senha"}</Button>
          </form>
        </section>
      )}
      <section id="termos" className="scroll-mt-4 space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold"><FileText className="size-4" /> Termos de Serviço</h2>
        <Link href="/termos" className="inline-block text-sm underline underline-offset-4">Ver página pública dos termos</Link>
        <SettingsSectionBoundary title="Editor dos termos"><TermsManagement /></SettingsSectionBoundary>
      </section>
      <div id="compartilhamentos" className="scroll-mt-4">
        <SettingsSectionBoundary title="Links compartilhados"><SharedLinks /></SettingsSectionBoundary>
      </div>
      </div>
      </div>
      {verification && <AccountVerification request={verification} onClose={() => setVerification(null)} />}
    </div>
  )
}

function TermsManagement() {
  const canEdit = useQuery(api.terms.canEdit, {})
  return canEdit ? <TermsEditor /> : null
}

function TermsEditor() {
  const terms = useQuery(api.terms.published, {})
  const publish = useMutation(api.terms.publish)
  const [draft, setDraft] = useState<{ text: string; version: number } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  if (terms === undefined) return <p role="status" className="text-sm text-muted-foreground">Carregando versão publicada…</p>

  const version = terms?.version ?? 0
  const value = draft?.text ?? terms?.content ?? ""
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError("")
    setBusy(true)
    try {
      const next = await publish({ content: value, previousVersion: draft?.version ?? version })
      toast.success(`Termos publicados · versão ${next}`)
      setDraft(null)
    } catch (err) {
      setError(err instanceof ConvexError && typeof err.data === "string" ? err.data : "Não foi possível publicar os termos.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <Label htmlFor="terms-content">{version ? `Editar texto publicado · versão ${version}` : "Texto dos Termos de Serviço"}</Label>
      <Textarea id="terms-content" rows={10} required maxLength={30000} value={value} disabled={busy} onChange={(event) => {
        setDraft({ text: event.target.value, version: draft?.version ?? version })
      }} />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !value.trim() || value.trim() === terms?.content}>{busy ? "Publicando…" : "Publicar termos"}</Button>
        {draft && <Button type="button" variant="ghost" disabled={busy} onClick={() => { setDraft(null); setError("") }}>Descartar rascunho</Button>}
      </div>
    </form>
  )
}

"use client"

import { useReverification, useUser } from "@clerk/nextjs"
import { useMutation, useQuery } from "convex/react"
import { ConvexError } from "convex/values"
import { FileText, LockKeyhole, UserRound } from "lucide-react"
import Link from "next/link"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SharedLinks } from "./shared-links"

export function AccountSettings() {
  const { user, isLoaded } = useUser()
  const canEditTerms = useQuery(api.terms.canEdit, user ? {} : "skip")
  const updatePassword = useReverification((params: { currentPassword: string; newPassword: string }) =>
    user?.updatePassword({ ...params, signOutOfOtherSessions: true }))
  const [busy, setBusy] = useState("")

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
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar o perfil.")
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
      toast.error(err instanceof Error ? err.message : "Não foi possível atualizar a senha.")
    } finally {
      setBusy("")
    }
  }

  if (!isLoaded || !user) return <p role="status" className="p-4 text-sm text-muted-foreground">Carregando conta…</p>

  return (
    <div className="mx-auto max-w-2xl space-y-5 pb-8">
      <div>
        <Link href="/dashboard" className="text-sm text-muted-foreground underline-offset-4 hover:underline">Voltar para o Drive</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Configurações da conta</h1>
      </div>
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold"><UserRound className="size-4" /> Perfil</h2>
        <p className="break-all text-sm text-muted-foreground">{user.primaryEmailAddress?.emailAddress}</p>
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
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold"><LockKeyhole className="size-4" /> Alterar senha</h2>
          <form onSubmit={changePassword} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="password-current">Senha atual</Label><Input id="password-current" name="currentPassword" type="password" autoComplete="current-password" required /></div>
            <div className="space-y-2"><Label htmlFor="password-next">Nova senha</Label><Input id="password-next" name="newPassword" type="password" autoComplete="new-password" required /></div>
            <Button variant="outline" disabled={!!busy}>{busy === "password" ? "Atualizando…" : "Atualizar senha"}</Button>
          </form>
        </section>
      )}
      <section id="termos" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold"><FileText className="size-4" /> Termos de Serviço</h2>
        <Link href="/termos" className="inline-block text-sm underline underline-offset-4">Ver página pública dos termos</Link>
        {canEditTerms && <TermsEditor />}
      </section>
      <SharedLinks />
    </div>
  )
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

"use client"

import { useAuth, useSignIn, useSignUp } from "@clerk/nextjs"
import Link from "next/link"
import { ArrowRight, KeyRound, Mail } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, type FormEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"
import { AccessShell } from "./access-shell"
import { PasswordInput, VerificationInput } from "./access-inputs"
import { authErrorMessage, AuthFeedback, checkAuth as check } from "./auth-errors"

type Mode = "login" | "signup" | "reset"
type Step = "email" | "code" | "password"
type Method = "password" | "email" | "device" | "totp" | "sms" | "backup"

export function AuthForm({ mode, termsUrl: externalTermsUrl, googleReturn = false }: { mode: Mode; termsUrl?: string; googleReturn?: boolean }) {
  const { signIn } = useSignIn()
  const { signUp } = useSignUp()
  const { isLoaded, isSignedIn } = useAuth()
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [step, setStep] = useState<Step>("email")
  const [method, setMethod] = useState<Method>("password")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const signup = mode === "signup"
  const publishedTerms = useQuery(api.terms.published, signup ? {} : "skip")
  const termsUrl = publishedTerms ? `/termos?versao=${publishedTerms.version}` : externalTermsUrl
  const reset = mode === "reset"
  const googleSignup = signup && googleReturn
  const googleVerification = mode === "login" && googleReturn && step === "email"

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError("")
    setNotice("")
    try {
      await task()
    } catch (err) {
      setError(authErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function sendCode(factor: Method) {
    if (signup) check(await signUp.verifications.sendEmailCode())
    else if (reset && step !== "password" && factor === "password") check(await signIn.resetPasswordEmailCode.sendCode())
    else if (factor === "device") check(await signIn.mfa.sendEmailCode())
    else if (factor === "sms") check(await signIn.mfa.sendPhoneCode())
    else if (factor === "email") check(await signIn.emailCode.sendCode({ emailAddress: email.trim() }))
    setStep("code")
  }

  async function finishSignIn() {
    if (signIn.status === "complete") {
      check(await signIn.finalize({ navigate: ({ decorateUrl }) => {
        const url = decorateUrl("/dashboard/files")
        if (url.startsWith("http")) window.location.assign(url)
        else router.replace(url)
      } }))
      return
    }
    if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
      const factors = signIn.supportedSecondFactors ?? []
      const factor = factors.find(({ strategy }) => strategy === "email_code" || strategy === "totp" || strategy === "phone_code" || strategy === "backup_code")
      const methods = { email_code: "device", totp: "totp", phone_code: "sms", backup_code: "backup" } as const
      if (!factor) throw new AuthFeedback("O método de verificação da sua conta não está disponível nesta tela.")
      const next = methods[factor.strategy as keyof typeof methods]
      setMethod(next)
      setStep("code")
      await sendCode(next)
      return
    }
    throw new AuthFeedback("Não foi possível concluir a entrada. Volte ao login e tente novamente.")
  }

  async function finishSignUp() {
    if (signUp.status !== "complete") throw new AuthFeedback("O cadastro ainda tem requisitos pendentes.")
    check(await signUp.finalize({ navigate: ({ decorateUrl }) => {
      const url = decorateUrl("/dashboard/files")
      if (url.startsWith("http")) window.location.assign(url)
      else router.replace(url)
    } }))
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const password = String(data.get("password") ?? "")
    const code = String(data.get("code") ?? "").trim()
    void run(async () => {
      if (step === "code") {
        if (signup) {
          check(await signUp.verifications.verifyEmailCode({ code }))
          await finishSignUp()
          return
        }
        if (reset && method === "password") {
          check(await signIn.resetPasswordEmailCode.verifyCode({ code }))
          setStep("password")
          return
        }
        if (method === "device") check(await signIn.mfa.verifyEmailCode({ code }))
        else if (method === "sms") check(await signIn.mfa.verifyPhoneCode({ code }))
        else if (method === "totp") check(await signIn.mfa.verifyTOTP({ code }))
        else if (method === "backup") check(await signIn.mfa.verifyBackupCode({ code }))
        else check(await signIn.emailCode.verifyCode({ code }))
        await finishSignIn()
      } else if (step === "password") {
        check(await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true }))
        await finishSignIn()
      } else if (signup) {
        if (!termsUrl || data.get("terms") !== "on") throw new AuthFeedback("Aceite os termos de serviço para continuar.")
        if (googleSignup) {
          if (!signIn.isTransferable) throw new AuthFeedback("A tentativa com Google expirou. Volte ao login e tente novamente.")
          check(await signUp.create({ transfer: true, legalAccepted: true }))
          if (signUp.status === "complete") await finishSignUp()
          else await sendCode(method)
          return
        }
        check(await signUp.password({ emailAddress: email.trim(), password, legalAccepted: true }))
        await sendCode(method)
      } else if (reset || method === "email") {
        check(await signIn.create({ identifier: email.trim() }))
        await sendCode(method)
      } else {
        check(await signIn.password({ emailAddress: email.trim(), password }))
        await finishSignIn()
      }
    })
  }

  const title = step === "code" ? "Verifique o código" : step === "password" ? "Crie uma nova senha" : signup ? "Crie sua conta" : reset ? "Recupere sua senha" : "Entre no File Drive"
  const codeViaEmail = method !== "totp" && method !== "sms" && method !== "backup"
  const description = step === "code"
    ? codeViaEmail ? <>Consulte seu e-mail para encontrar o código de verificação.</>
      : method === "sms" ? "Digite o código recebido por SMS."
      : method === "totp" ? "Digite o código do seu aplicativo autenticador."
      : "Digite um dos seus códigos de recuperação."
    : step === "password" ? "Escolha a nova senha que você vai usar para entrar."
    : reset ? "Enviaremos um código para o e-mail da sua conta."
    : googleSignup ? "Aceite os Termos de Serviço para concluir o cadastro com Google."
    : googleVerification ? "Confirme a verificação adicional da sua conta."
    : signup ? "Crie seu espaço para organizar e compartilhar arquivos."
    : "Acesse seu espaço de arquivos."
  const progress = signup
    ? { current: step === "email" ? 0 : 1, labels: ["Conta", "Verificação"] }
    : reset ? { current: step === "email" ? 0 : step === "code" ? 1 : 2, labels: ["E-mail", "Verificação", "Nova senha"] }
    : undefined

  return (
    <AccessShell title={isSignedIn ? "Sua conta já está conectada" : title} description={isSignedIn ? "Abra o Drive para acessar seus arquivos." : description} step={isSignedIn ? undefined : progress}>
        {isSignedIn ? (
          <Button asChild className="w-full"><Link href="/dashboard/files">Abrir meus arquivos</Link></Button>
        ) : googleVerification ? (
          <div className="space-y-3">
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button className="w-full" disabled={!isLoaded || busy} onClick={() => void run(finishSignIn)}>Continuar verificação</Button>
            <a href="/entrar" className="text-sm underline">Voltar ao login</a>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {mode === "login" && step === "email" && (
              <>
              <Button type="button" variant="outline" className="h-11 w-full" disabled={busy || !isLoaded}
                onClick={() => void run(async () => {
                  const callback = new URL("/entrar/google", window.location.origin).href
                  check(await signIn.sso({ strategy: "oauth_google", redirectCallbackUrl: callback, redirectUrl: callback }))
                  const destination = signIn.firstFactorVerification?.externalVerificationRedirectURL
                  if (destination) window.location.assign(destination.toString())
                  else if (signIn.status === "complete") await finishSignIn()
                  else throw new AuthFeedback("O Google não abriu a página de entrada. Tente novamente ou use o código por e-mail.")
                })}>Continuar com Google</Button>
              <div className="grid grid-cols-2 gap-1 rounded-xl border bg-muted p-1" role="group" aria-label="Método de entrada">
                {([{ value: "password", label: "Senha", icon: KeyRound }, { value: "email", label: "Código por e-mail", icon: Mail }] as const)
                  .map(({ value, label, icon: Icon }) => (
                    <Button key={value} type="button" variant="ghost" disabled={busy} aria-pressed={method === value}
                      className="h-auto min-h-9 min-w-0 gap-1.5 whitespace-normal py-1.5 text-xs aria-pressed:bg-background aria-pressed:shadow-sm"
                      onClick={() => { setError(""); setMethod(value) }}><Icon aria-hidden="true" />{label}</Button>
                  ))}
              </div>
              </>
            )}
            {step === "email" && !googleSignup && (
              <div className="space-y-2">
                <Label htmlFor="email">E-mail</Label>
                <Input id="email" type="email" autoComplete="email" className="h-11" placeholder="voce@exemplo.com" required value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            )}
            {(step === "password" || (step === "email" && !reset && !googleSignup && method === "password")) && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Label htmlFor="password">{step === "password" ? "Nova senha" : "Senha"}</Label>
                  {mode === "login" && <Link className="text-xs font-medium underline-offset-4 hover:underline" href="/recuperar-senha">Esqueci a senha</Link>}
                </div>
                <PasswordInput key={step} id="password" name="password" autoComplete={signup || reset ? "new-password" : "current-password"} required />
              </div>
            )}
            {step === "code" && (
              <div className="space-y-2">
                <Label htmlFor="code">Código</Label>
                <VerificationInput id="code" name="code" numeric={method !== "backup"} required />
              </div>
            )}
            {signup && <div id="clerk-captcha" />}
            {signup && step === "email" && (termsUrl ? (
              <div className="flex items-start gap-2 text-sm">
                <input key={termsUrl} id="terms" name="terms" type="checkbox" required className="mt-1 size-4 shrink-0 accent-primary" />
                <label htmlFor="terms">Li e aceito os <a href={termsUrl} target="_blank" rel="noreferrer" className="underline">Termos de Serviço</a>.</label>
              </div>
            ) : <p className="text-sm text-muted-foreground">{publishedTerms === undefined ? "Carregando termos…" : "O cadastro estará disponível após a publicação dos Termos de Serviço."}</p>)}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
            <Button className="h-11 w-full gap-2 rounded-xl bg-[#3054bf] text-white hover:bg-[#243f9b]" disabled={busy || !isLoaded || (signup && !termsUrl)}>
              {busy ? "Aguarde…" : step === "code" ? "Verificar código" : step === "password" ? "Salvar senha" : signup ? "Criar conta" : reset || method === "email" ? "Enviar código" : "Entrar"}
              {!busy && <ArrowRight aria-hidden="true" />}
            </Button>
            {step === "code" && (codeViaEmail || method === "sms") && (
              <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={() => void run(async () => {
                await sendCode(method)
                setNotice("Um novo código foi enviado.")
              })}>Reenviar código</Button>
            )}
          </form>
        )}
        {!isSignedIn && <div className="flex flex-wrap justify-between gap-3 border-t pt-4 text-sm">
          {mode !== "login" && <Link className="underline underline-offset-4" href="/entrar">Voltar ao login</Link>}
          {mode === "login" && step !== "email" && <button type="button" className="underline underline-offset-4" disabled={busy} onClick={() => void run(async () => {
            await signIn.reset()
            if (googleReturn) router.replace("/entrar")
            setStep("email")
            setMethod("password")
          })}>Voltar ao login</button>}
          {mode === "login" && <Link className="font-medium underline underline-offset-4" href="/cadastro">Criar conta</Link>}
        </div>}
    </AccessShell>
  )
}

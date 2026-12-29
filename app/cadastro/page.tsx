import { AuthForm } from "@/components/auth/auth-form"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Criar conta | File Drive" }

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const configuredUrl = process.env.TERMS_OF_SERVICE_URL
  const termsUrl = URL.canParse(configuredUrl ?? "") && new URL(configuredUrl!).protocol === "https:"
    ? configuredUrl
    : undefined

  return <AuthForm mode="signup" termsUrl={termsUrl} googleReturn={(await searchParams).google === "1"} />
}

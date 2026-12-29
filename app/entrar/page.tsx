import { AuthForm } from "@/components/auth/auth-form"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Entrar | File Drive" }

export default async function Page({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  return <AuthForm mode="login" googleReturn={(await searchParams).google === "1"} />
}

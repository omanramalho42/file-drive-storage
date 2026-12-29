import { AuthForm } from "@/components/auth/auth-form"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Entrar | File Drive" }

export default function Page() {
  return <AuthForm mode="login" />
}

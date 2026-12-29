import { AuthForm } from "@/components/auth/auth-form"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "Recuperar senha | File Drive" }

export default function Page() {
  return <AuthForm mode="reset" />
}

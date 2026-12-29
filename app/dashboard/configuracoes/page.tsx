import type { Metadata } from "next"
import { AccountSettings } from "@/components/auth/account-settings"

export const metadata: Metadata = { title: "Configurações | File Drive" }

export default function Page() {
  return <AccountSettings />
}

import Link from "next/link"
import type { Metadata } from "next"
import { PublishedTerms } from "@/components/auth/published-terms"

export const metadata: Metadata = { title: "Termos de Serviço | File Drive" }

export default async function Page({ searchParams }: { searchParams: Promise<{ versao?: string }> }) {
  const { versao } = await searchParams
  const version = versao && /^\d+$/.test(versao) ? Number(versao) : undefined

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8">
      <Link href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">File Drive</Link>
      <h1 className="mt-5 text-3xl font-semibold tracking-tight">Termos de Serviço</h1>
      <PublishedTerms version={Number.isSafeInteger(version) ? version : undefined} />
    </main>
  )
}

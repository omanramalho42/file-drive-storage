import { fetchQuery } from "convex/nextjs"
import { Download, FileArchive, FileDown } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { validShareToken } from "@/lib/share"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Arquivos compartilhados | File Drive",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
}

async function getActiveShare(token: string) {
  if (!validShareToken(token)) return null
  const share = await fetchQuery(api.shares.publicInfo, { token })
  return share && share.expiresAt > Date.now() ? share : null
}

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const share = await getActiveShare(token)
  const Icon = share?.zip ? FileArchive : FileDown

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center p-5">
      <div className="space-y-5 rounded-2xl border bg-card p-5 shadow-sm sm:p-8">
        <Link href="/" className="text-sm font-semibold text-muted-foreground hover:text-foreground">File Drive</Link>
        <div className="space-y-2">
          <Icon className="mb-3 size-8 text-primary" aria-hidden="true" />
          <h1 className="text-2xl font-semibold tracking-tight">{share ? "Arquivos compartilhados" : "Link indisponível"}</h1>
          <p className="text-sm text-muted-foreground">{share ? "Faça o download sem precisar de uma conta." : "O link expirou, foi revogado ou o arquivo está indisponível."}</p>
        </div>
        {share && (
          <>
            <ul className="max-h-52 divide-y overflow-y-auto rounded-lg border px-3 text-sm">
              {share.names.map((name, index) => <li className="break-all py-2" key={index}>{name}</li>)}
            </ul>
            <Button asChild className="w-full">
              <a href={`/api/compartilhar/${token}`}><Download /> {share.zip ? "Baixar ZIP" : "Baixar arquivo"}</a>
            </Button>
          </>
        )}
      </div>
    </main>
  )
}

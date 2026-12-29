"use client"

import { useQuery } from "convex/react"
import { api } from "@/convex/_generated/api"

export function PublishedTerms({ version }: { version?: number }) {
  const terms = useQuery(api.terms.published, { version })
  if (terms === undefined) return <p role="status" className="mt-6 text-muted-foreground">Carregando termos…</p>
  if (!terms) return <p className="mt-6 text-muted-foreground">Ainda não há termos publicados para esta versão.</p>

  return (
    <>
      <p className="mt-2 text-sm text-muted-foreground">
        Versão {terms.version} · {new Date(terms._creationTime).toLocaleDateString("pt-BR")}
      </p>
      <article className="mt-8 whitespace-pre-wrap break-words border-t pt-6 leading-7">{terms.content}</article>
    </>
  )
}

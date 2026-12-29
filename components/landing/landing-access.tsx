"use client"

import { useAuth } from "@clerk/nextjs"
import { ArrowUpRight } from "lucide-react"
import Link from "next/link"
import styles from "./landing.module.css"

export function LandingAccess({ area }: { area: "nav" | "hero" | "footer" }) {
  const { isSignedIn } = useAuth()
  return (
    <div className={area === "nav" ? styles.navActions : styles.actions}>
      {area === "nav" && !isSignedIn && <Link href="/entrar" className={styles.navLogin}>Entrar</Link>}
      <Link href={isSignedIn ? "/dashboard" : "/cadastro"} className={styles.primary}>
        {isSignedIn ? "Abrir meu Drive" : "Criar minha conta"}
        <ArrowUpRight aria-hidden="true" size={18} />
      </Link>
      {area === "hero" && <a href="#recursos" className={styles.secondary}>Explorar recursos</a>}
      {area === "footer" && !isSignedIn && <Link href="/entrar" className={styles.secondary}>Já tenho conta</Link>}
    </div>
  )
}

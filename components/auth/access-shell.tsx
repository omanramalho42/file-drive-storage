import Image from "next/image"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import type { ReactNode } from "react"
import styles from "./access-shell.module.css"

export function AccessShell({ title, description, children, step }: {
  title: string
  description: ReactNode
  children: ReactNode
  step?: { current: number; labels: string[] }
}) {
  return (
    <main className={styles.layout}>
      <aside className={styles.visual} aria-hidden="true">
        <div className={styles.art}>
          <Image src="/drive-editorial.webp" alt="" fill sizes="(min-width: 900px) 48vw, 0px" />
        </div>
        <p>Seus arquivos,<br /><span>ao seu alcance.</span></p>
      </aside>
      <div className={styles.content}>
        <div className={styles.panel}>
          <div className={styles.header}>
            <Link href="/" aria-label="File Drive — início" className={styles.brand}>
              <Image src="/file-drive-icon-192.png" width={32} height={32} alt="" />
              File Drive
            </Link>
            <Link href="/" className={styles.back}><ArrowLeft aria-hidden="true" size={15} /> Início</Link>
          </div>
          {step && (
            <ol aria-label="Etapas" className={styles.progress}>
              {step.labels.map((label, index) => (
                <li key={label} data-completed={index < step.current} aria-current={index === step.current ? "step" : undefined}>{label}</li>
              ))}
            </ol>
          )}
          <div className={styles.heading}>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {children}
        </div>
      </div>
    </main>
  )
}

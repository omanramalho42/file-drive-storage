import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { ArrowDown, ArrowUpRight, Check, FileArchive, FileImage, Folder, Ghost, Link2, Mic, UploadCloud } from "lucide-react"
import { LandingAccess } from "@/components/landing/landing-access"
import { ParallaxScene } from "@/components/landing/parallax-scene"
import styles from "@/components/landing/landing.module.css"

export const metadata: Metadata = {
  title: "File Drive | Organize e compartilhe seus arquivos",
  description: "Organize arquivos em pastas, envie lotes com ajuda da Lumi e compartilhe downloads por link.",
}

const workflow = [
  { icon: UploadCloud, title: "Envie seus arquivos", description: "Adicione imagens, vídeos, áudios e documentos ao seu espaço." },
  { icon: Folder, title: "Organize em pastas", description: "Escolha o destino ou peça à Lumi em texto ou por voz." },
  { icon: Link2, title: "Compartilhe um link", description: "Envie um arquivo ou um ZIP para quem precisa baixar, mesmo sem conta." },
]

export default function LandingPage() {
  return (
    <div className={styles.landing}>
      <a href="#conteudo" className={styles.skip}>Pular para o conteúdo</a>
      <header className={styles.header}>
        <div className={styles.nav}>
          <Link href="/" className={styles.brand}>
            <Image src="/file-drive-icon-192.png" alt="" width={34} height={34} />
            File<span>Drive</span>
          </Link>
          <nav aria-label="Navegação da página" className={styles.navLinks}>
            <a href="#recursos">Recursos</a>
            <a href="#como-funciona">Como funciona</a>
          </nav>
          <LandingAccess area="nav" />
        </div>
      </header>

      <main id="conteudo">
        <section className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <h1 id="hero-title">Organize seus arquivos. <span>Compartilhe em um link.</span></h1>
              <p>Guarde fotos, vídeos, áudios e documentos em um só lugar. Encontre o que precisa e compartilhe downloads mesmo com quem ainda não tem conta.</p>
              <LandingAccess area="hero" />
            </div>
            <ParallaxScene
              artwork={<Image src="/drive-editorial.webp" alt="" fill preload sizes="(max-width: 799px) 90vw, 55vw" />}
              detail={
                <>
                  <div className={styles.folderTag}><Folder size={16} /> Projetos <span>18 arquivos</span></div>
                  <div className={styles.shareTag}><span className={styles.heroLinkIcon}><Link2 size={18} /></span><div><strong>Link de download</strong><small>Qualquer pessoa com o link</small></div><Check className={styles.heroCheck} size={17} /></div>
                </>
              }
            />
            <a href="#recursos" className={styles.scrollLink} aria-label="Descer para recursos"><ArrowDown size={17} /></a>
          </div>
        </section>

        <section id="recursos" className={styles.features} aria-labelledby="feature-title">
          <div className={styles.sectionInner}>
            <div className={styles.sectionIntro}>
              <h2 id="feature-title">Do upload ao link, no mesmo lugar.</h2>
              <p>Veja como o File Drive ajuda nas tarefas de todo dia.</p>
            </div>
            <div className={styles.featureGrid}>
              <article className={styles.featureCard}>
                <div className={styles.demo} aria-hidden="true">
                  <div className={styles.demoFolder}><Folder size={17} /> Campanha <span>3 arquivos</span></div>
                  <div className={styles.demoFile}><FileImage size={16} /> Capa do projeto.png</div>
                  <div className={styles.demoFile}><FileArchive size={16} /> Materiais.zip</div>
                </div>
                <div className={styles.featureCopy}><h3>Pastas do seu jeito</h3><p>Separe seus projetos em pastas e encontre arquivos pela busca.</p></div>
              </article>

              <article className={styles.featureCard}>
                <div className={`${styles.demo} ${styles.voiceDemo}`} aria-hidden="true">
                  <div className={styles.demoAssistant}><Ghost size={20} /> Lumi</div>
                  <div className={styles.demoBubble}>Coloque essas fotos na pasta Campanha.</div>
                  <div className={styles.demoVoice}><Mic size={15} /><span /><span /><span /><span /><span /></div>
                </div>
                <div className={styles.featureCopy}><h3>Organização por voz</h3><p>Grave ou escreva um pedido, revise os destinos e organize vários arquivos de uma vez.</p></div>
              </article>

              <article className={styles.featureCard}>
                <div className={`${styles.demo} ${styles.linkDemo}`} aria-hidden="true">
                  <div className={styles.demoShare}><Link2 size={24} /></div>
                  <div className={styles.demoDownload}><span>Materiais.zip</span><ArrowUpRight size={16} /></div>
                  <div className={styles.demoStat}><Check size={14} /> Downloads acompanhados</div>
                </div>
                <div className={styles.featureCopy}><h3>Downloads sem cadastro</h3><p>Compartilhe arquivos ou um ZIP por link e veja quantos downloads ele teve.</p></div>
              </article>
            </div>
          </div>
        </section>

        <section id="como-funciona" className={styles.workflow} aria-labelledby="workflow-title">
          <div className={styles.sectionInner}>
            <h2 id="workflow-title">Comece com um arquivo.</h2>
            <ol className={styles.workflowList}>
              {workflow.map(({ icon: Icon, title, description }) => (
                <li key={title}>
                  <Icon aria-hidden="true" size={23} />
                  <div><h3>{title}</h3><p>{description}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={styles.closing} aria-labelledby="closing-title">
          <div className={styles.closingInner}>
            <h2 id="closing-title">Dê um lugar aos seus arquivos.</h2>
            <LandingAccess area="footer" />
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.sectionInner}>
          <Link href="/" className={styles.brand}>
            <Image src="/file-drive-icon-192.png" alt="" width={28} height={28} />
            File<span>Drive</span>
          </Link>
          <Link href="/termos">Termos de Serviço</Link>
        </div>
      </footer>
    </div>
  )
}

"use client"

import { useEffect, useRef, type ReactNode } from "react"
import styles from "./landing.module.css"

export function ParallaxScene({ artwork, detail }: { artwork: ReactNode; detail: ReactNode }) {
  const scene = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = scene.current
    if (!element) return

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
    let frame = 0
    let visible = true
    function update() {
      frame = 0
      if (!element || !visible) return
      if (motion.matches) {
        element.style.removeProperty("--parallax")
        return
      }
      const bounds = element.getBoundingClientRect()
      const center = bounds.top + bounds.height / 2
      const offset = Math.max(-95, Math.min(95, (window.innerHeight / 2 - center) * 0.22))
      element.style.setProperty("--parallax", `${offset}px`)
    }
    function schedule() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) schedule()
    }, { rootMargin: "100px 0px" })
    observer.observe(element)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    motion.addEventListener("change", schedule)
    schedule()

    return () => {
      observer.disconnect()
      window.cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      motion.removeEventListener("change", schedule)
    }
  }, [])

  return (
    <div ref={scene} className={styles.scene} aria-hidden="true">
      <div className={styles.orbit} />
      <div className={styles.artwork}>{artwork}</div>
      <div className={styles.floating}>{detail}</div>
    </div>
  )
}

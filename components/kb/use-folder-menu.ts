"use client"

import { useEffect, useRef, useState, type ComponentProps } from "react"

export function useFolderMenu(onActivate: (mouse: boolean) => void) {
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const touch = useRef<{ x: number; y: number; id: number } | null>(null)
  const suppressTap = useRef(false)
  const pointerType = useRef("")

  function cancelHold() {
    clearTimeout(timer.current)
    touch.current = null
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const trigger: ComponentProps<"button"> = {
    "aria-haspopup": "menu",
    onPointerDown(event) {
      if (!event.isPrimary) return
      cancelHold()
      suppressTap.current = false
      pointerType.current = event.pointerType
      if (event.pointerType !== "touch" && event.pointerType !== "pen") return

      touch.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
      timer.current = setTimeout(() => {
        suppressTap.current = true
        setOpen(true)
      }, 500)
    },
    onPointerMove(event) {
      const start = touch.current
      if (start?.id === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) {
        cancelHold()
      }
    },
    onPointerUp: cancelHold,
    onPointerCancel: cancelHold,
    onPointerLeave: cancelHold,
    onContextMenu(event) {
      event.preventDefault()
      cancelHold()
      suppressTap.current = true
      setOpen(true)
    },
    onKeyDown(event) {
      if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return
      event.preventDefault()
      setOpen(true)
    },
    onClick(event) {
      if (suppressTap.current && event.detail > 0) {
        suppressTap.current = false
        return
      }
      onActivate(event.detail > 0 && pointerType.current === "mouse")
    },
  }

  return { open, setOpen, trigger }
}

"use client"

import { Eye, EyeOff } from "lucide-react"
import { useState, type ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export function PasswordInput({ className, disabled, ...props }: Omit<ComponentProps<typeof Input>, "type">) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} disabled={disabled} className={cn("h-11 pr-12", className)} />
      <Button type="button" variant="ghost" size="icon" disabled={disabled} aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
        aria-pressed={visible} onClick={() => setVisible(!visible)} className="absolute inset-y-1 right-1 my-auto size-9">
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
}

export function VerificationInput({ numeric = true, className, ...props }: ComponentProps<typeof Input> & { numeric?: boolean }) {
  return (
    <Input
      {...props}
      type="text"
      inputMode={numeric ? "numeric" : "text"}
      autoComplete="one-time-code"
      autoCapitalize="none"
      spellCheck={false}
      className={cn("h-14 text-center font-mono text-xl [letter-spacing:.25em]", className)}
    />
  )
}

"use client"

import { Component, type ReactNode } from "react"
import { CircleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"

export class SettingsSectionBoundary extends Component<{ title: string; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 font-semibold"><CircleAlert aria-hidden="true" className="size-4 text-muted-foreground" /> {this.props.title}</h2>
        <p className="text-sm text-muted-foreground" role="alert">Não foi possível carregar esta seção.</p>
        <Button variant="outline" size="sm" onClick={() => this.setState({ failed: false })}>Tentar novamente</Button>
      </section>
    )
  }
}

"use client"

import type { ReactNode } from "react"

interface MobileFrameProps {
  children: ReactNode
}

export function MobileFrame({ children }: MobileFrameProps) {
  return (
    <div className="h-dvh w-full bg-background overflow-y-auto">
      {children}
    </div>
  )
}

"use client"

import * as React from "react"
import { Progress as ProgressPrimitive } from "radix-ui"

import { getText } from "@/i18n/app"
import { sharedText } from "@/i18n/en/app/shared"
import { cn } from "@/lib/utils"

function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof ProgressPrimitive.Root>) {
  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      // Without it the bar is read out as busy, never as a percentage.
      value={value}
      aria-label={getText(sharedText).progress}
      className={cn(
        "relative flex h-1 w-full items-center overflow-x-hidden rounded-full bg-muted",
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="size-full flex-1 bg-primary transition-all"
        style={{ transform: `translateX(-${100 - (value || 0)}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }

"use client"

import * as React from "react"
import * as SeparatorPrimitive from "@radix-ui/react-separator"

import { cn } from "../../lib/utils"

const Separator = React.forwardRef<
  React.ElementRef<typeof SeparatorPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SeparatorPrimitive.Root>
>(
  (
    { className, orientation = "horizontal", decorative = true, ...props },
    ref
  ) => (
    <SeparatorPrimitive.Root
      ref={ref}
      decorative={decorative}
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border",
        orientation === "horizontal" ? "h-[1px] w-full" : "h-full w-[1px]",
        className
      )}
      {...props}
    />
  )
)
Separator.displayName = SeparatorPrimitive.Root.displayName


type LabelSeparator = {
  className?: string,
  label?: string,
}
const LabelSeparator = React.forwardRef(
  (
    { className, label }: LabelSeparator
  ) => (
    // `relative` keeps the label centred on its own line (without it the label was placed against a parent further up).
    <div className={`${className ?? ""} relative inline-flex w-full items-center justify-center`}>
    <hr className="my-1 h-1 w-full"/>
    <div className="absolute left-1/2 max-w-[80%] -translate-x-1/2 truncate whitespace-nowrap bg-background px-4">
        {label}
    </div>
</div>
  )
)

LabelSeparator.displayName = 'Separator'

export { Separator, LabelSeparator }
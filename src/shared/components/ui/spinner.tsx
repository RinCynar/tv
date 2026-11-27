import * as React from "react"
import { cn } from '@/shared/lib/index'

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg"
  label?: string
}

function Spinner({ className, label, ...props }: SpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", className)} {...props}>
      <div className="bg-primary/20 h-8 w-8 rounded-full relative overflow-hidden">
        <div
          className="bg-primary h-full w-full animate-[morph-loading_1.5s_infinite_ease-in-out]"
        />
      </div>
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  )
}

export { Spinner }

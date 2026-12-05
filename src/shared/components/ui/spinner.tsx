import * as React from "react"
import { cn } from '@/shared/lib/index'

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg"
  label?: string
}

const sizeClasses = {
  sm: "h-4 w-4",
  md: "h-8 w-8",
  lg: "h-12 w-12",
}

function Spinner({ className, size = "md", label, ...props }: SpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", className)} {...props}>
      <div className={cn("bg-primary/20 rounded-full relative overflow-hidden", sizeClasses[size])}>
        <div
          className="bg-primary h-full w-full animate-[morph-loading_1.5s_infinite_cubic-bezier(0.34,1.56,0.64,1)]"
        />
      </div>
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  )
}

export { Spinner }

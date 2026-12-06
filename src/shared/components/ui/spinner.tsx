import * as React from "react"
import { cn } from '@/shared/lib/index'
import { M3LoadingIndicator } from '@/shared/components/ui/m3-loading-indicator'

interface SpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: "sm" | "md" | "lg"
  label?: string
}

function Spinner({ className, size = "md", label, ...props }: SpinnerProps) {
  return (
    <div className={cn("flex flex-col items-center gap-2", className)} {...props}>
      <M3LoadingIndicator size={size} label={label} />
      {label && <span className="text-sm text-muted-foreground">{label}</span>}
    </div>
  )
}

export { Spinner }

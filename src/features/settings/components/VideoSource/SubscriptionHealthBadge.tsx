import { cn } from '@/shared/lib'
import { Loader2 } from 'lucide-react'
import { useHealthStore, type HealthStatus } from '@/shared/store/healthStore'

interface SubscriptionHealthBadgeProps {
  subscriptionId: string
}

const STATUS_COLORS: Record<HealthStatus, string> = {
  idle: '',
  testing: '',
  online: 'border-mod-system/30 text-mod-system',
  offline: 'border-destructive/30 text-destructive',
  timeout: 'border-mod-profile/30 text-mod-profile',
  error: 'border-destructive/30 text-destructive',
}

const STATUS_LABELS: Record<HealthStatus, string> = {
  idle: '',
  testing: '检测中',
  online: '可达',
  offline: '不可达',
  timeout: '超时',
  error: '异常',
}

export default function SubscriptionHealthBadge({
  subscriptionId,
}: SubscriptionHealthBadgeProps) {
  const healthKey = `subscription:${subscriptionId}`
  const result = useHealthStore(state => state.results[healthKey])

  if (!result || result.status === 'idle') return null

  if (result.status === 'testing') {
    return <Loader2 className="text-muted-foreground size-3 shrink-0 animate-spin" />
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs',
        STATUS_COLORS[result.status],
      )}
    >
      {STATUS_LABELS[result.status]}
      {result.latency !== null && <span className="tabular-nums">{result.latency}ms</span>}
    </span>
  )
}

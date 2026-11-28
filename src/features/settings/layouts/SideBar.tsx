import { type SettingModuleList } from '@/shared/types'
import { motion } from 'framer-motion'
import { cn } from '@/shared/lib'

export default function SideBar({
  activeId,
  modules,
  onSelect,
  className,
}: {
  activeId: string
  modules: SettingModuleList
  onSelect: (id: string) => void
  className?: string
}) {
  return (
    <div className={cn(`relative flex h-full w-full flex-col gap-3`, className)}>
      {modules.map(module => (
        <div
          key={module.id}
          className={`relative z-10 flex h-12 cursor-pointer items-center gap-2 rounded-lg p-3 transition-colors duration-300 ${
            activeId === module.id ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
          } ${module.id === 'about_project' ? 'md:mt-auto' : ''}`}
          onClick={() => onSelect(module.id)}
        >
          {activeId === module.id && (
            <motion.div
              layoutId="sidebar-active-bg"
              className="absolute inset-0 -z-10 rounded-lg bg-primary"
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
          )}
          <span className="relative z-10">{module.icon}</span>
          <h2 className="relative z-10 font-medium">{module.name}</h2>
        </div>
      ))}
    </div>
  )
}

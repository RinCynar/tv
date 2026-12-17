import { Navbar, NavbarBrand, NavbarContent } from '@/shared/components/ui/navbar'
import { OkiLogo } from '@/shared/components/icons'
import { SidebarTrigger } from '@/shared/components/ui/sidebar'
import { NavLink, useLocation } from 'react-router'
import { useState } from 'react'
import { Moon, Sun, Laptop } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'

import { Button } from '@/shared/components/ui/button'
import { ThemeToggle, useThemeState } from './theme'
import SearchBox from './SearchBox'
import { cn } from '@/shared/lib'

interface NavigationProps {
  hidden?: boolean
  enableScrollAnimation?: boolean
}

export default function Navigation({ hidden = false, enableScrollAnimation = false }: NavigationProps) {
  const { mode } = useThemeState()
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const location = useLocation()
  const reduceMotion = useReducedMotion()

  // 收起/展开使用 M3 弹簧物理：高度为空间弹簧，透明度与位移为效果弹簧。
  // 关闭动画或偏好减少动态时退化为瞬时切换。
  const animateEnabled = enableScrollAnimation && !reduceMotion
  const heightSpring = animateEnabled
    ? { type: 'spring' as const, stiffness: 400, damping: 35 }
    : { duration: 0 as const }
  const contentSpring = animateEnabled
    ? { type: 'spring' as const, stiffness: 300, damping: 30 }
    : { duration: 0 as const }

  // 在搜索页面隐藏导航栏搜索框
  const isSearchPage = location.pathname === '/search'

  return (
    <motion.div
      className="sticky top-0 z-50 w-full overflow-hidden"
      animate={{ height: hidden ? 0 : 64 }}
      transition={heightSpring}
    >
      <motion.div
        className={cn('flex w-full justify-center', hidden && 'pointer-events-none')}
        animate={{ opacity: hidden ? 0 : 1, y: hidden ? -8 : 0 }}
        transition={contentSpring}
      >
        <Navbar>
          {/* Logo 和侧边栏触发器 - 移动端搜索模式下隐藏 */}
          <NavbarBrand
            className={cn(
              '!flex-none',
              enableScrollAnimation
                ? 'transition-[opacity,transform] duration-220 ease-out'
                : 'transition-none',
              isMobileSearchOpen
                ? 'invisible pointer-events-none -translate-x-4 opacity-0 sm:visible sm:pointer-events-auto sm:translate-x-0 sm:opacity-100'
                : '',
            )}
          >
            <SidebarTrigger />
            <NavLink to="/" className="flex items-center">
              <div className="flex items-end">
                <div>
                  <OkiLogo />
                </div>
                <p className="text-accent-foreground text-lg font-bold">OUONNKI TV</p>
              </div>
            </NavLink>
          </NavbarBrand>

          <NavbarContent justify="center" className="gap-2">
            <div className="flex-1" />

            {/* 搜索框组件 - 搜索页面时隐藏 */}
            <AnimatePresence mode="wait">
              {!isSearchPage && (
                <motion.div
                  key="navbar-search"
                  layoutId="main-search-box"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className="flex flex-auto items-center"
                >
                  <SearchBox onMobileSearchChange={setIsMobileSearchOpen} />
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className={cn(
                'flex flex-1 justify-end gap-2 sm:gap-0',
                enableScrollAnimation
                  ? 'transition-[opacity,transform] duration-220 ease-out'
                  : 'transition-none',
                isMobileSearchOpen
                  ? 'invisible pointer-events-none translate-x-4 opacity-0 sm:visible sm:pointer-events-auto sm:translate-x-0 sm:opacity-100'
                  : '',
              )}
            >
              <ThemeToggle>
                <Button size="icon" variant="ghost" className="size-7">
                  {mode === 'dark' && <Moon />}
                  {mode === 'light' && <Sun />}
                  {mode === 'system' && <Laptop />}
                </Button>
              </ThemeToggle>
            </div>
          </NavbarContent>
        </Navbar>
      </motion.div>
    </motion.div>
  )
}

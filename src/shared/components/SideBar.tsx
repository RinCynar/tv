import { useLocation } from 'react-router'
import { useLayoutEffect, useRef } from 'react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarGroupLabel,
  SidebarHeader,
  useSidebar,
} from '@/shared/components/ui/sidebar'
import { NavLink } from 'react-router'
import { motion, animate, useReducedMotion } from 'framer-motion'
import { Home, Search, Clapperboard, Star, History, Settings, Tv } from 'lucide-react'
import { useLiveSettings } from '@/features/live/liveSettings'
import { OkiLogo } from '@/shared/components/icons'
import { DISPLAY_VERSION } from '@/shared/store/updateStore'
import { cn } from '@/shared/lib'

interface SideBarProps {
  className?: string
  collapsibleMode?: 'icon' | 'offcanvas'
  hidden?: boolean
  enableScrollAnimation?: boolean
}

export default function SideBar({
  className,
  collapsibleMode = 'icon',
  hidden = false,
  enableScrollAnimation = false,
}: SideBarProps) {
  const location = useLocation()
  const live = useLiveSettings(state => state.enabled)
  const { isMobile, setOpenMobile } = useSidebar()

  const handleNavLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false)
    }
  }

  // Menu items.
  const items = {
    header: [],
    content: [
      {
        title: '主页',
        url: '/',
        icon: Home,
      },
      {
        title: '搜索中心',
        url: '/search',
        icon: Search,
      },
      {
        title: '源浏览器',
        url: '/browse',
        icon: Clapperboard,
      },
      ...(live ? [{ title: '直播', url: '/live', icon: Tv }] : []),
      {
        title: '收藏夹',
        url: '/favorites',
        icon: Star,
      },
      {
        title: '观看记录',
        url: '/history',
        icon: History,
      },
    ],
    footer: [
      {
        title: '设置',
        url: '/settings',
        icon: Settings,
      },
    ],
  }
  // 版本信息：显示标签由 updateStore 提供（上游版本号 + 本分支 R 后缀）。
  const wrapRef = useRef<HTMLDivElement>(null)
  const reduceMotion = useReducedMotion()
  const prevTopRef = useRef<number | null>(null)

  // 侧栏收起/展开使用 M3 弹簧物理：间隙宽度与容器位移/位置为空间弹簧，
  // 透明度为效果弹簧。关闭动画或偏好减少动态时退化为瞬时切换。
  useLayoutEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return

    const gap = wrap.querySelector<HTMLElement>('[data-slot="sidebar-gap"]')
    const container = wrap.querySelector<HTMLElement>('[data-slot="sidebar-container"]')
    const inner = wrap.querySelector<HTMLElement>('[data-slot="sidebar-inner"]')

    // 关闭 CSS 过渡，避免与 framer-motion 内联样式冲突
    ;[gap, container, inner].forEach(el => {
      if (el) el.style.transition = 'none'
    })

    const animateEnabled = enableScrollAnimation && !reduceMotion
    // animate() 的选项直接承载过渡属性，不嵌套在 transition 下。
    const options = animateEnabled
      ? { type: 'spring' as const, stiffness: 320, damping: 32 }
      : { duration: 0 as const }

    const controls: ReturnType<typeof animate>[] = []

    if (gap) {
      const naturalWidth = computeGapNaturalWidth(wrap)
      controls.push(
        animate(
          gap as Element,
          // DOMKeyframesDefinition 的交集类型无法直接匹配对象字面量，此处断言以选用元素重载。
          { width: hidden ? 0 : naturalWidth } as Record<string, string | number>,
          options,
        ),
      )
    }

    if (container) {
      // 用内联 top 固定上一帧的值，避免 --sidebar-top 变化导致的跳变，
      // 再由弹簧平滑过渡到目标位置。
      const toTop = hidden ? 0 : readSidebarTopPx(wrap)
      const fromTop = prevTopRef.current ?? toTop
      container.style.top = `${fromTop}px`
      controls.push(
        animate(
          container as Element,
          {
            x: hidden ? '-100%' : 0,
            opacity: hidden ? 0 : 1,
            top: toTop,
          } as Record<string, string | number>,
          options,
        ),
      )
      prevTopRef.current = toTop
    }

    if (inner) {
      controls.push(
        animate(
          inner as Element,
          { opacity: hidden ? 0 : 1 } as Record<string, string | number>,
          options,
        ),
      )
    }

    return () => {
      controls.forEach(control => control.stop())
    }
  }, [hidden, enableScrollAnimation, reduceMotion])

  return (
    <div ref={wrapRef} className="contents">
      <Sidebar
        className={cn(
          hidden && '[&_[data-slot=sidebar-container]]:pointer-events-none',
          className,
        )}
        variant="floating"
        collapsible={collapsibleMode}
      >
      <SidebarHeader className="sm:hidden">
        <NavLink to="/" className="flex items-center" onClick={handleNavLinkClick}>
          <div className="flex items-end">
            <div>
              <OkiLogo />
            </div>
            <p className="text-accent-foreground text-lg font-bold">OUONNKI TV</p>
          </div>
        </NavLink>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>主菜单</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {items.content.map(item => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      onClick={handleNavLinkClick}
                      className="group data-[mactive=true]:text-sidebar-accent-foreground relative h-10 overflow-visible"
                      data-mactive={location.pathname === item.url}
                    >
                      {location.pathname === item.url && (
                        <motion.div
                          layoutId="sidebar-selected-item"
                          className="bg-sidebar-accent absolute top-0 left-0 h-full w-full rounded-md"
                          transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 30,
                          }}
                        />
                      )}
                      {/* M3 导航抽屉选中态：图标置于小型药丸指示器内（次级色调容器）。
                          药丸本身不参与 layoutId 形变，避免非方形图标在滑动时被拉伸变形。
                          图标模式（icon）下按钮为 32px、内容区仅 16px，28px 药丸在内容区左对齐，
                          会向右溢出 6px；用 -translate-x-1.5 将药丸水平回移 6px，
                          使药丸中心与按钮中心（即未选中图标中心）重合。展开态不受影响。 */}
                      {location.pathname === item.url ? (
                        <span className="bg-sidebar-accent/70 z-1 flex size-7 shrink-0 items-center justify-center rounded-full group-data-[collapsible=icon]:-translate-x-1.5">
                          <item.icon className="size-4" />
                        </span>
                      ) : (
                        <item.icon className="z-1" />
                      )}
                      <span className="z-1">{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {items.footer.map(item => (
            <SidebarMenuItem key={item.title}>
              <SidebarMenuButton asChild>
                <NavLink to={item.url} onClick={handleNavLinkClick}>
                  <item.icon />
                  <span className="flex w-full items-center justify-between">
                    <span>{item.title}</span>
                    <span className="text-muted-foreground text-xs">v{DISPLAY_VERSION}</span>
                  </span>
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
    </div>
  )
}

/** 将 rem/px 字符串转换为像素数值。 */
function remToPx(value: string): number {
  const parsed = parseFloat(value)
  if (Number.isNaN(parsed)) return 0
  if (value.includes('rem')) {
    const base = parseFloat(getComputedStyle(document.documentElement).fontSize)
    return parsed * (base || 16)
  }
  return parsed
}

/** 读取作用域内 --sidebar-top 的像素值，用于侧栏容器 top 的动画目标。 */
function readSidebarTopPx(root: HTMLElement): number {
  const raw = getComputedStyle(root).getPropertyValue('--sidebar-top').trim()
  return remToPx(raw)
}

/** 根据侧栏当前状态（展开/收起为图标）计算间隙的自然宽度（像素）。 */
function computeGapNaturalWidth(root: HTMLElement): number {
  const cs = getComputedStyle(root)
  const sidebarWidth = remToPx(cs.getPropertyValue('--sidebar-width'))
  const iconWidth = remToPx(cs.getPropertyValue('--sidebar-width-icon'))
  const spacing = remToPx(cs.getPropertyValue('--spacing'))
  const sidebarRoot = root.querySelector<HTMLElement>('[data-slot="sidebar"]')
  const collapsible = sidebarRoot?.getAttribute('data-collapsible') ?? ''
  if (collapsible === 'offcanvas') return 0
  if (collapsible === 'icon') return iconWidth + spacing * 4
  return sidebarWidth
}

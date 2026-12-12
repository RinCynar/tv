import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/inter/400.css'
import '@fontsource/inter/500.css'
import '@fontsource/inter/600.css'
import '@fontsource/inter/700.css'
import '@/app/styles/main.css'
import { applyMaterialTheme, resolveSeedColor } from '@/shared/components/theme/materialScheme'
import { ThemeProvider } from 'next-themes'
import AppRouter from './router'
import { Toaster } from '@/shared/components/ui/sonner'
import { TooltipProvider } from '@/shared/components/ui/tooltip'

import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/react'
import { getPublicEnv } from '@/shared/config/runtimeEnv'

const root = document.getElementById('root')!

// Resolve the color seed and apply the generated Material 3 palette before
// first render, so there is no flash from one theme followed by another.
// The seed is runtime-resolved (dynamic color -> system accent -> fallback).
applyMaterialTheme(resolveSeedColor())

const app = (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
    <TooltipProvider>
      <AppRouter />
      <Toaster richColors position="top-center" />
      {getPublicEnv('OKI_DISABLE_ANALYTICS') !== 'true' && (
        <>
          <Analytics />
          <SpeedInsights />
        </>
      )}
    </TooltipProvider>
  </ThemeProvider>
)

createRoot(root).render(import.meta.env.DEVELOPMENT ? <StrictMode>{app}</StrictMode> : app)

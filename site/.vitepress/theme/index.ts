import DefaultTheme from 'vitepress/theme-without-fonts'
import type { Theme } from 'vitepress'
import { watch } from 'vue'
// Fira Sans and Fira Mono, served from here: a page asks no other site for them
import '@fontsource/fira-sans/latin-400.css'
import '@fontsource/fira-sans/latin-500.css'
import '@fontsource/fira-sans/latin-ext-400.css'
import '@fontsource/fira-sans/latin-ext-500.css'
import '@fontsource/fira-mono/latin-400.css'
import '@fontsource/fira-mono/latin-500.css'
import './style.css'

import BrandIcon from './components/BrandIcon.vue'
import ThemeImage from './components/ThemeImage.vue'
import DownloadMatrix from './components/DownloadMatrix.vue'
import DesktopShowcase from './components/DesktopShowcase.vue'
import QuickstartTabs from './components/QuickstartTabs.vue'
import HomePage from './components/HomePage.vue'
import ArchitectureMap from './components/ArchitectureMap.vue'
import FileBlocks from './components/FileBlocks.vue'
import SearchSteps from './components/SearchSteps.vue'

function detectRouteLocale(path: string): 'en' | 'pt' | 'es' {
  if (/\/pt(\/|$)/.test(path)) return 'pt'
  if (/\/es(\/|$)/.test(path)) return 'es'
  return 'en'
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app, router }) {
    app.component('BrandIcon', BrandIcon)
    app.component('ThemeImage', ThemeImage)
    app.component('DownloadMatrix', DownloadMatrix)
    app.component('DesktopShowcase', DesktopShowcase)
    app.component('QuickstartTabs', QuickstartTabs)
    app.component('HomePage', HomePage)
    app.component('ArchitectureMap', ArchitectureMap)
    app.component('FileBlocks', FileBlocks)
    app.component('SearchSteps', SearchSteps)

    // Persist manual language selection when user navigates to another locale
    if (typeof window !== 'undefined') {
      let prevLocale = detectRouteLocale(router.route.path)
      watch(
        () => router.route.path,
        (nextPath) => {
          const nextLocale = detectRouteLocale(nextPath)
          if (nextLocale !== prevLocale) {
            try {
              window.localStorage.setItem('aildb-lang', nextLocale)
            } catch {
              // Ignore storage restrictions
            }
            prevLocale = nextLocale
          }
        },
      )
    }
  },
} satisfies Theme

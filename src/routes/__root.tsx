import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { useEffect } from 'react'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'

import {
  ColorSchemeScript,
  MantineProvider,
  createTheme,
  localStorageColorSchemeManager,
} from '@mantine/core'
import { Notifications } from '@mantine/notifications'

import '@mantine/core/styles.css'
import '@mantine/charts/styles.css'
import '@mantine/notifications/styles.css'

import appCss from '@/styles.css?url'
import { AuthProvider } from '@/providers/auth'
import { TourProvider } from '@/providers/tour'
import { THEME_INIT_SCRIPT, THEME_STORAGE_KEY } from '@/lib/theme'
import icon from '@/assets/brandIcon.png'

const mantineTheme = createTheme({
  fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
  fontFamilyMonospace: "'DM Sans', system-ui, -apple-system, sans-serif",
  defaultRadius: 'sm',
})

const colorSchemeManager = localStorageColorSchemeManager({
  key: THEME_STORAGE_KEY,
})

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#f5f9f7' },
      { title: 'Dashboard PWS · Puskesmas Trajeng Kota Pasuruan' },
    ],
    links: [
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
      },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap',
      },
      {
        rel: 'stylesheet',
        href: appCss,
      },
      {
        rel: 'icon',
        type: 'image/png',
        href: icon,
      },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center bg-canvas px-4 text-center">
      <div className="rounded-[8px] border border-line bg-surface px-8 py-7">
        <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink-strong">
          Halaman tidak ditemukan
        </h1>
        <p className="mt-2 text-sm text-muted">
          Periksa kembali tautan yang dibuka.
        </p>
      </div>
    </div>
  ),
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
        <ColorSchemeScript
          localStorageKey={THEME_STORAGE_KEY}
          defaultColorScheme="auto"
        />
      </head>
      <body className="font-sans antialiased wrap-anywhere">
        <AuthProvider>
          <MantineProvider
            theme={mantineTheme}
            colorSchemeManager={colorSchemeManager}
            defaultColorScheme="auto"
          >
            <Notifications position="bottom-right" limit={2} zIndex={1000} />
            <TourProvider>
              <ServiceWorkerRegistration />
              {children}
            </TourProvider>
          </MantineProvider>
        </AuthProvider>
        {import.meta.env.DEV ? (
          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        ) : null}
        <Scripts />
      </body>
    </html>
  )
}

function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker
        .register('/sw.js')
        .catch((error: unknown) => {
          console.error('Service worker gagal didaftarkan:', error)
        })
    }
  }, [])

  return null
}

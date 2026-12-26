import process from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import i18nDataPlugin from './scripts/i18n-data/vite-plugin.mjs'

// Git-derived build metadata, injected at build time so the app can show
// exactly which commit is running with zero manual bumping. The commit
// message becomes the top "announcement" on the dashboard tablón (see
// buildInfo.js + useAnnouncementsStore.js), so every deploy auto-documents
// itself. All helpers fall back to safe defaults where there's no git repo
// (e.g. some CI checkouts).
function git(cmd, fallback) {
  try {
    return execSync(cmd).toString().trim()
  } catch {
    return fallback
  }
}

// Last N commits as [{ date, message }] — feeds the dashboard tablón so it shows
// the real changelog from git, no manual patch-notes editing. 0x1f (unit
// separator) splits date↔message; it can't appear in a commit subject.
function recentCommits(n) {
  const raw = git(`git log -${n} --pretty=format:%cs%x1f%s`, '')
  if (!raw) return []
  return raw.split('\n').map((line) => {
    const [date, ...rest] = line.split('\x1f')
    return { date, message: rest.join('\x1f') }
  })
}

// Editor del campus (/vr/editor): en `npm run dev` guarda el layout directo en src/data/campusLayout.json.
// En producción no existe (el sitio no puede escribir su propio código): el editor cae a "descargar JSON".
function campusEditorPlugin() {
  return {
    name: 'campus-editor-save',
    configureServer(server) {
      server.middlewares.use('/__campus/save', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end() }
        const file = new URL(req.url, 'http://x').searchParams.get('file') || 'campusLayout.json'
        if (!['campusLayout.json', 'hospitalLayout.json', 'santuarioLayout.json', 'cavernaLayout.json', 'oficinasLayout.json'].includes(file)) { res.statusCode = 400; return res.end('archivo no permitido') }
        let body = ''
        req.on('data', (c) => { body += c })
        req.on('end', () => {
          try {
            if (!Array.isArray(JSON.parse(body).items)) throw new Error('falta items[]')
            writeFileSync(fileURLToPath(new URL(`./src/data/${file}`, import.meta.url)), body)
            res.end('ok')
          } catch (e) { res.statusCode = 400; res.end(String(e)) }
        })
      })
    },
  }
}

// Google prohíbe AdSense dentro de programas de escritorio: se quita cuando
// compila Tauri (que define TAURI_ENV_PLATFORM).
const noAdsOnDesktop = () => ({
  name: 'no-ads-on-desktop',
  transformIndexHtml: (html) => process.env.TAURI_ENV_PLATFORM
    ? html.replace(/<script[^>]*adsbygoogle[^>]*>\s*<\/script>/, '')
    : html,
})

export default defineConfig({
  // El compilado de Rust bloquea archivos en Windows: Vite no debe vigilarlo.
  server: { watch: { ignored: ['**/desktop/**'] } },
  define: {
    __BUILD_NUMBER__: JSON.stringify(git('git rev-list --count HEAD', '0')),
    __COMMIT_MESSAGE__: JSON.stringify(git('git log -1 --pretty=%s', '')),
    __COMMIT_DATE__: JSON.stringify(git('git log -1 --pretty=%cI', '')),
    __COMMIT_HASH__: JSON.stringify(git('git rev-parse --short HEAD', '')),
    __RECENT_COMMITS__: JSON.stringify(recentCommits(8)),
  },
  plugins: [
    noAdsOnDesktop(),
    i18nDataPlugin(), // traducciones del contenido (ver scripts/translate-data.mjs)
    campusEditorPlugin(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // We register the service worker ourselves in main.jsx (with a
      // periodic update check), instead of the auto-injected script — see
      // the comment there for why: browsers only check for SW updates on
      // navigation, throttled to roughly once/day, so without an explicit
      // poll, an open tab (or one reopened the same day) can keep running
      // code from days-old deploys indefinitely.
      injectRegister: false,
      // Disabled in dev: a service worker here was the source of "my changes
      // aren't showing up" while programming — it caches the module graph
      // independently of Vite's own HMR. main.jsx actively unregisters any
      // leftover dev SW from before this change. Re-enable temporarily only
      // if you specifically need to test offline/PWA behavior locally
      // (prefer `vite build && vite preview` for that instead).
      devOptions: { enabled: false },
      includeAssets: ['favicon.svg', '*.glb', 'audio/**/*'],
      manifest: {
        name: 'Oliver Academy',
        short_name: 'Oliver',
        description: 'Plataforma educativa inmersiva con mundo VR',
        theme_color: '#7c3aed',
        background_color: '#0f0f1a',
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        scope: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        // VRPage chunk is ~2.4 MB — raise limit to cover it
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Precache app shell only — epub/pdf are too large; cached at runtime via CacheFirst below
        globPatterns: ['**/*.{js,css,html,ico,svg}'],
        // Belt-and-suspenders: explicitly delete any precache from a
        // previous deploy once the new service worker activates, instead of
        // relying on the plugin's default. The other half of "never see a
        // stale build again" is the Cache-Control headers in
        // public/.htaccess — without those, the browser may not even fetch
        // this new sw.js to begin with.
        cleanupOutdatedCaches: true,
        // Con injectRegister: false el plugin NO los pone solo: sin esto el
        // service worker nuevo se queda esperando hasta cerrar todas las pestañas.
        skipWaiting: true,
        clientsClaim: true,
        // Runtime caching rules
        runtimeCaching: [
          {
            // Books (epub/pdf) — cache first on first open; enables offline reading
            urlPattern: /\.(epub|pdf)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'books-v1',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // 3D models — cache first, they never change once deployed
            urlPattern: /\.glb$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'models-v1',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // Audio files — cache first
            urlPattern: /\.(mp3|ogg|wav)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'audio-v1',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
          {
            // Images — stale while revalidate
            urlPattern: /\.(png|jpg|jpeg|gif|webp)$/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'images-v1' },
          },
          {
            // Supabase API — network first, fall back to cache for offline reads.
            // Excludes /auth/v1/* on purpose: letting the service worker intercept
            // auth calls (token exchange, session-from-URL after Google login) is
            // what broke "Failed to execute 'fetch': String contains non
            // ISO-8859-1 code point" in production only (workbox wraps the
            // request/response and chokes on it) — never reproduced in dev,
            // where this SW is disabled. Auth traffic also shouldn't sit in
            // Cache Storage regardless, so this is a fix and a hardening at once.
            urlPattern: ({ url }) => url.hostname.endsWith('supabase.co') && !url.pathname.startsWith('/auth/'),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-v1',
              networkTimeoutSeconds: 10,
            },
          },
          {
            // Google Fonts
            urlPattern: /fonts\.(googleapis|gstatic)\.com/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'fonts-v1',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
})

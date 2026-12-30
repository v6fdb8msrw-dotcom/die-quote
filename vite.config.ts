/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { networkInterfaces } from 'node:os'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Auf GitHub Pages läuft das Spiel unter /die-quote/, der Workflow setzt VITE_BASE entsprechend
const base = process.env.VITE_BASE ?? '/'

/** WLAN-Adresse dieses Rechners, damit der QR-Code auf Handys funktioniert */
const lan = Object.entries(networkInterfaces()).sort(([a], [b]) => a.localeCompare(b)).flatMap(([n, x]) => (/^(en|eth|wl)/i.test(n) ? x! : [])).find((x) => x.family === 'IPv4' && !x.internal)?.address ?? ''

/** Reicht Spielnachrichten zwischen Fernseher und Handys im selben WLAN weiter */
const relay: Plugin = {
  name: 'dq-relay',
  apply: 'serve',
  configureServer(s) { s.ws.on('dq', (d) => s.ws.send('dq', d)) },
}

export default defineConfig({
  base,
  plugins: [react(), relay, VitePWA({
    registerType: 'autoUpdate',
    // Nur in die Seite einbauen, kein Neuladen mitten im Spiel: die neue Fassung gilt ab dem nächsten Öffnen
    injectRegister: 'script-defer',
    manifest: {
      id: base, name: 'Die Quote', short_name: 'Die Quote', description: 'Das Partyspiel, bei dem du auf die anderen wettest', lang: 'de',
      start_url: base, scope: base, display: 'standalone', orientation: 'any', background_color: '#1a100a', theme_color: '#1a100a', categories: ['games', 'entertainment'],
      icons: [
        { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,jpg,ico,woff2}'], globIgnores: ['bild/**'], navigateFallback: `${base}index.html`, navigateFallbackDenylist: [/\/bild\//],
      // Hunderte Bilder lädt niemand auf Vorrat: Jedes kommt erst, wenn seine Frage dran ist
      runtimeCaching: [{ urlPattern: /\/bild\/.+\.webp$/, handler: 'CacheFirst', options: { cacheName: 'bilder', expiration: { maxEntries: 200 } } }],
      cleanupOutdatedCaches: true, maximumFileSizeToCacheInBytes: 5e6 },
  })],
  define: { __LAN__: JSON.stringify(lan) },
  server: { host: true, port: 5185, strictPort: true },
  test: { environment: 'node', include: ['src/**/*.test.{ts,tsx}'] },
})

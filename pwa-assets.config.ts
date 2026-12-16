import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// App-Symbole aus public/logo.svg: npm run icons
const background = '#1a100a'
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0, resizeOptions: { background } },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background } },
  },
  images: ['public/logo.svg'],
})

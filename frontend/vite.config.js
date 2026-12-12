import process from 'node:process'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Dominio público de la invitación (ej. https://alejandroyfrida.com) para que la
  // vista previa de WhatsApp/Facebook encuentre la imagen: esas apps necesitan la URL
  // completa. Sin VITE_SITE_URL las rutas quedan relativas (funciona en local).
  const sitio = (env.VITE_SITE_URL || '').replace(/\/+$/, '')

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'url-del-sitio-en-html',
        transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', sitio),
      },
    ],
  }
})

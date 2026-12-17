import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // pdf.js é carregado sob demanda; pré-otimizar evita que o dev server recarregue a página
  // na primeira vez que alguém abre um PDF (o que apagaria a sessão em andamento).
  optimizeDeps: { include: ['pdfjs-dist'] },
})

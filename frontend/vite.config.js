// Конфигурационный файл сборщика Vite: подключение плагина React для быстрой компиляции JSX
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
})

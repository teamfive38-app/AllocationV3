import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Le site est servi sous https://teamfive38.ovh/AllocationV3/
export default defineConfig({
  base: '/AllocationV3/',
  plugins: [react()],
})

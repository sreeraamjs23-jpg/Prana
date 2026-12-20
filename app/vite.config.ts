import { defineConfig } from 'vite'

export default defineConfig({
  publicDir: 'src/main/assets',
  build: {
    outDir: 'build/web',
    target: 'es2020',
    lib: {
      entry: 'factory.ts',
      name: 'PranatmaFactory',
      formats: ['iife'],
      fileName: () => 'factory.js',
    },
  },
})

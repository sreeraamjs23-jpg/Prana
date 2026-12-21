import { readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, transformWithEsbuild } from 'vite'

// Some devices keep their original WebView. Vite's target alone only covers
// the factory library, not the classic deferred scripts copied from publicDir.
const target = 'chrome64'
export default defineConfig({
  publicDir: 'src/main/assets',
  plugins: [{
    name: 'offline-webview-scripts',
    apply: 'build',
    async writeBundle({ dir }) {
      if (!dir) throw new Error('Missing Android asset output directory')
      // The player must start even when WebView stalls on a second asset request.
      const page = resolve(dir, 'index.html')
      const html = await readFile(page, 'utf8')
      const css = await readFile(resolve(dir, 'style.css'), 'utf8')
      const deferred = /<script defer src="([a-z]+\.js)"><\/script>/g
      const scripts: string[] = []
      for (const [, file] of html.matchAll(deferred)) {
        const path = resolve(dir, file!)
        const source = await readFile(path, 'utf8')
        const code = file === 'factory.js' ? source :
          (await transformWithEsbuild(source, file!, { target, sourcemap: false })).code
        if (/<\/script/i.test(code)) throw new Error('Unsafe inline script in ' + file)
        scripts.push('<script>' + code + '</script>')
        // The website build also consumes the standalone factory library.
        if (file !== 'factory.js') await unlink(path)
      }
      await writeFile(page, html.replace(deferred, '')
        .replace('<link rel="stylesheet" href="style.css" />', () => '<style>' + css + '</style>')
        .replace('</body>', () => scripts.join('\n') + '\n</body>'))
      await unlink(resolve(dir, 'style.css'))
    },
  }],
  build: {
    outDir: 'build/web',
    target,
    lib: {
      entry: 'factory.ts',
      name: 'PranatmaFactory',
      formats: ['iife'],
      fileName: () => 'factory.js',
    },
  },
})

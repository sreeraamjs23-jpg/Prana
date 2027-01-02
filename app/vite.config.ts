import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { readFile, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig, transformWithEsbuild } from 'vite'
import { opusSeconds } from './sounds.mts'

// Some devices keep their original WebView. Vite's target alone only covers
// the factory library, not the classic deferred scripts copied from publicDir.
const target = 'chrome64'
// The app only asks for recordings that exist, so a missing voice line is silence and never an error.
const assets = resolve(import.meta.dirname, 'src/main/assets')
// Each comes with its length in seconds, so that no line can run into the next breath.
const clips = Object.fromEntries(['voice', 'sounds', 'sounds/chants'].flatMap((folder) => !existsSync(resolve(assets, folder)) ? [] :
  readdirSync(resolve(assets, folder)).filter((file) => /^[a-z_\d]{1,32}\.opus$/.test(file)).map((file) => {
    const bytes = readFileSync(resolve(assets, folder, file))
    return [folder + '/' + file, opusSeconds(bytes)]
  })))
const build = /versionCode = (\d+)/.exec(readFileSync(resolve(import.meta.dirname, 'build.gradle'), 'utf8'))![1]!
export default defineConfig({
  define: { __CLIPS__: JSON.stringify(clips), __BUILD__: build },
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
      const hashes: string[] = []
      for (const [, file] of html.matchAll(deferred)) {
        const path = resolve(dir, file!)
        const source = await readFile(path, 'utf8')
        const code = file === 'factory.js' ? source :
          (await transformWithEsbuild(source, file!, { target, sourcemap: false })).code
        if (/<\/script/i.test(code)) throw new Error('Unsafe inline script in ' + file)
        // HTML parsing rewrites carriage returns, which would break the hash.
        if (code.includes('\r')) throw new Error('Carriage return in ' + file)
        scripts.push('<script>' + code + '</script>')
        hashes.push(`'sha256-${createHash('sha256').update(code).digest('base64')}'`)
        // The website build also consumes the standalone factory library.
        if (file !== 'factory.js') await unlink(path)
      }
      // Injected markup must never reach the Android bridge. `file:` covers WebView assets.
      const policy = "default-src 'none'; script-src " + hashes.join(' ') +
        "; style-src 'unsafe-inline'; img-src 'self' file: data:; font-src 'self' file:; media-src 'self' file:; base-uri 'none'; form-action 'none'"
      const charset = '<meta charset="utf-8" />'
      if (!html.includes(charset)) throw new Error('Missing charset before the security policy')
      await writeFile(page, html.replace(deferred, '')
        .replace(charset, () => charset + '\n    <meta http-equiv="Content-Security-Policy" content="' + policy + '">')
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

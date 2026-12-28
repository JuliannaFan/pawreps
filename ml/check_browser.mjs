// Run after npm ci in web/. Set BROWSER_CHANNEL=chromium for Playwright's own browser.
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import path from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const web = path.join(root, 'web')
const webRequire = createRequire(path.join(web, 'package.json'))
const viteEntry = path.join(
  path.dirname(webRequire.resolve('vite/package.json')),
  'dist/node/index.js',
)
const { build, preview } = await import(pathToFileURL(viteEntry).href)
const { chromium } = webRequire('@playwright/test')
const scratch = await mkdtemp(path.join(root, '.parity-'))
let server, browser
try {
  await writeFile(
    path.join(scratch, 'index.html'),
    `<!DOCTYPE html><meta charset="utf-8"><title>Parity</title>
  <link rel="icon" href="data:,">
  <script type="module">
    import {scoreCare, scoreCareOnnx} from '../web/src/care.ts'
    window.check = async () => {
      let worst=0
      for (let i=0; i<50; i++){
        const pet = {species:i%2?'cat':'dog', ageMonths:i*3, photos:i%10,
          special:i%3===0,...(i%4<2?{state:41326,gender:1,fee:i,breed:i%2?266:307}:{}), description:'🐶 二语测试'+' test'.repeat(i), sterilized:i%5===0}
        const a=scoreCare(pet), b=await scoreCareOnnx(pet)
        const err=Math.max(Math.abs(a.p30-b.p30),Math.abs(a.p100-b.p100))
        if(a.days!==b.days || a.score!==b.score) throw new Error('displayed score mismatch')
        worst=Math.max(err,worst)
      }
      return worst
    }
  </script>`,
  )
  const cfg = {
    root: scratch,
    base: './',
    preview: { host: '127.0.0.1', port: 5370 },
    build: { assetsInlineLimit: 1024 },
  }
  await build(cfg)
  server = await preview(cfg)
  const channel = process.env.BROWSER_CHANNEL || 'chrome'
  browser = await chromium.launch({ channel, headless: true })
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => !!window.check)
  const error = await page.evaluate(() => window.check())
  if (!(error < 1e-5)) throw new Error('Parity failure')
  console.log('50 generated browser inputs, max |delta p30 or p100|', error)
} finally {
  await browser?.close()
  await server?.close()
  await rm(scratch, { force: true, recursive: true })
}

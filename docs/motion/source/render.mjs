// Rendu image par image du motion design, puis encodage MP4.
//   node render.mjs preview   → quelques images clés dans preview/
//   node render.mjs           → 900 images (30 s × 30 i/s) puis MP4
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { launch } from './cdp.mjs'

const DIR = path.dirname(fileURLToPath(import.meta.url))
const FPS = 30
const DURATION = 30
const preview = process.argv[2] === 'preview'
const outDir = path.join(DIR, preview ? 'preview' : 'frames')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(outDir, { recursive: true })

const b = await launch({ dir: DIR, port: 9334 })
await b.send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
const loaded = b.waitEvent('Page.loadEventFired')
await b.send('Page.navigate', { url: pathToFileURL(path.join(DIR, 'motion.html')).href + '#render' })
await loaded
await b.send('Runtime.evaluate', { expression: 'window.__ready', awaitPromise: true })

const times = preview ? [0.6, 1.8, 3.0, 5.6, 7.2, 9.0, 10.8, 12.6, 14.6, 16.4, 18.8, 21.4, 23.0, 24.4, 26.2, 28.6, 29.9] : Array.from({ length: FPS * DURATION }, (_, i) => i / FPS)
for (let i = 0; i < times.length; i++) {
  await b.send('Runtime.evaluate', { expression: `render(${times[i]})` })
  const { data } = await b.send('Page.captureScreenshot', preview ? { format: 'png' } : { format: 'jpeg', quality: 95 })
  const name = preview ? `t${times[i].toFixed(1)}.png` : `f${String(i).padStart(4, '0')}.jpg`
  fs.writeFileSync(path.join(outDir, name), Buffer.from(data, 'base64'))
  if (!preview && i % 90 === 0) console.log(`image ${i}/${times.length}`)
}
await b.close()

if (!preview) {
  const require = createRequire(path.join(DIR, '..', 'harness', 'package.json'))
  const ffmpeg = require('ffmpeg-static')
  const out = path.join(DIR, 'argpk360-motion-30s.mp4')
  execFileSync(ffmpeg, ['-y', '-framerate', String(FPS), '-i', path.join(outDir, 'f%04d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'ignore' })
  console.log('vidéo :', out)
}
